param([string]$Root, [string]$Repo, [string]$Msg = "Cap nhat app")
$ErrorActionPreference = 'Stop'
$files = Get-ChildItem $Root -Recurse -File | Where-Object { $_.FullName -notmatch '\\(node_modules|\.git|\.specify|\.claude|specs)\\' -and $_.Name -ne 'SO-LOI.md' }
foreach ($f in $files) {
  $rel = $f.FullName.Substring($Root.Length).TrimStart('\').Replace('\', '/')
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($f.FullName))
  $sha = $null
  try { $sha = gh api "repos/$Repo/contents/$rel" --jq .sha 2>$null } catch {}
  $body = @{ message = "$Msg ($rel)"; content = $b64; branch = 'main' }
  if ($sha) { $body.sha = $sha.Trim() }
  $tmp = [IO.Path]::GetTempFileName()
  [IO.File]::WriteAllText($tmp, ($body | ConvertTo-Json -Compress), [Text.UTF8Encoding]::new($false))
  gh api -X PUT "repos/$Repo/contents/$rel" --input $tmp --jq .content.path
  Remove-Item $tmp
}
