import { clamp } from './math.js'
export function bindNavigation({
  scroller,
  stage,
  buttons,
  enter,
  reduce,
  step,
  current,
  requestFocus,
}) {
  const last = buttons.length - 1,
    finish = buttons.length + 1
  let from
  function toStop(i) {
    scroller.scrollTo({ top: step() * (i + 1), behavior: reduce.matches ? 'instant' : 'smooth' })
  }
  buttons.forEach((b, i) => {
    b.onclick = () => toStop(i)
    b.onkeydown = (e) => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      const j = i + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1)
      if (j >= 0 && j <= last) buttons[j].focus({ preventScroll: true })
      toStop(j)
    }
  })
  stage.addEventListener(
    'touchstart',
    (e) => {
      from = e.touches[0]
    },
    { passive: true },
  )
  stage.addEventListener(
    'touchend',
    (e) => {
      if (!from || !stage.classList.contains('ready')) return
      const dx = e.changedTouches[0].clientX - from.clientX,
        dy = e.changedTouches[0].clientY - from.clientY
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.4 * Math.abs(dy))
        toStop(clamp(current() + (dx < 0 ? 1 : -1), -1, buttons.length))
      from = null
    },
    { passive: true },
  )
  enter.onclick = (e) => {
    e.preventDefault()
    requestFocus(e.detail === 0)
    toStop(0)
  }
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
    const key = e.key
    if (!['Home', 'End', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', ' '].includes(key)) return
    if (key === ' ' && e.target.closest('button,a')) return
    const dest =
      key === 'Home'
        ? 0
        : key === 'End'
          ? finish
          : Math.round(scroller.scrollTop / step()) +
            (['PageUp', 'ArrowUp'].includes(key) || (key === ' ' && e.shiftKey) ? -1 : 1)
    e.preventDefault()
    toStop(clamp(dest, 0, finish) - 1)
  })
  // Finish a section transition if native scroll snapping stopped between panels.
  let settleTimer,
    touching = false
  function reconcileSnap() {
    clearTimeout(settleTimer)
    settleTimer = setTimeout(() => {
      if (touching || !step() || document.hidden) return
      const fraction = clamp(scroller.scrollTop / step(), 0, finish)
      const nearest = Math.round(fraction)
      if (Math.abs(fraction - nearest) * step() > 2) toStop(nearest - 1)
    }, 160)
  }
  scroller.addEventListener('scroll', reconcileSnap, { passive: true })
  scroller.addEventListener(
    'touchstart',
    () => {
      touching = true
    },
    { passive: true },
  )
  for (const type of ['touchcancel', 'touchend'])
    scroller.addEventListener(
      type,
      () => {
        touching = false
        reconcileSnap()
      },
      { passive: true },
    )
}
