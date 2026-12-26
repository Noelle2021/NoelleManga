$root = $PSScriptRoot
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 8001)
$listener.Start()
Write-Host "NoelleMangas disponible en http://localhost:8001"

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $buffer = New-Object byte[] 4096
      $count = $stream.Read($buffer, 0, $buffer.Length)
      $request = [Text.Encoding]::ASCII.GetString($buffer, 0, $count)
      $target = [regex]::Match($request, '^GET\s+(\S+)').Groups[1].Value.Split('?')[0].TrimStart('/')
      if (!$target) { $target = 'index.html' }

      $file = Join-Path $root $target
      if (Test-Path $file -PathType Leaf) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $extension = [IO.Path]::GetExtension($file)
        $types = @{
          '.html' = 'text/html'; '.css' = 'text/css'; '.js' = 'application/javascript';
          '.json' = 'application/json'; '.svg' = 'image/svg+xml'; '.png' = 'image/png';
          '.jpg' = 'image/jpeg'; '.webp' = 'image/webp'
        }
        $contentType = $types[$extension]
        if (!$contentType) { $contentType = 'application/octet-stream' }
        $header = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 200 OK`r`nContent-Length: $($bytes.Length)`r`nContent-Type: $contentType`r`nConnection: close`r`n`r`n")
        $stream.Write($header, 0, $header.Length)
        $stream.Write($bytes, 0, $bytes.Length)
      } else {
        $header = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 404 Not Found`r`nContent-Length: 0`r`nConnection: close`r`n`r`n")
        $stream.Write($header, 0, $header.Length)
      }
    } catch {
      Write-Warning $_.Exception.Message
    } finally {
      if ($stream) { $stream.Close() }
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
