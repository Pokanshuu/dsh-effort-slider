# Applies this profile's codex-ui patches to the installed @michengai/dsh-codex-ui.
#
# Two fixes that belong to codex-ui, not to this plugin:
#   1. inline-completion hint: the Tab keycap had no font-family and the row had
#      padding-right: 0, so it rendered in the UA monospace font and hugged the edge;
#   2. composer surface: the card was ~64% opaque (times the frost factor) with three
#      stacked outlines (host border + glass rim + a 1px top highlight), so it read as
#      translucent with a thick border.
#
# Re-run this after updating or reinstalling codex-ui. It is idempotent: the presence of
# the patched snippet means "nothing to do". It never touches other packages.

param(
  [string]$ProfileDir = $env:DSH_PROFILE_DIR
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

if ([string]::IsNullOrWhiteSpace($ProfileDir)) {
  $ProfileDir = Join-Path $HOME '.dsh\profiles\desktop'
}
$target = Join-Path $ProfileDir 'node_modules\@michengai\dsh-codex-ui\lib\client.js'
if (-not (Test-Path -LiteralPath $target)) {
  Write-Error "codex-ui not found at $target (pass -ProfileDir <profile directory>)."
  exit 2
}

$utf8 = New-Object System.Text.UTF8Encoding($false)
$text = [System.IO.File]::ReadAllText($target)
$original = $text
$applied = New-Object System.Collections.Generic.List[string]
$skipped = New-Object System.Collections.Generic.List[string]

function Apply([string]$name, [string]$old, [string]$new) {
  if ($script:text.Contains($new)) { $script:skipped.Add($name); return }
  if (-not $script:text.Contains($old)) {
    $script:skipped.Add("$name (anchor not found — codex-ui changed, check manually)")
    return
  }
  $script:text = $script:text.Replace($old, $new)
  $script:applied.Add($name)
}

# 1. Tab keycap: inherit the UI font, and give the hint row a right inset.
$oldKeycap = "`t`t`tflex: `"none`",`n`t`t`tfontSize: `"11px`",`n`t`t`tlineHeight: `"16px`",`n`t`t`tpadding: `"0 5px`","
$newKeycap = "`t`t`tflex: `"none`",`n`t`t`tfontFamily: `"inherit`",`n`t`t`tfontWeight: 400,`n`t`t`tletterSpacing: `"0`",`n`t`t`tfontSize: `"11px`",`n`t`t`tlineHeight: `"16px`",`n`t`t`tpadding: `"0 6px`","
Apply 'keycap font + padding' $oldKeycap $newKeycap

$oldRow = "`t`t`tpaddingRight: `"0px`",`n`t`t`tpaddingBottom: `"0px`",`n`t`t`tpaddingLeft: `"2px`","
$newRow = "`t`t`tpaddingRight: `"6px`",`n`t`t`tpaddingBottom: `"0px`",`n`t`t`tpaddingLeft: `"2px`","
Apply 'hint row right inset' $oldRow $newRow

# 2. Composer material: flat 90% in every glass mode, one hairline instead of three rings.
Apply 'composer fill variable' `
  '--dsh-glass-card-raised:color-mix(in srgb, var(--dsw-alias-bg-layer-1) calc(64% * var(--dsh-glass-frost,1)), transparent);' `
  '--dsh-glass-card-raised:color-mix(in srgb, var(--dsw-alias-bg-layer-1) 90%, transparent);'

$oldComposer = @'
[data-dsh-glass-float] [data-composer-card] > [data-dcu-glass-composer-surface] {
  background: var(--dsh-glass-card-raised) !important;
  backdrop-filter: blur(max(var(--dsh-glass-blur, 12px), 12px)) !important;
  -webkit-backdrop-filter: blur(max(var(--dsh-glass-blur, 12px), 12px)) !important;
}
'@
$newComposer = @'
[data-dsh-glass] [data-composer-card] {
  border-color: transparent !important;
  box-shadow: none !important;
  outline: none !important;
}
[data-dsh-glass] [data-composer-card] > [data-dcu-glass-composer-surface] {
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 90%, transparent) !important;
  border: 0 !important;
  outline: none !important;
  border-radius: inherit !important;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35), 0 0 0 0.5px rgba(255, 255, 255, 0.08) !important;
  backdrop-filter: blur(max(var(--dsh-glass-blur, 12px), 12px)) !important;
  -webkit-backdrop-filter: blur(max(var(--dsh-glass-blur, 12px), 12px)) !important;
}
'@
Apply 'composer surface' $oldComposer $newComposer

if ($text -ne $original) {
  $backup = "$target.bak"
  if (-not (Test-Path -LiteralPath $backup)) { Copy-Item -LiteralPath $target -Destination $backup }
  [System.IO.File]::WriteAllText($target, $text, $utf8)
}

foreach ($item in $applied) { Write-Output "patched: $item" }
foreach ($item in $skipped) { Write-Output "skipped: $item" }
if ($applied.Count -eq 0) { Write-Output 'nothing to do — already patched (or anchors changed).' }
Write-Output "target: $target"
Write-Output 'Reload the page (or restart the app) for the CSS to take effect.'
