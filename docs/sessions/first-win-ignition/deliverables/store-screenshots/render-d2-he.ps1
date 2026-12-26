<#
  render-d2-he.ps1 - Hebrew twin of the D2 "They run their own routine" store
  screenshot. Base: v25 he-raw/05-parent-tasks.png (the Hebrew "משימות" screen,
  1080x2400). Output 1080x1920 (9:16, Play-required). Same recipe as EN D2: drop
  the clipped kid-name tabs, redraw a clean header, violet band at bottom with
  headline + subline + trust strip. Hebrew text is read from he-copy.txt as
  UTF-8 bytes (avoids PS 5.1 console encoding corruption) and drawn RTL.
#>
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$base = "C:\Users\adiel\buff-mobile\docs\marketing-screenshots\v25\he-raw\05-parent-tasks.png"
$copy = "C:\Users\adiel\AppData\Local\Temp\claude\s\507984605654\scratchpad\he-copy.txt"
$out  = "C:\Users\adiel\AppData\Local\Temp\claude\s\507984605654\scratchpad\D2-independence-he.png"

$lines = [System.IO.File]::ReadAllLines($copy, [System.Text.Encoding]::UTF8)
$headline = $lines[0]
$subline  = $lines[1]
$trust    = $lines[2]
$hdr      = $lines[3]   # "משימות"

$violetDeep = [System.Drawing.Color]::FromArgb(255,26,22,54)
$lime       = [System.Drawing.Color]::FromArgb(255,168,230,62)
$white      = [System.Drawing.Color]::White
$soft       = [System.Drawing.Color]::FromArgb(255,210,205,225)
$bg         = [System.Drawing.Color]::FromArgb(255,250,250,250)

$W = 1080
$H = 1920
$src = [System.Drawing.Image]::FromFile($base)   # 1080x2400
$bmp = New-Object System.Drawing.Bitmap($W, $H)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

# bg canvas
$cb = New-Object System.Drawing.SolidBrush($bg)
$g.FillRectangle($cb, 0, 0, $W, $H)
# Draw ONLY the task list (below status bar + header + kid tabs), 1:1, at a top
# margin so the redrawn header has breathing room. Source y470 = just above "בוקר".
$srcTop = 470
$srcRect  = New-Object System.Drawing.Rectangle(0, $srcTop, $W, (2400 - $srcTop))
$destRect = New-Object System.Drawing.Rectangle(0, 165, $W, (2400 - $srcTop))
$g.DrawImage($src, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
$g.FillRectangle($cb, 0, 0, $W, 160)   # keep the top margin clean
$cb.Dispose()

# redraw header "משימות" right-aligned (RTL)
$hdrColor = [System.Drawing.Color]::FromArgb(255,31,36,48)
$hf = New-Object System.Drawing.Font("Segoe UI", 54, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$hbr = New-Object System.Drawing.SolidBrush($hdrColor)
$hsf = New-Object System.Drawing.StringFormat
$hsf.Alignment = [System.Drawing.StringAlignment]::Far
$hsf.FormatFlags = [System.Drawing.StringFormatFlags]::DirectionRightToLeft
$hrect = New-Object System.Drawing.RectangleF(0, 58, 1024, 72)
$g.DrawString($hdr, $hf, $hbr, $hrect, $hsf)
$hbr.Dispose(); $hf.Dispose(); $hsf.Dispose()

# --- bottom band ---
$bandY = 1480; $bandH = $H - $bandY
$bb = New-Object System.Drawing.SolidBrush($violetDeep)
$g.FillRectangle($bb, 0, $bandY, $W, $bandH); $bb.Dispose()
# lime tick top-right (mirrored for RTL)
$lb = New-Object System.Drawing.SolidBrush($lime)
$g.FillRectangle($lb, ($W - 72 - 120), ($bandY+40), 120, 9); $lb.Dispose()

function Draw-FitRtl($g,$t,$x,$y,$w,$h,$startSize,$color,$style){
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $sf.FormatFlags = [System.Drawing.StringFormatFlags]::DirectionRightToLeft
  $s = $startSize; $f = $null
  do {
    if ($f) { $f.Dispose() }
    $f = New-Object System.Drawing.Font("Segoe UI", $s, $style, [System.Drawing.GraphicsUnit]::Pixel)
    $m = $g.MeasureString($t, $f, [int]$w)
    $s -= 2
  } while ((($m.Height -gt $h) -or ($m.Width -gt $w)) -and ($s -gt 16))
  $rect = New-Object System.Drawing.RectangleF($x, $y, $w, $h)
  $br = New-Object System.Drawing.SolidBrush($color)
  $g.DrawString($t, $f, $br, $rect, $sf)
  $br.Dispose(); $f.Dispose(); $sf.Dispose()
}

Draw-FitRtl $g $headline 60 1545 960 110 62 $white ([System.Drawing.FontStyle]::Bold)
Draw-FitRtl $g $subline  90 1668 900 150 36 $soft  ([System.Drawing.FontStyle]::Regular)
Draw-FitRtl $g $trust    90 1835 900 60  32 $lime  ([System.Drawing.FontStyle]::Bold)

$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose(); $src.Dispose()
"SAVED $out"
