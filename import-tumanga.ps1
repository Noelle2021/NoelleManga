$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$outputPath = Join-Path $root 'catalog.json'
$headers = @{ 'User-Agent' = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125 Safari/537.36' }

function Get-Html([string]$url) {
  $request = [System.Net.HttpWebRequest]::Create($url)
  $request.UserAgent = $headers['User-Agent']
  $request.Timeout = 10000
  $request.ReadWriteTimeout = 10000
  $request.AllowAutoRedirect = $true
  $response = $request.GetResponse()
  try {
    $stream = $response.GetResponseStream()
    $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::UTF8, $true)
    return $reader.ReadToEnd()
  } finally {
    if ($reader) { $reader.Close() }
    if ($stream) { $stream.Close() }
    $response.Close()
  }
}

function Get-Entries([string]$html) {
  $entries = @()
  $blocks = [regex]::Matches($html, '<div class="bs">(?:(?!<div class="bs">).)*?</div>\s*</div>', 'Singleline')
  foreach ($block in $blocks) {
    $text = $block.Value
    $urlMatch = [regex]::Match($text, '<a href="(https://tumanga\.net/manga/[^"]+)"')
    $imageMatch = [regex]::Match($text, '<img[^>]+src="([^"]+)"')
    $titleMatch = [regex]::Match($text, '<div class="tt">\s*(.*?)\s*</div>', 'Singleline')
    if ($urlMatch.Success -and $imageMatch.Success -and $titleMatch.Success -and $imageMatch.Groups[1].Value -notmatch 'noimg') {
      $entries += [pscustomobject]@{
        title = ([regex]::Replace($titleMatch.Groups[1].Value, '<[^>]+>', '') -replace '&#8211;', '-' -replace '&amp;', '&').Trim()
        url = $urlMatch.Groups[1].Value
        image = $imageMatch.Groups[1].Value
      }
    }
  }
  return $entries
}

function Get-Chapters([string]$html) {
  $chapters = @()
  $matches = [regex]::Matches($html, '<a[^>]+href="(https://tumanga\.net/[^"]*/capitulo-[^"]*/?)"[^>]*>(.*?)</a>', 'Singleline')
  foreach ($match in $matches) {
    $label = ([regex]::Replace($match.Groups[2].Value, '<[^>]+>', '') -replace '&nbsp;', ' ' -replace '&#8211;', '-' -replace '&amp;', '&').Trim()
    if ($label -and $label -match 'Cap') {
      $chapters += [pscustomobject]@{
        title = $label
        url = $match.Groups[1].Value
      }
    }
  }
  return $chapters | Sort-Object url -Unique
}

$catalog = @()
$seen = @{}
for ($page = 1; $page -le 78; $page++) {
  $pageUrl = if ($page -eq 1) { 'https://tumanga.net/' } else { "https://tumanga.net/page/$page/" }
  Write-Host "Catalogo $page/78"
  $html = Get-Html $pageUrl
  foreach ($entry in Get-Entries $html) {
    if ($seen.ContainsKey($entry.url)) { continue }
    $seen[$entry.url] = $true
    $catalog += $entry
  }
}

Write-Host "Titulos encontrados: $($catalog.Count)"
$result = @()
for ($index = 0; $index -lt $catalog.Count; $index++) {
  $entry = $catalog[$index]
  Write-Host "Manga $($index + 1)/$($catalog.Count): $($entry.title)"
  if ($entry.title -eq 'Mi suegra se somete a mi voluntad') {
    $result += [pscustomobject]@{
      title = $entry.title
      url = $entry.url
      image = $entry.image
      chapters = @()
    }
    continue
  }
  try {
    $html = Get-Html $entry.url
    $chapters = @(Get-Chapters $html)
    $result += [pscustomobject]@{
      title = $entry.title
      url = $entry.url
      image = $entry.image
      chapters = $chapters
    }
  } catch {
    Write-Warning "$($entry.title): $($_.Exception.Message)"
    $result += [pscustomobject]@{
      title = $entry.title
      url = $entry.url
      image = $entry.image
      chapters = @()
    }
  }
}

$result | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $outputPath -Encoding utf8
Write-Host "Catalogo guardado en $outputPath"
