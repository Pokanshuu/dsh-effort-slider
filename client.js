/**
 * Browser half of the effort-slider bundle.
 *
 * Replaces the shipped reasoning-effort list row with a slider that lives directly
 * in the composer model menu (no second-level pane): the level name sits above the
 * track, the thumb follows the pointer with damping, and the selection is submitted
 * once, when the gesture ends. Sparks stream behind the thumb while it moves and keep
 * flowing, in purple, while the slider rests on the top level.
 */
window.__ModuleLoader__.load({
  id: 'dsh-effort-slider',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'effort-slider'

    /** Simplified Chinese copy; the key set is the source of truth. */
    const zh = {
      'row.label': '推理等级',
      'row.aria': '推理等级，当前 {effort}',
      'pane.empty': '当前模型没有提供推理等级。',
      'pane.failed': '推理等级没切换成功：{message}',
      'slider.aria': '推理等级滑块，共 {count} 档，当前 {effort}',
      'slider.hint': '左右拖动或按方向键切换',
      'pane.default': '默认',
      'pane.off': '关闭',
      'team.label': '开启智能体团队协作',
      'team.failed': '智能体团队协作切换失败：{message}',
      'team.unavailable': '智能体团队协作服务不可用',
    }

    /** English copy. */
    const en = {
      'row.label': 'Effort',
      'row.aria': 'Effort, currently {effort}',
      'pane.empty': 'This model provides no effort levels.',
      'pane.failed': 'Could not change effort: {message}',
      'slider.aria': 'Effort slider, {count} levels, currently {effort}',
      'slider.hint': 'Drag or use the arrow keys',
      'pane.default': 'Default',
      'pane.off': 'Off',
      'team.label': 'Enable agent teamwork',
      'team.failed': 'Could not change agent teamwork: {message}',
      'team.unavailable': 'Agent teamwork is unavailable',
    }

    /** Keys the slider consumes so the menu's row navigation never sees them. */
    const STEP_KEYS = new Set(['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])

    const CSS = `
.dsh-es-block {
  position: relative;
  /* 4px here + the card's own 4px padding puts the header surface 8px inside the
     card, matching its 8px side gap. */
  padding: 4px 8px 12px;
  margin: 0;
}
.dsh-es-block::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 0;
  height: 1px;
  background: var(--dsw-alias-border-l1);
}
.dsh-es-title {
  display: block;
  text-align: center;
  font-size: 15px;
  line-height: 22px;
  font-weight: 500;
  color: #58a6ff;
  transition: color 220ms ease;
}
.dsh-es-title[data-max] { color: #c084fc; }
.dsh-es-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  box-sizing: border-box;
  /* The hover surface keeps an 8px gap to the card edge and stays concentric:
     outer lg 16 − inset 8 = sm 8. */
  width: calc(100% + 8px);
  margin: 0 -4px 12px;
  /* Flatter than the side padding: the header is a two-line label, not a row, and
     the extra vertical padding made the menu feel top-heavy. */
  padding: 4px 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm) !important;
  background: transparent;
  color: inherit;
  font-family: inherit;
  cursor: pointer;
}
.dsh-es-head:hover,
.dsh-es-head:focus-visible {
  outline: none;
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsh-es-model {
  display: flex;
  /* Baseline, not center: the chevron is a text glyph, so it shares the name's baseline
     instead of floating in the middle of the 18px line box. */
  align-items: baseline;
  justify-content: center;
  gap: 3px;
  max-width: 100%;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-es-model-name {
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-es-chevron { flex: none; opacity: 0.75; line-height: inherit; }

.dsh-es-track {
  position: relative;
  box-sizing: border-box;
  /* The bar stays thinner than the knob, so the thumb reads as a circle riding it. */
  height: 24px;
  cursor: pointer;
  touch-action: none;
  outline: none;
  user-select: none;
  /* One travel axis: --r is the damped position in 0..1; the thumb, the fill, and
     the stop dots all resolve their geometry from it, inset by half the thumb so
     nothing overflows the track's rounded ends. */
  --r: 0;
  transition: box-shadow 160ms ease;
}
/* The bar paints on a pseudo-element: a theme layer rewrites element radii to the
   sm token, and clip-path on the track itself would also crop the thicker knob. */
.dsh-es-track::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: rgba(127, 130, 140, 0.26);
  clip-path: inset(0 round 999px);
  pointer-events: none;
  transition: background-color 160ms ease;
}
.dsh-es-track:focus-visible { outline: 2px solid var(--dsw-alias-border-l1); outline-offset: 2px; }
.dsh-es-track[data-busy] { cursor: default; opacity: 0.55; }
.dsh-es-track[data-pressed]::before { background: rgba(127, 130, 140, 0.34); }
.dsh-es-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: calc(15px + var(--r) * (100% - 30px));
  border-radius: 999px !important;
  clip-path: inset(0 round 999px);
  background: linear-gradient(90deg, #2f7bff, #63a9ff);
}
/* Two stacked gradients cross-fade: a gradient background is not animatable, so the
   purple top-stop rides on a pseudo-element whose opacity eases in instead of snapping. */
.dsh-es-fill::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(90deg, #7c3aed, #c026d3);
  opacity: 0;
  transition: opacity 320ms cubic-bezier(0.22, 0.61, 0.36, 1);
}
.dsh-es-track[data-max] .dsh-es-fill::before { opacity: 1; }
/* Top stop: a light band keeps sweeping the whole bar, so the "max" state reads as
   one continuous stream rather than a few sparks around the knob. */
.dsh-es-track[data-max] .dsh-es-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  width: 45%;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.32) 50%, rgba(255, 255, 255, 0) 100%);
  animation: dsh-es-sheen 1500ms linear infinite;
}
@keyframes dsh-es-sheen {
  from { transform: translateX(-100%); }
  to { transform: translateX(320%); }
}
.dsh-es-dot {
  position: absolute;
  top: 50%;
  width: 5px;
  height: 5px;
  margin: -2.5px 0 0 -2.5px;
  pointer-events: none;
}
.dsh-es-thumb {
  position: absolute;
  top: 50%;
  width: 30px;
  height: 30px;
  margin: -15px 0 0 -15px;
  left: calc(15px + var(--r) * (100% - 30px));
  overflow: visible;
  pointer-events: none;
  transform: scale(1);
  transform-origin: center;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.4));
  transition: transform 120ms ease, filter 160ms ease;
}
.dsh-es-track[data-pressed] .dsh-es-thumb {
  transform: scale(1.16);
  filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.5));
}
.dsh-es-track[data-max] .dsh-es-thumb {
  filter: drop-shadow(0 0 3px rgba(192, 38, 211, 0.55)) drop-shadow(0 1px 3px rgba(0, 0, 0, 0.45));
}
/* codex-ui 的行内补全提示：它的 <kbd> 没覆盖 UA 的等宽字体，整行右侧内边距也是 0，
   于是 Tab 键帽贴着卡片边缘、字形还跟正文不一致。这里兜一层，插件升级后不会退回。 */
[data-composer-prediction] { padding-right: 6px !important; }
[data-composer-prediction] > kbd {
  font-family: inherit !important;
  font-weight: 400 !important;
  letter-spacing: 0 !important;
}
/* 输入栏材质兜底：codex-ui 的墨玻璃把底色再乘一层磨砂系数，实际比标称更透；粗线则是
   宿主描边 + 玻璃层 rim + 顶部 1px 高光三条叠出来的。这里固定 90% 底色，清掉三圈描边，
   只留一条 0.5px/8% 的极淡轮廓和一层软投影。 */
[data-composer-card] {
  border-color: transparent !important;
  box-shadow: none !important;
  outline: none !important;
}
[data-composer-card] > [data-dcu-glass-composer-surface] {
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 90%, transparent) !important;
  border: 0 !important;
  outline: none !important;
  border-radius: inherit !important;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35), 0 0 0 0.5px rgba(255, 255, 255, 0.08) !important;
}
.dsh-es-sparks {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  clip-path: inset(0 round 999px);
  overflow: hidden;
  pointer-events: none;
}
.dsh-es-spark {
  position: absolute;
  top: 50%;
  height: 1.5px;
  border-radius: 999px;
  pointer-events: none;
  filter: blur(0.2px);
  will-change: transform, opacity;
  animation-name: dsh-es-flow;
  animation-timing-function: cubic-bezier(0.25, 0.55, 0.35, 1);
  animation-fill-mode: both;
}
@keyframes dsh-es-flow {
  from {
    opacity: 0.75;
    transform: translate(calc(-50% + 0px), -50%) scale(1);
  }
  70% { opacity: 0.22; }
  to {
    opacity: 0;
    transform: translate(calc(-50% + var(--dx, 0px)), calc(-50% + var(--dy, 0px))) scale(0.4);
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-es-spark { display: none; }
  .dsh-es-track[data-max] .dsh-es-fill::after { animation: none; opacity: 0; }
  .dsh-es-title, .dsh-es-fill, .dsh-es-thumb, .dsh-es-track { transition: none; }
}
`

    /** Live services captured by apply(); components read them during render. */
    const shared = { directories: null, remote: null, context: null }

    /**
     * Find the catalog entry behind the session's current selection.
     * @param {object} state - ModelDirectoryState snapshot.
     * @returns {{ group: object, model: object, reasoning: object | undefined } | undefined} entry, if the model is listed.
     */
    function entryOf(state) {
      const current = state.current
      if (current === null || current === undefined) return undefined
      for (const group of state.groups) {
        if (group.id !== current.provider) continue
        for (const model of group.models) {
          if (model.id === current.model) return { group, model, reasoning: model.reasoning }
        }
      }
      return undefined
    }

    /** Compare two effort ids, treating undefined and null alike. */
    function sameEffort(left, right) {
      return (left === undefined ? null : left) === (right === undefined ? null : right)
    }

    /**
     * Build the slider stops the way the shipped effort list builds its rows.
     * @param {object} entry - catalog entry holding optional reasoning metadata.
     * @param {(key: string, values?: object) => string} t - bound translate.
     * @returns {{ key: string, effort: string | undefined, label: string }[]} stops in ascending order.
     */
    function levelsOf(entry, t) {
      const reasoning = entry.reasoning
      if (reasoning === undefined || !Array.isArray(reasoning.efforts)) return []
      const levels = []
      if (reasoning.defaultEffort === undefined) {
        levels.push({ key: 'provider-default', effort: undefined, label: t('pane.default') })
      }
      // Every level the adapter publishes takes a stop, including `off`: the slider
      // is the only effort control here, so hiding the leftmost stop would leave no
      // way back to "thinking off". Its published name may be untranslated, so the
      // off stop shows the slider's own label.
      for (const level of reasoning.efforts) {
        levels.push({
          key: `effort:${level.id}`,
          effort: level.id,
          label: level.id === 'off' ? t('pane.off') : level.name,
        })
      }
      return levels
    }

    /** Resolve the session's shared model directory. */
    function useDirectory(sessionId) {
      return React.useMemo(() => shared.directories.directoryFor(sessionId), [sessionId])
    }

    /** Subscribe to one directory store through uSES. */
    function useDirectoryState(directory) {
      const subscribe = React.useCallback((listener) => directory.store.subscribe(listener), [directory])
      const snapshot = React.useCallback(() => directory.store.getSnapshot(), [directory])
      return React.useSyncExternalStore(subscribe, snapshot, snapshot)
    }

    /** The inline effort slider: title, track, damped thumb, and its trailing sparks. */
    function EffortBlock(props) {
      const { t, locked, sessionId } = props
      const rowRef = React.useRef(null)
      const trackRef = React.useRef(null)
      const modelCellRef = React.useRef(null)
      const directory = useDirectory(sessionId)
      const state = useDirectoryState(directory)
      const entry = entryOf(state)
      const visible = entry !== undefined && entry.reasoning !== undefined
      const levels = visible ? levelsOf(entry, t) : []
      const count = levels.length
      const reasoning = visible ? entry.reasoning : undefined
      const currentId = state.current === null || state.current === undefined
        ? undefined
        : state.current.reasoningEffort ?? (reasoning === undefined ? undefined : reasoning.defaultEffort)
      const currentIndex = Math.max(0, levels.findIndex((level) => sameEffort(level.effort, currentId)))
      const busy = locked || state.pending !== null

      const [index, setIndex] = React.useState(currentIndex)
      const [pressed, setPressed] = React.useState(false)
      const [sparks, setSparks] = React.useState([])
      const position = React.useRef(count > 1 ? currentIndex / (count - 1) : 0)
      const target = React.useRef(position.current)
      const frame = React.useRef(0)
      const dragging = React.useRef(false)
      const direction = React.useRef(0)
      const sparkSeq = React.useRef(0)
      const focusedRef = React.useRef(false)

      const atMax = count > 1 && index === count - 1
      const shownLevel = levels[Math.max(0, Math.min(index, count - 1))]

      /** Move the fill and the thumb to the current damped position. */
      const paint = React.useCallback(() => {
        const track = trackRef.current
        if (track === null) return
        track.style.setProperty('--r', String(position.current))
      }, [])

      /** Ease toward the target position; one loop drives every in-flight move. */
      const animate = React.useCallback(() => {
        if (frame.current !== 0) return
        const step = () => {
          const remaining = target.current - position.current
          if (Math.abs(remaining) < 0.0012) {
            position.current = target.current
            paint()
            frame.current = 0
            return
          }
          position.current += remaining * 0.34
          paint()
          frame.current = requestAnimationFrame(step)
        }
        frame.current = requestAnimationFrame(step)
      }, [paint])

      React.useEffect(() => {
        if (dragging.current) return
        target.current = count > 1 ? currentIndex / (count - 1) : 0
        setIndex(currentIndex)
        animate()
      }, [currentIndex, count, animate])

      React.useEffect(() => () => {
        if (frame.current !== 0) cancelAnimationFrame(frame.current)
      }, [])

      // Paint owns the thumb and fill geometry, so React re-renders never fight the
      // eased position with a snapped one.
      React.useLayoutEffect(() => { paint() })

      // The slider is the menu's primary control: take the keyboard once, on mount.
      React.useEffect(() => {
        if (focusedRef.current || trackRef.current === null) return
        focusedRef.current = true
        trackRef.current.focus({ preventScroll: true })
      }, [visible])

      // This block replaces the shipped model cell and effort cell; a plugin cannot
      // unregister either, so hide both twins while the block is mounted. The model
      // cell is found by the label slot's data attributes instead of localized text,
      // and its click is forwarded from the block's own model line.
      React.useEffect(() => {
        const row = rowRef.current
        if (row === null) return undefined
        const surface = row.closest('[data-model-menu]')
        if (surface === null) return undefined
        const cells = Array.from(surface.children).filter((child) =>
          child.tagName === 'BUTTON' && child.getAttribute('role') === 'menuitem')
        const modelCell = cells.find((cell) => cell.querySelector('[data-provider-id]') !== null) ?? null
        const effortCell = modelCell === null ? null : cells[cells.indexOf(modelCell) + 1] ?? null
        const masked = [modelCell, effortCell].filter((cell) => cell !== null)
        modelCellRef.current = modelCell
        for (const cell of masked) cell.style.display = 'none'
        return () => {
          modelCellRef.current = null
          for (const cell of masked) cell.style.display = ''
        }
      }, [visible])

      // Sparks stream behind the thumb while it is held, and keep drifting, purple,
      // while the slider rests on the top level.
      React.useEffect(() => {
        if (count < 2) return undefined
        if (!pressed && !atMax) return undefined
        const period = pressed ? 40 : 34
        const timer = setInterval(() => {
          const id = ++sparkSeq.current
          // Behind the thumb: opposite the drag, and inward at the top stop where
          // the thumb rests on the track's right end.
          const heading = atMax && !pressed ? 1 : (direction.current === 0 ? 1 : direction.current)
          const travel = atMax ? 26 + Math.random() * 34 : 22 + Math.random() * 30
          const tint = atMax
            ? ['#ffffff', '#f5d0fe', '#fbcfe8', '#e9d5ff'][id % 4]
            : ['#ffffff', '#dbeafe', '#bfdbfe'][id % 3]
          setSparks((list) => [...list.slice(-26), {
            id,
            // At the top stop the stream fills the whole bar instead of hugging the knob.
            left: atMax ? Math.random() : position.current,
            dx: `${-heading * travel}px`,
            // Gentle vertical scatter only: the stream must stay inside the bar, which
            // is 24px tall and clips whatever leaves the pill.
            dy: `${(Math.random() - 0.5) * 10}px`,
            size: `${(atMax ? 7 + Math.random() * 12 : 6 + Math.random() * 8).toFixed(1)}px`,
            duration: `${Math.round((atMax ? 460 : 380) + Math.random() * 200)}ms`,
            tint,
          }])
        }, period)
        return () => clearInterval(timer)
      }, [pressed, atMax, count])

      const ratioAt = (clientX) => {
        const track = trackRef.current
        if (track === null || count < 2) return 0
        const rect = track.getBoundingClientRect()
        if (rect.width <= 0) return 0
        return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1)
      }

      /** Follow the pointer continuously; the label snaps to the nearest stop. */
      const follow = (clientX) => {
        const ratio = ratioAt(clientX)
        if (ratio !== target.current) direction.current = ratio > target.current ? 1 : -1
        target.current = ratio
        const next = Math.round(ratio * (count - 1))
        setIndex((previous) => (previous === next ? previous : next))
        animate()
      }

      /** Submit the stop the gesture settled on; releasing on the current stop submits nothing. */
      const commit = (next) => {
        const level = levels[next]
        if (level === undefined || state.current === null || state.current === undefined) return
        if (sameEffort(level.effort, currentId)) return
        const selection = {
          provider: state.current.provider,
          model: state.current.model,
          ...(level.effort === undefined ? {} : { reasoningEffort: level.effort }),
        }
        const fail = (message) => { props.reportFailure(t('pane.failed', { message })) }
        let pending
        try {
          pending = directory.select(selection)
        } catch (error) {
          fail(error instanceof Error ? error.message : String(error))
          return
        }
        Promise.resolve(pending).then((result) => {
          if (result !== undefined && result !== null && result.ok === false) {
            const cause = result.error === undefined || result.error === null
              ? 'unknown'
              : `${result.error.code}: ${result.error.message}`
            fail(cause)
          }
        }, (error) => {
          fail(error instanceof Error ? error.message : String(error))
        })
      }

      const onPointerDown = (event) => {
        if (busy || count < 2) return
        if (typeof event.button === 'number' && event.button !== 0) return
        dragging.current = true
        setPressed(true)
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* capture is best effort */ }
        if (trackRef.current !== null) trackRef.current.focus({ preventScroll: true })
        follow(event.clientX)
        event.preventDefault()
      }

      const onPointerMove = (event) => {
        if (!dragging.current) return
        follow(event.clientX)
      }

      const endDrag = (event, cancelled) => {
        if (!dragging.current) return
        dragging.current = false
        setPressed(false)
        try { event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* capture is best effort */ }
        const ratio = cancelled ? target.current : ratioAt(event.clientX)
        const next = Math.round(ratio * (count - 1))
        target.current = count > 1 ? next / (count - 1) : 0
        setIndex(next)
        animate()
        if (!cancelled) commit(next)
      }

      const onKeyDown = (event) => {
        if (count < 2 || !STEP_KEYS.has(event.key)) return
        event.preventDefault()
        event.stopPropagation()
        if (busy) return
        const base = Math.round(target.current * (count - 1))
        let next = base
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'PageUp') next = Math.min(base + 1, count - 1)
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown' || event.key === 'PageDown') next = Math.max(base - 1, 0)
        else if (event.key === 'Home') next = 0
        else next = count - 1
        if (next === base) return
        direction.current = next > base ? 1 : -1
        target.current = next / (count - 1)
        setIndex(next)
        animate()
      }

      const onKeyUp = (event) => {
        if (count < 2 || busy || !STEP_KEYS.has(event.key)) return
        event.stopPropagation()
        commit(Math.round(target.current * (count - 1)))
      }

      if (!visible || count === 0) return null

      /** Track geometry for one stop: the same inset axis the thumb and fill use. */
      const stopOffset = (stop) => `calc(15px + ${count === 1 ? 0 : stop / (count - 1)} * (100% - 30px))`

      const block = h('div', { ref: rowRef, className: 'dsh-es-block' },
        h('button', {
          type: 'button',
          className: 'dsh-es-head',
          title: entry.model.name,
          onClick: () => {
            const cell = modelCellRef.current
            if (cell !== null) cell.click()
          },
        },
          h('span', { className: 'dsh-es-title', 'data-max': atMax ? '' : undefined }, shownLevel === undefined ? '' : shownLevel.label),
          h('span', { className: 'dsh-es-model' },
            h('span', { className: 'dsh-es-model-name' }, entry.model.name),
            h('span', { className: 'dsh-es-chevron', 'aria-hidden': 'true' }, '›'),
          ),
        ),
        h('div', {
          ref: trackRef,
          className: 'dsh-es-track',
          role: 'slider',
          tabIndex: 0,
          'aria-label': t('slider.aria', { count, effort: shownLevel === undefined ? '' : shownLevel.label }),
          'aria-valuemin': 0,
          'aria-valuemax': Math.max(0, count - 1),
          'aria-valuenow': index,
          'aria-valuetext': shownLevel === undefined ? '' : shownLevel.label,
          'aria-disabled': busy ? 'true' : undefined,
          'data-max': atMax ? '' : undefined,
          'data-pressed': pressed ? '' : undefined,
          'data-busy': busy ? '' : undefined,
          onPointerDown,
          onPointerMove,
          onPointerUp: (event) => { endDrag(event, false) },
          onPointerCancel: (event) => { endDrag(event, true) },
          onKeyDown,
          onKeyUp,
        },
          h('div', { className: 'dsh-es-fill' }),
          levels.map((level, stop) => h('svg', {
            key: level.key,
            className: 'dsh-es-dot',
            viewBox: '0 0 6 6',
            width: 6,
            height: 6,
            style: { left: stopOffset(stop) },
            'aria-hidden': 'true',
          }, h('circle', { cx: 3, cy: 3, r: 3, fill: 'rgba(255, 255, 255, 0.62)' }))),
          h('span', { className: 'dsh-es-sparks', 'aria-hidden': 'true' },
            sparks.map((spark) => h('span', {
              key: spark.id,
              className: 'dsh-es-spark',
              style: {
                left: `calc(15px + ${spark.left} * (100% - 30px))`,
                width: spark.size,
                background: `linear-gradient(90deg, ${spark.tint}00, ${spark.tint}, ${spark.tint}00)`,
                animationDuration: spark.duration,
                '--dx': spark.dx,
                '--dy': spark.dy,
              },
              onAnimationEnd: () => { setSparks((list) => list.filter((item) => item.id !== spark.id)) },
            })),
          ),
          h('svg', {
            className: 'dsh-es-thumb', viewBox: '0 0 30 30', width: 30, height: 30, 'aria-hidden': 'true',
          }, h('circle', { cx: 15, cy: 15, r: 15, fill: '#ffffff' })),
        ),
      )
      return block
    }

    return {
      inject: ['slots', 'locale', 'modelDirectories'],
      apply(ctx) {
        shared.directories = ctx.modelDirectories
        ctx.effect(() => {
          const style = document.createElement('style')
          style.id = 'dsh-effort-slider-style'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'effort-slider: styles')
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'effort-slider: dictionaries')
        ctx.effect(() => {
          /** Menus this run already tracks; values are their ResizeObservers. */
          const watched = new Map()
          /** Height of the last settled layout, per surface. */
          const heights = new WeakMap()
          /** Surfaces currently animating, so their own resize frames are ignored. */
          const animating = new WeakSet()

          const settle = (surface) => {
            const to = surface.getBoundingClientRect().height
            const from = heights.get(surface)
            heights.set(surface, to)
            if (from === undefined || animating.has(surface) || Math.abs(to - from) < 8) return
            animating.add(surface)
            // Height only: the pane's content is clipped by the card's overflow, so
            // the old surface slides away and the new one slides in under a fixed
            // opacity. No fade, by request.
            const animation = surface.animate([
              { height: `${from}px` },
              { height: `${to}px` },
            ], { duration: 200, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' })
            const done = () => { animating.delete(surface) }
            animation.addEventListener('finish', done)
            animation.addEventListener('cancel', done)
          }

          const attach = (surface) => {
            if (watched.has(surface)) return
            const observer = new ResizeObserver(() => { settle(surface) })
            observer.observe(surface)
            watched.set(surface, observer)
          }

          // The menu card persists across pane switches, so one observer per card
          // catches the height change of opening and closing a drill-in pane.
          const prune = () => {
            for (const [surface, observer] of watched) {
              if (surface.isConnected) continue
              observer.disconnect()
              watched.delete(surface)
            }
          }
          const scan = () => {
            prune()
            for (const surface of document.querySelectorAll('[data-model-menu]')) attach(surface)
          }
          scan()
          const mutations = new MutationObserver(() => { scan() })
          mutations.observe(document.body, { childList: true, subtree: true })
          return () => {
            mutations.disconnect()
            for (const observer of watched.values()) observer.disconnect()
            watched.clear()
          }
        }, 'effort-slider: menu transitions')
        ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
          name: 'conversation.input.model.options', id: 'effort-slider', order: -1, locale: NS,
        }, EffortBlock))
      },
    }
  },
})
