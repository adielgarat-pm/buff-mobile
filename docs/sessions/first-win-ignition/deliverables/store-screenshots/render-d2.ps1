<#
  render-d2.ps1 - D2 "They run their own routine" store screenshot.
  Base: v25 EN 03-whole-routine.png (Tasks screen). Overlays a taller dark
  violet band at the bottom (covers the old caption) with headline + subline +
  trust strip, in the v25 brand language (violet 1a1636, lime a8e63e, Segoe UI).
  Non-ASCII glyphs (em dash, middot) built with [char] codes to avoid PS 5.1
  encoding corruption.
#>
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$base = "C:\Users\adiel\buff-mobile\docs\marketing-screenshots\v25\EN\screenshots\03-whole-routine.png"
$out  = "C:\Users\adiel\AppData\Local\Temp\claude\s\507984605654\scratchpad\D2-independence-en.png"

$violetDeep = [System.Drawing.Color]::FromArgb(255,26,22,54)
$lime       = [System.Drawing.Color]::FromArgb(255,168,230,62)
$white      = [System.Drawing.Color]::White
$soft       = [System.Drawing.Color]::FromArgb(255,210,205,225)

$emdash = [char]0x2014
$mid    = [char]0x00B7
$headline = "They run their own routine."
$subline  = "Shared wins that build real independence " + $emdash + " until they've got it on their own."
$trust    = "Free  " + $mid + "  no card  " + $mid + "  no ads"

$src = [System.Drawing.Image]::FromFile($base)
$bmp = New-Object System.Drawing.Bitmap($src.Width, $src.Height)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$W = $src.Width   # 1080
$H = $src.Height  # 1920

# Drop the clipped kid-name tabs entirely (Adi: "maybe without them if they
# don't fit"). Cover the base's clipped title AND the tab row with a clean bg
# block, then redraw a single clean "Tasks" header. The checked task list alone
# carries the "they run their own routine" message.
$bg = [System.Drawing.Color]::FromArgb(255,250,250,250)   # app background (sampled)
$cb = New-Object System.Drawing.SolidBrush($bg)
$g.FillRectangle($cb, 0, 0, $W, $H)
# Draw ONLY the source below the clipped title + kid-name tabs (never draw the
# clipped region, so no remnants are possible). 1:1, no scaling.
$srcTop = 270
$srcRect  = New-Object System.Drawing.Rectangle(0, $srcTop, $W, ($H - $srcTop))
$destRect = New-Object System.Drawing.Rectangle(0, 165, $W, ($H - $srcTop))
$g.DrawImage($src, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
$cb.Dispose()
$hdrColor = [System.Drawing.Color]::FromArgb(255,31,36,48)
$hf = New-Object System.Drawing.Font("Segoe UI", 54, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$hbr = New-Object System.Drawing.SolidBrush($hdrColor)
$g.DrawString("Tasks", $hf, $hbr, 56, 66)
$hbr.Dispose(); $hf.Dispose()

# --- bottom band ---
$bandY = 1480; $bandH = $H - $bandY
$bb = New-Object System.Drawing.SolidBrush($violetDeep)
$g.FillRectangle($bb, 0, $bandY, $W, $bandH); $bb.Dispose()
# lime tick top-left
$lb = New-Object System.Drawing.SolidBrush($lime)
$g.FillRectangle($lb, 72, ($bandY+40), 120, 9); $lb.Dispose()

function Draw-Fit($g,$t,$x,$y,$w,$h,$startSize,$color,$style){
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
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

Draw-Fit $g $headline 60 1545 960 110 62 $white ([System.Drawing.FontStyle]::Bold)
Draw-Fit $g $subline  90 1668 900 150 36 $soft  ([System.Drawing.FontStyle]::Regular)
Draw-Fit $g $trust    90 1835 900 60  32 $lime  ([System.Drawing.FontStyle]::Bold)

$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose(); $src.Dispose()
"SAVED $out"
