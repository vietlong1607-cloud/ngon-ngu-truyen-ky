# Vẽ 1 ảnh Dreamina (Seedream 5.5) rồi tải về. Dùng: gen.ps1 -Prompt "..." -Out path.png [-Refs id1,id2] [-Ratio 2:3] [-Bg transparent]
# Tốn điểm: chỉ chạy khi anh Long đã cho phép tiêu điểm (11/12 cho phép cho việc đồ hoạ game).
param([string]$Prompt, [string]$Out, [string[]]$Refs = @(), [string]$Ratio = '2:3', [string]$Bg = 'transparent', [string]$Res = '1.5K', [int]$Count = 1)
$d = 'E:\Claude-LamViec\tools\dreamina-cli\dreamina-canvas.exe'
$p = 'c467f6ff-503a-412b-b5a5-3852325e3ab2'
$args2 = @('node','create','image','--project-id',$p,'--model','seedream_5.5','--ratio',$Ratio,'--resolution',$Res,'--count',"$Count",'--background',$Bg,'--run','--yes','--non-interactive','--format','json','--title',[IO.Path]::GetFileNameWithoutExtension($Out))
$pr = $Prompt
if ($Refs.Count) { $args2 += @('--mode','i2i'); foreach ($r in $Refs) { $args2 += @('--resource-source', "$r@$p"); $pr = "{{res:$r}} " + $pr } } else { $args2 += @('--mode','t2i') }
$args2 += @('--prompt', $pr)
$r1 = & $d @args2 | ConvertFrom-Json
if (-not $r1.ok) { Write-Output ($r1 | ConvertTo-Json -Depth 6 -Compress); exit 1 }
$sid = $r1.data.submission.submitId
$w = & $d operation wait $sid --project-id $p --format json | ConvertFrom-Json
if (-not $w.ok) { Write-Output ($w | ConvertTo-Json -Depth 6 -Compress); exit 1 }
$ids = @($w.data | ConvertTo-Json -Depth 10 | Select-String -Pattern '"resourceId":\s*"([0-9a-f-]{36})"' -AllMatches | % { $_.Matches } | % { $_.Groups[1].Value } | Select -Unique)
$i = 0
foreach ($id in $ids) {
  $o = if ($ids.Count -gt 1) { $Out -replace '(\.\w+)$', "-$i`$1" } else { $Out }
  & $d resource download $id --project-id $p --output $o --format json | Out-Null; Write-Output "OK $o"; $i++
}
