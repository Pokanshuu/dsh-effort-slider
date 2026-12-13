# dsh-effort-slider

A Codex-style reasoning-effort slider inside the DeepSeek Harness composer model menu.

The shipped model menu lists reasoning levels; this plugin replaces that list with a slider that lives directly in the menu: the current level name sits on top, the model entry below it, and the track underneath. Drag to preview a level, release to apply it once — never mid-drag. The top level turns purple, with a light band sweeping the bar and soft sparks flowing behind the knob.

| Off | Low |
| --- | --- |
| ![Off](assets/state-off.png) | ![Low](assets/state-low.png) |

| High | Max |
| --- | --- |
| ![High](assets/state-high.png) | ![Max](assets/state-max.png) |

The top level, closer up:

![Max particles](assets/preview-2.png)

## What it changes

- `推理等级 / Effort` row becomes an inline slider block with the level name
  (blue below the top level, purple at the top).
- The model entry (`DeepSeek-V4.1-Flash ›`) moves into that block; it is the only
  submenu left in the menu — clicking it opens the model list.
- Level stops come from the current model's adapter metadata: every published level
  gets a stop, including `off` (shown as "关闭"/"Off"), plus a "默认"/"Default" stop
  when the adapter declares no default.
- Dragging previews; releasing (pointer up, or key up) submits one selection through
  the same session directory the shipped menu uses, so the trigger caption and the
  `/model` popup stay in sync.
- Press feedback (thumb scales, the bar dims), damped follow (0.34/frame), snap to
  the nearest stop on release.
- Top level: purple gradient, a sweeping sheen, and soft particles that stream
  behind the knob inside the bar and fade out before the ends.

## Install

From the marketplace: install via [dsh-market](https://github.com/dsh-market/dsh-market) or `dsh plugin add`.

From this repository:

```sh
dsh plugin add github:Pokanshuu/dsh-effort-slider
```

Or install the directory locally (Plugins → Add plugin → local folder).

No build step: the browser half is a ready `client.js` module, the host half is a
no-op `apply()` — the bundle only ships UI.

## Limits

- The menu card is 240px wide; the slider follows that width.
- The shipped `模型` and `推理等级` rows are still rendered by the core UI. A plugin
  cannot unregister them, so this plugin hides them while its own block is mounted
  (found via the label slot's `data-provider-id` and the sibling row) and restores
  them on unmount. A future menu restructure could surface duplicates; the slider
  itself keeps working.
- Disabling team mode is still done through the shipped `智能体团队协作` row: a client
  plugin cannot reach `remote.agentTeams` here (`ctx.get('remote')` is unavailable and
  a plugin-level `remote` dependency parks the whole plugin), so the inline switch was
  dropped rather than shipped broken.
- `prefers-reduced-motion` turns off the sheen and the particles.

## Development

`client.js` is the whole UI; it registers two contributions on the model-menu
extension points:

- `conversation.input.model.options` — the inline block (order `-1`);
- CSS module-free styles injected once through `ctx.effect`.

The directory is linked into the profile, so editing `client.js` hot-reloads the
menu. `docs/DETAIL.md` documents the layout numbers and the reasoning behind the
slot choice.

## Optional: `apply-codex-ui-patches.ps1`

Not part of this plugin's behaviour. The script patches an installed
`@michengai/dsh-codex-ui` for two unrelated cosmetic bugs (inline-completion keycap
font/padding, and a composer card whose background was ~64% opaque with three stacked
outlines). It is idempotent, writes a `.bak` next to the file, and prints what it
changed. Run it again after updating or reinstalling codex-ui:

```powershell
pwsh -NoProfile -File ./apply-codex-ui-patches.ps1
```

Both fixes were also reported upstream; once codex-ui ships them the script has
nothing to do.
