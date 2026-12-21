# Run on Windows with Chrome or Edge to regenerate the Open Graph and X images.
param([string]$BrowserPath)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

if (-not $BrowserPath) {
    $BrowserPath = @(
        (Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe')
        (Join-Path ${env:ProgramFiles(x86)} 'Microsoft/Edge/Application/msedge.exe')
    ) | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
}
if (-not $BrowserPath -or -not (Test-Path -LiteralPath $BrowserPath -PathType Leaf)) {
    throw 'Pass the Chrome or Edge executable with -BrowserPath.'
}

$assets = Join-Path $PSScriptRoot '../dist/assets'
$homepage = Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $PSScriptRoot '../dist/portfolio/index.html')
$source = [regex]::Match($homepage, '(?s)<svg class="home-portrait"[^>]*>.*?</svg>')
if (-not $source.Success) {
    throw 'The homepage portrait SVG is missing.'
}

# Embed the full page-view portrait, including its eye and jacket layers, for offline rendering.
$portrait = [regex]::Replace($source.Value, 'href="/assets/(?<file>[\w.-]+\.webp)(?:\?[^"]*)?"', {
    param($match)
    $bytes = [IO.File]::ReadAllBytes((Join-Path $assets $match.Groups['file'].Value))
    'href="data:image/webp;base64,' + [Convert]::ToBase64String($bytes) + '"'
})
if ($portrait.Contains('href="/assets/')) {
    throw 'A homepage portrait image could not be embedded.'
}

$template = @'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1200px; height: __HEIGHT__px; overflow: hidden; }
  body {
    color: #f5f7ff;
    font-family: "Segoe UI", sans-serif;
    background:
      radial-gradient(ellipse at 100% 94%, rgba(235, 149, 146, .64), transparent 36%),
      radial-gradient(ellipse at 82% 21%, rgba(92, 103, 173, .77), transparent 56%),
      linear-gradient(118deg, #0b1020 18%, #151e3a 59%, #27264c);
  }
  main { height: 100%; position: relative; }
  .copy { position: absolute; inset: 58px auto 55px 75px; width: 625px; display: flex; flex-direction: column; }
  .mark { font: italic 42px/1 Georgia, serif; letter-spacing: -3px; }
  .mark span, h1 span { color: #a5b6ff; }
  h1 { margin: 59px 0 16px; font-size: 90px; font-weight: 650; line-height: 1; letter-spacing: -5.5px; }
  .role { margin: 0; font-size: 33px; font-weight: 550; line-height: 1.2; }
  .summary { margin: 19px 0 0; max-width: 520px; color: #c7cdea; font-size: 26px; line-height: 1.35; }
  .domain { margin: auto 0 0; padding-top: 17px; width: 480px; color: #c2ceff; border-top: 1px solid #a5b6ff45; font: 22px/1.2 Consolas, monospace; }
  .portrait { position: absolute; top: 50%; right: 35px; transform: translateY(-50%); width: 426px; margin: 0; }
  .home-portrait { display: block; width: 100%; }
  .portrait-ink-color { flood-color: #d8e2f4; flood-opacity: .78; }
</style>
</head>
<body>
  <main>
    <div class="copy">
      <div class="mark">JZ<span>.</span></div>
      <h1>Jon Zhang<span>.</span></h1>
      <p class="role">GenAI / Agentic AI Engineer</p>
      <p class="summary">I engineer AI systems that orchestrate agents<br /> and automate workflows.</p>
      <p class="domain">jonzhang.dev</p>
    </div>
    <figure class="portrait">__PORTRAIT__</figure>
  </main>
</body>
</html>
'@

$tempRoot = (Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path.TrimEnd('\')
$work = (New-Item -ItemType Directory -Path (Join-Path $tempRoot ('jon-share-' + [guid]::NewGuid().ToString('N')))).FullName
$profile = Join-Path $work 'browser'
$encoderParams = [Drawing.Imaging.EncoderParameters]::new(1)
$encoderParams.Param[0] = [Drawing.Imaging.EncoderParameter]::new([Drawing.Imaging.Encoder]::Quality, [long]92)
$jpeg = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$cards = @(
    @{ Name = 'social-preview'; Height = 630 }
    @{ Name = 'social-preview-x'; Height = 600 }
)

try {
    foreach ($card in $cards) {
        $html = Join-Path $work ($card.Name + '.html')
        $png = Join-Path $work ($card.Name + '.png')
        $output = Join-Path $work ($card.Name + '.jpg')
        $template.Replace('__HEIGHT__', $card.Height).Replace('__PORTRAIT__', $portrait) |
            Set-Content -LiteralPath $html -Encoding utf8
        $arguments = @(
            '--headless'
            '--disable-gpu'
            '--hide-scrollbars'
            '--no-first-run'
            '--no-default-browser-check'
            '--force-device-scale-factor=1'
            "--window-size=1200,$($card.Height)"
            ('--user-data-dir="{0}"' -f $profile)
            ('--screenshot="{0}"' -f $png)
            ('"{0}"' -f ([uri]$html).AbsoluteUri)
        )
        $process = Start-Process -FilePath $BrowserPath -ArgumentList $arguments -PassThru -Wait -WindowStyle Hidden
        if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $png)) {
            throw "The browser could not render $($card.Name)."
        }
        $image = [Drawing.Image]::FromFile($png)
        try {
            if ($image.Width -ne 1200 -or $image.Height -ne $card.Height) {
                throw "Unexpected dimensions for $($card.Name): $($image.Width)x$($image.Height)."
            }
            $image.Save($output, $jpeg, $encoderParams)
        } finally {
            $image.Dispose()
        }
    }

    foreach ($card in $cards) {
        $name = $card.Name + '.jpg'
        Copy-Item -LiteralPath (Join-Path $work $name) -Destination (Join-Path $assets $name)
    }
} finally {
    $encoderParams.Dispose()
    $resolvedWork = (Resolve-Path -LiteralPath $work).Path
    if ((Split-Path -Parent $resolvedWork) -eq $tempRoot) {
        Remove-Item -LiteralPath $resolvedWork -Recurse -Force
    }
}
