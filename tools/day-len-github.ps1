param([string]$Root, [string]$Repo, [string]$Msg = "Cap nhat app")
# Đẩy app lên GitHub Pages: CHỈ file khác bản trên web (so mã blob), bỏ thư mục nháp (A45).
$ErrorActionPreference = 'Stop'
# A80: kiểm cú pháp KIỂU MODULE mọi file js trước khi đẩy; lỗi là dừng, không đẩy bản trắng màn
$node = 'E:\Claude-LamViec\tools\node\node.exe'
foreach ($j in Get-ChildItem (Join-Path $Root 'js') -Filter *.js) { Get-Content $j.FullName -Raw -Encoding utf8 | & $node --input-type=module --check; if ($LASTEXITCODE) { throw "Loi cu phap: $($j.Name) - khong day" } }
# A53: mỗi lần đăng tự tăng tk-vN + gắn ?v=N vào js/css, máy đã mở bản cũ không dính bộ nhớ đệm
python (Join-Path $Root 'tools\dong-dau.py')
$skip = '\\(node_modules|\.git|\.specify|\.claude|specs|tester|raw|lop|__pycache__)\\'
$files = Get-ChildItem $Root -Recurse -File | Where-Object { $_.FullName -notmatch $skip -and $_.Name -ne 'SO-LOI.md' }
$remote = @{}
(gh api "repos/$Repo/git/trees/main?recursive=1" | ConvertFrom-Json).tree | Where-Object { $_.type -eq 'blob' } | ForEach-Object { $remote[$_.path] = $_.sha }
$sha1 = [Security.Cryptography.SHA1]::Create(); $n = 0
foreach ($f in $files) {
  $rel = $f.FullName.Substring($Root.Length).TrimStart('\').Replace('\', '/')
  $bytes = [IO.File]::ReadAllBytes($f.FullName)
  $head = [Text.Encoding]::ASCII.GetBytes("blob $($bytes.Length)`0")
  $blob = (($sha1.ComputeHash([byte[]]($head + $bytes))) | ForEach-Object { $_.ToString('x2') }) -join ''
  if ($remote[$rel] -eq $blob) { continue }
  $body = @{ message = "$Msg ($rel)"; content = [Convert]::ToBase64String($bytes); branch = 'main' }
  if ($remote[$rel]) { $body.sha = $remote[$rel] }
  $tmp = [IO.Path]::GetTempFileName()
  [IO.File]::WriteAllText($tmp, ($body | ConvertTo-Json -Compress), [Text.UTF8Encoding]::new($false))
  gh api -X PUT "repos/$Repo/contents/$rel" --input $tmp --jq .content.path
  Remove-Item $tmp; $n++
}
"Da day $n file"
