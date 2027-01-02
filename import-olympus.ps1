$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$outputPath = Join-Path $root 'catalog-olympus.json'
$baseUrl = 'https://olympusxyz.com'
$allowedHosts = @('olympusxyz.com', 'www.olympusxyz.com', 'zonaolympus.unlimitedcalculators.com')

function Get-Html([string]$url) {
  $request = [System.Net.HttpWebRequest]::Create($url)
  $request.UserAgent = 'NoelleManga reference catalog/1.0'
  $request.Timeout = 20000
  $request.ReadWriteTimeout = 20000
  $request.AllowAutoRedirect = $true
  $response = $request.GetResponse()
  try {
    if ($response.ResponseUri.Host -notin $allowedHosts) {
      throw "Unexpected redirect host: $($response.ResponseUri.Host)"
    }
    $stream = $response.GetResponseStream()
    $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::UTF8, $true)
    try {
      return $reader.ReadToEnd()
    } finally {
      $reader.Close()
      $stream.Close()
    }
  } finally {
    $response.Close()
  }
}

function Get-SeriesEntries([string]$html) {
  $entries = @()
  $anchors = [regex]::Matches($html, '<a(?<attributes>[^>]*)>(?<body>.*?)</a>', 'Singleline')
  foreach ($anchor in $anchors) {
    $attributes = $anchor.Groups['attributes'].Value
    $pathMatch = [regex]::Match($attributes, '\bhref="/(?<path>series/[^"#?]+)"')
    if (-not $pathMatch.Success) { continue }

    $titleMatch = [regex]::Match($attributes, '\btitle="([^"]+)"')
    if (-not $titleMatch.Success) {
      $titleMatch = [regex]::Match($anchor.Groups['body'].Value, '<span[^>]*class="cover-name"[^>]*>(.*?)</span>', 'Singleline')
    }
    if (-not $titleMatch.Success) {
      throw "A series link has no readable title: /$($pathMatch.Groups['path'].Value)"
    }

    $title = [System.Net.WebUtility]::HtmlDecode(
      [regex]::Replace($titleMatch.Groups[1].Value, '<[^>]+>', '')
    ).Trim()
    if (-not $title) { continue }

    $plainText = [System.Net.WebUtility]::HtmlDecode(
      [regex]::Replace($anchor.Groups['body'].Value, '<[^>]+>', ' ')
    )
    $chapterMatch = [regex]::Match($plainText, '(?i)\b(?<count>\d+)\s*caps?\b')
    $chapterCount = if ($chapterMatch.Success) { [int]$chapterMatch.Groups['count'].Value } else { 0 }
    $path = '/' + $pathMatch.Groups['path'].Value
    $imageMatch = [regex]::Match($anchor.Groups['body'].Value, '<img[^>]+src="(?<path>/img/[^"]+)"')
    $image = if ($imageMatch.Success) { "$baseUrl$($imageMatch.Groups['path'].Value)" } else { '' }

    $entries += [pscustomobject]@{
      title = $title
      url = "$baseUrl$path"
      chapterCount = $chapterCount
      image = $image
      latestChapters = @()
    }
  }
  return $entries
}

function Get-LatestChapterEntries([string]$html) {
  $entries = @()
  $cards = [regex]::Matches(
    $html,
    '<article\b[^>]*class="[^"]*\brelcard\b[^"]*"[^>]*>(?<body>.*?)</article>',
    'Singleline'
  )
  foreach ($card in $cards) {
    $body = $card.Groups['body'].Value
    $anchors = [regex]::Matches($body, '<a(?<attributes>[^>]*)>(?<content>.*?)</a>', 'Singleline')
    $seriesUrl = ''
    $title = ''
    $chapters = @()

    foreach ($anchor in $anchors) {
      $attributes = $anchor.Groups['attributes'].Value
      $hrefMatch = [regex]::Match($attributes, '\bhref="/(?<path>series/[^"#?]+)"')
      if (-not $hrefMatch.Success) { continue }

      if ($attributes -match '\bclass="[^"]*\brelcard-title\b[^"]*"') {
        $seriesUrl = "$baseUrl/$($hrefMatch.Groups['path'].Value)"
        $titleMatch = [regex]::Match($attributes, '\btitle="([^"]+)"')
        if ($titleMatch.Success) {
          $title = [System.Net.WebUtility]::HtmlDecode($titleMatch.Groups[1].Value).Trim()
        }
        continue
      }

      if ($attributes -notmatch '\bclass="[^"]*\bchrow\b[^"]*"') { continue }
      $chapterPathMatch = [regex]::Match($attributes, '\bhref="/(?<path>series/[^"#?]+/capitulo/[^"#?]+)"')
      if (-not $chapterPathMatch.Success) { continue }

      $chapterTitleMatch = [regex]::Match($anchor.Groups['content'].Value, '<span[^>]*class="chname"[^>]*>(.*?)</span>', 'Singleline')
      $dateMatch = [regex]::Match($anchor.Groups['content'].Value, '<time\b[^>]*datetime="([^"]+)"')
      if (-not $chapterTitleMatch.Success -or -not $dateMatch.Success) {
        throw "A recent Olympus chapter is missing its title or publication date: /$($chapterPathMatch.Groups['path'].Value)"
      }

      $chapters += [pscustomobject]@{
        title = [System.Net.WebUtility]::HtmlDecode($chapterTitleMatch.Groups[1].Value).Trim()
        url = "$baseUrl/$($chapterPathMatch.Groups['path'].Value)"
        publishedAt = $dateMatch.Groups[1].Value
      }
    }

    if (-not $seriesUrl) { continue }
    $imageMatch = [regex]::Match($body, '<img[^>]+src="(?<path>/img/[^"]+)"')
    $image = if ($imageMatch.Success) { "$baseUrl$($imageMatch.Groups['path'].Value)" } else { '' }
    $entries += [pscustomobject]@{
      title = $title
      url = $seriesUrl
      image = $image
      chapters = $chapters
    }
  }
  return $entries
}

$firstPage = Get-Html "$baseUrl/series?page=1"
$totalMatch = [regex]::Match(
  $firstPage,
  'Mostrando\s*<b>\s*\d+\s*[-–]\s*(?<pageSize>\d+)\s*</b>\s*de\s*<b>\s*(?<total>\d+)\s*</b>\s+series',
  'IgnoreCase'
)
if (-not $totalMatch.Success) {
  throw 'Could not read the total series count from the Olympus listing.'
}

$pageSize = [int]$totalMatch.Groups['pageSize'].Value
$total = [int]$totalMatch.Groups['total'].Value
if ($pageSize -lt 1 -or $total -lt 1) {
  throw "Invalid Olympus pagination values: page size $pageSize, total $total."
}
$pageCount = [int][Math]::Ceiling($total / [double]$pageSize)
$seriesByUrl = @{}

for ($pageNumber = 1; $pageNumber -le $pageCount; $pageNumber++) {
  Write-Host "Leyendo series $pageNumber/$pageCount"
  $html = if ($pageNumber -eq 1) { $firstPage } else { Get-Html "$baseUrl/series?page=$pageNumber" }
  foreach ($entry in Get-SeriesEntries $html) {
    $existing = $seriesByUrl[$entry.url]
    if (-not $existing -or $entry.chapterCount -gt $existing.chapterCount) {
      $seriesByUrl[$entry.url] = $entry
    }
  }
  if ($pageNumber -lt $pageCount) { Start-Sleep -Milliseconds 350 }
}

$recentFirstPage = Get-Html "$baseUrl/capitulos?page=1"
$recentTotalMatch = [regex]::Match(
  $recentFirstPage,
  'Mostrando\s*<b>\s*\d+\s*[-–]\s*(?<pageSize>\d+)\s*</b>\s*de\s*<b>\s*(?<total>\d+)\s*</b>\s+series',
  'IgnoreCase'
)
if (-not $recentTotalMatch.Success) {
  throw 'Could not read pagination from the Olympus recent chapters listing.'
}
$recentPageSize = [int]$recentTotalMatch.Groups['pageSize'].Value
$recentTotal = [int]$recentTotalMatch.Groups['total'].Value
if ($recentPageSize -lt 1 -or $recentTotal -lt 1) {
  throw "Invalid Olympus recent chapter pagination values: page size $recentPageSize, total $recentTotal."
}
$recentPageCount = [int][Math]::Ceiling($recentTotal / [double]$recentPageSize)
$recentBySeriesUrl = @{}

for ($pageNumber = 1; $pageNumber -le $recentPageCount; $pageNumber++) {
  Write-Host "Leyendo capítulos recientes $pageNumber/$recentPageCount"
  $html = if ($pageNumber -eq 1) { $recentFirstPage } else { Get-Html "$baseUrl/capitulos?page=$pageNumber" }
  foreach ($entry in Get-LatestChapterEntries $html) {
    $recentBySeriesUrl[$entry.url] = $entry
  }
  if ($pageNumber -lt $recentPageCount) { Start-Sleep -Milliseconds 350 }
}

$result = @($seriesByUrl.Values | Sort-Object title)
if ($result.Count -ne $total) {
  throw "Expected $total unique series, but imported $($result.Count). No catalog was written."
}
foreach ($entry in $result) {
  $recent = $recentBySeriesUrl[$entry.url]
  if ($recent) {
    if (-not $entry.image) { $entry.image = $recent.image }
    $entry.latestChapters = @($recent.chapters)
  }
}

$result | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $outputPath -Encoding utf8
$recentChapterCount = @($result | ForEach-Object { $_.latestChapters }).Count
Write-Host "Imported $($result.Count) series and $recentChapterCount recent chapters to $outputPath"
