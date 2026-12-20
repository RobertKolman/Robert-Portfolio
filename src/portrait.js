/*
 * The canvas has room for a spray of characters on either side of the
 * square portrait. Sample the source once per resize, then keep the cells
 * fixed as the boundary moves between the two print styles.
 */
const clamp = n => Math.min(1, Math.max(0, n))
const minimum = 10, maximum = 94, sweepMs = 5000
export const initialSweep = { from: 60, to: minimum, duration: sweepMs, elapsed: 0 }

export function nextSweepTarget(from) {
  return from >= maximum ? minimum : maximum
}

export function sweepLevel({from, to, elapsed, duration}) {
  const progress = clamp(elapsed / duration)
  const eased = .5 - .5 * Math.cos(Math.PI * progress)
  return from + (to - from) * eased
}

export function mountPortrait(block) {
  const photo = block.querySelector('img')
  const canvas = block.querySelector('canvas')
  const mixer = block.querySelector('.portrait-mixer')
  const range = mixer.querySelector('input')
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Clip the interactive drawing in the coordinate space of Robert's
  // original 765 × 765 photograph. The JPEG itself stays unchanged.
  const outline = new Path2D(`
    M0 627 Q23 618 46 613 C101 587 152 583 208 567 L235 558
    L241 519 Q230 503 226 468 C211 474 211 451 203 424
    C200 411 195 392 197 378 L200 349 Q202 332 220 339
    C222 322 216 280 218 255 L222 222 L225 207 L228 193 L233 179
    L231 179 L241 162 L236 165 L246 155 L239 158 L252 146 L245 148
    L262 130 L255 134 L271 123 L261 125 L277 119 L266 117 L282 117
    L276 108 L287 113 L279 101 L292 106 L281 94 L297 100 L284 87
    L309 100 L305 94 L314 97 L309 87 L317 90 L312 81 L326 88
    L318 76 L331 83 L324 73 L338 79 L331 70 L349 79 L345 73
    L359 75 L351 67 L371 73 L359 63 L378 71 L374 66 L392 72
    L389 58 L400 73 L394 60 L409 73 L407 66 L423 77 L415 60
    L432 80 L432 72 L441 82 L442 76 L455 86 L450 78 L466 89
    L456 75 L479 96 L495 121 L501 126 L499 96 L505 131
    L509 123 L510 148 L517 140 L516 150 L523 146 L521 155 L529 152
    L525 161 L533 160 L528 169 L536 172 L533 174 L540 193
    Q556 232 551 295 L549 344 C561 330 577 346 568 367
    C563 410 558 431 554 454 Q546 483 529 470
    C527 504 520 534 497 553 L492 587 Q504 593 528 614
    Q573 643 607 661 C638 684 656 703 685 718 L765 765 H0 Z`)
  function drawPhoto(context, side, offset) {
    context.save()
    context.translate(offset, 0)
    context.scale(side / 765, side / 765)
    context.clip(outline)
    context.drawImage(photo, 0, 0, 765, 765)
    context.restore()
  }

  const source = document.createElement('canvas')
  source.width = source.height = 765
  const sourceCtx = source.getContext('2d')
  if (!sourceCtx) return
  let ink, highlight
  const glyphs = ['.', ':', '-', '+', '=', '/', '*', 'x', '#', '%', '@', '▓']
  const code = '{}<>/+-=01:;*[]'
  const toggle = mixer.querySelector('.motion-toggle')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const initial = initialSweep.from
  let cells, traces, cellWidth, cellHeight, origin, size
  let value = initial / 100
  let playing = !reduced.matches
  let inView = true, frame, lastTime
  let motion = { ...initialSweep }

  function prepare() {
    const width = block.getBoundingClientRect().width
    if (!width || !photo.naturalWidth) return
    const ratio = Math.min(2.5, window.devicePixelRatio || 1)
    size = Math.round(width * ratio)
    canvas.height = size
    canvas.width = Math.round(size * 1.24)
    origin = (canvas.width - size) / 2

    const cols = Math.max(88, Math.round(width / 5.85))
    const rows = Math.round(cols * .7)
    cellWidth = size / cols
    cellHeight = size / rows
    const style = getComputedStyle(block)
    ink = style.getPropertyValue('--text').trim()
    highlight = style.getPropertyValue('--portrait-ink').trim()
    const light = document.documentElement.dataset.theme === 'light'
    sourceCtx.clearRect(0, 0, 765, 765)
    drawPhoto(sourceCtx, 765, 0)
    const sample = document.createElement('canvas')
    sample.width = cols
    sample.height = rows
    const buffer = sample.getContext('2d')
    if (!buffer) return
    buffer.imageSmoothingQuality = 'high'
    buffer.drawImage(source, 0, 0, cols, rows)
    let pixels
    try { pixels = buffer.getImageData(0, 0, cols, rows).data } catch { return }
    let seed = 7949
    const rnd = () => (seed = Math.imul(48271,seed) >>> 0) / 4294967296
    cells = []
    traces = []
    for (let j = 0; j < rows; j++) {
      const y = j / rows
      let last = 0
      const drift = (rnd() - .5) * .066
      const contour = .681 - y * .045 - Math.max(0, y - .68) * .65 +
        .050 * Math.exp(-(((y - .475) / .060) ** 2)) +
        .021 * Math.sin(17 * y + 1) + .012 * Math.cos(38 * y) + drift
      for (let i = 0; i < cols; i++) {
        const index = (j * cols + i) * 4
        const alpha = pixels[index + 3] / 255
        if (alpha < .04) continue
        // Text follows highlights on a dark page and shadows on a light one.
        const luminance = pixels[index] / 255
        const tone = (light ? 1 - luminance : luminance) * alpha
        last = i
        const x = i / cols
        // Keep the eyes and smile photographic early in the sweep.
        const edge = x - contour + (rnd() - .5) * .135
        const exposed = Math.max((x - .77) / .175, (.195 - x) / .15)
        const feather = (rnd() - .5) * .125 + drift + .028 * Math.sin(y * 67)
        const threshold = .34 - edge * .72
        const density = Math.floor(clamp(tone * 1.12 + (rnd() - .5) * .21) * (glyphs.length - 1))
        const symbol = rnd() < .72 ? glyphs[density] : code[Math.floor(rnd() * code.length)]
        cells.push({
          i, j, threshold, tone, symbol, exposed, feather, r: rnd(), colored: rnd() < .50 + x * .28,
          accent: rnd() < .078 && tone > .2
        })
      }
      if (!last || y < .09) continue
      // Extend the baseline of a few rows, like a line of type spilling
      // outside the silhouette. A small negative space remains at the edges.
      const start = Math.min(.83, (last + 1) / cols)
      const length = (.045 + .37 * rnd()) * clamp((y - .07) * 3.8) * (1 - y * .27)
      for (let k = 0; k < Math.round(length * cols); k++) {
        const x = start + k / cols
        if (x > 1.035 || rnd() > (.7 - .56 * k / (length * cols)) * clamp((1.05 - x) * 7)) continue
        traces.push({
          i: Math.round(x * cols), j, threshold: .35 - (start - contour) * .8 + (rnd() - .5) * .09,
          symbol: code[Math.floor(rnd() * code.length)], colored: rnd() > .31,
          opacity: .24 + rnd() * .73, square: rnd() < .1, large: rnd() < .07
        })
      }
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold ' + (cellHeight * 1.05) + 'px monospace'
    paint()
    block.classList.add('ready')
    synchronize()
  }

  function paint() {
    if (!cells) return
    const w = cellWidth, h = cellHeight
    const t = value
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(source, origin, 0, size, size)
    const accent = clamp(t / .23) * clamp((1 - t) / .23)
    const blend = clamp(t / .15)
    for (const cell of cells) {
      const { i, j, threshold, exposed, tone, colored, r } = cell
      const x = origin + w * i, y = h * j
      const fade = clamp(exposed + cell.feather * 2 * accent)
      const effect = Math.max(clamp((t - threshold) / .055 + .55), clamp((exposed + cell.feather * 4) * 2) * accent)
      const wipe = Math.max(clamp(exposed) * blend, effect)
      if (!wipe) continue
      // Erase to transparency so the page grid shows through the glyphs.
      const left = Math.round(x), top = Math.round(y)
      const width = Math.round(x + w) - left, height = Math.round(y + h) - top
      if (wipe === 1) ctx.clearRect(left, top, width, height)
      else {
        ctx.globalCompositeOperation = 'destination-out'
        ctx.fillStyle = '#000'
        ctx.globalAlpha = wipe
        ctx.fillRect(left, top, width, height)
        ctx.globalCompositeOperation = 'source-over'
      }
      if (effect < .02 || r < fade * .96) continue
      ctx.fillStyle = colored && r < accent ? highlight : ink
      ctx.globalAlpha = effect * clamp(.29 + tone * 1.5)
      if (cell.accent && accent > .25) ctx.fillRect(x, y, w * .88, w * .88)
      else ctx.fillText(cell.symbol, x + w / 2, y + h * .55)
    }
    for (const trace of traces) {
      const strength = clamp((t - trace.threshold) * 9 + .55) * accent
      if (strength < .01) continue
      const x = origin + trace.i * w, y = trace.j * h
      ctx.fillStyle = trace.colored ? highlight : ink
      ctx.globalAlpha = strength * trace.opacity
      if (trace.square) {
        const side = trace.large ? w * 1.65 : w * .84
        ctx.fillRect(x, y, side, side)
      } else ctx.fillText(trace.symbol, x + w / 2, y + h * .55)
    }
    // Smoothly feather the cropped shoulders at the outside of the print.
    ctx.globalAlpha = 1
    const edge = ctx.createLinearGradient(origin, 0, origin+size, 0)
    const feather = .155 - .09 * blend
    edge.addColorStop(.023, '#fff')
    edge.addColorStop(.023 + feather, 'rgba(255,255,255,0)')
    edge.addColorStop(.948 - feather, 'rgba(255,255,255,0)')
    edge.addColorStop(.962, '#fff')
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = edge
    ctx.fillRect(0, .745 * size, canvas.width, size * .26)
    ctx.globalCompositeOperation = 'source-over'
  }

  function change(percent) {
    const level = Math.round(percent * 10) / 10
    if (level / 100 === value) return
    value = level / 100
    range.value = level
    range.style.setProperty('--fill', level + '%')
    range.setAttribute('aria-valuetext', Math.round(level) + '% ASCII')
    paint()
  }

  // Only count time spent on screen. Pause and resume preserve the current
  // direction and speed, even when the viewport changes during a sweep.
  function synchronize() {
    cancelAnimationFrame(frame)
    lastTime = undefined
    toggle.dataset.playing = String(playing)
    if (cells && inView && !document.hidden && motion && (playing || motion.manual)) {
      frame = requestAnimationFrame(tick)
    }
  }

  function tick(now) {
    if (lastTime !== undefined) motion.elapsed += now - lastTime
    lastTime = now
    change(sweepLevel(motion))
    if (motion.elapsed >= motion.duration) {
      if (motion.manual) {
        motion = null
        return
      }
      const to = nextSweepTarget(motion.to)
      motion = { from: motion.to, to, duration: sweepMs, elapsed: motion.elapsed - motion.duration }
    }
    frame = requestAnimationFrame(tick)
  }

  function takeControl() {
    playing = false
    motion = null
    synchronize()
  }
  const events = new AbortController()
  const listen = (element, type, listener) => element.addEventListener(type, listener, {signal: events.signal})
  listen(toggle, 'click', () => {
    playing = !playing
    if (playing && (!motion || motion.manual)) {
      const from = range.valueAsNumber
      const to = nextSweepTarget(from)
      const duration = sweepMs * Math.abs(to - from) / (maximum - minimum)
      motion = { from, to, duration, elapsed: 0 }
    }
    synchronize()
  })
  listen(range, 'pointerdown', takeControl)
  listen(range, 'input', () => {
    takeControl()
    change(range.valueAsNumber)
  })
  for (const button of mixer.querySelectorAll('[data-portrait]')) {
    listen(button, 'click', () => {
      takeControl()
      const to = Number(button.dataset.portrait)
      if (reduced.matches) return change(to)
      motion = { from: range.valueAsNumber, to, duration: 570, elapsed: 0, manual: true }
      synchronize()
    })
  }
  listen(reduced, 'change', () => {
    if (reduced.matches) takeControl()
  })
  listen(document, 'visibilitychange', synchronize)
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    synchronize()
  })
  visibility.observe(block)
  range.value = initial
  range.style.setProperty('--fill', initial + '%')
  range.setAttribute('aria-valuetext', initial + '% ASCII')
  if (!photo.complete) listen(photo, 'load', prepare)
  const resize = new ResizeObserver(prepare)
  resize.observe(block)
  const theme = new MutationObserver(prepare)
  theme.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme', 'style']})

  return () => {
    events.abort()
    visibility.disconnect()
    resize.disconnect()
    theme.disconnect()
    cancelAnimationFrame(frame)
  }
}
