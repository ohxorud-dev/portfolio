import { bindNavigation } from './navigation.js'
import { clamp, mix, smooth } from './math.js'
import { prepareRidge, inkBoundary } from './ridge.js'
const $ = (s) => document.querySelector(s)
const scroller = $('.journey')
const stage = $('.stage'),
  art = $('.art'),
  view = $('.view'),
  photo = $('.view .photo')
const title = $('.title'),
  white = $('.skyline-title'),
  work = $('.work'),
  header = $('header'),
  enter = $('.enter')
const mirror = photo.cloneNode(),
  ink = $('.ink-window')
mirror.className = 'mirror'
view.appendChild(mirror)
const buttons = [...document.querySelectorAll('.go')],
  panels = buttons.map((button) => document.getElementById(button.getAttribute('aria-controls')))
const reduce = matchMedia('(prefers-reduced-motion:reduce)')
let geom,
  active = -1,
  ready = false,
  frame = 0,
  prev = -1,
  driveFocus = false
const centers = buttons.map((button) => Number(button.dataset.center))
const last = buttons.length - 1,
  finish = buttons.length + 1
// Every section has a snap position. Contact follows the last section.
scroller.style.setProperty('--count', finish)
const snaps = $('.snap-points')
for (let i = 0; i < finish; i++) {
  const stop = document.createElement('div')
  stop.className = 'stop'
  stop.id = 'stop' + i
  stop.style.setProperty('--index', i + 1)
  snaps.append(stop)
}
function layout() {
  const previous = geom?.step
  const held = clamp(Math.round(prev), 0, finish)
  const aligned = previous && prev >= 0 && Math.abs(prev - held) < 0.012
  const root = stage.getBoundingClientRect(),
    r = art.getBoundingClientRect()
  const w = root.width,
    h = root.height
  title.style.transform = 'none'
  const s = title.getBoundingClientRect(),
    font = getComputedStyle(title)
  const coverW = Math.min(w * (w / h < 0.95 ? 0.865 : 0.638), h * 1.38)
  geom = {
    w,
    h,
    tall: root.height,
    x: r.left - root.left,
    x0: w * 0.062,
    y0: h * (w / h < 0.95 ? 0.893 : 0.825),
    z0: coverW / s.width,
    x1: s.left - root.left,
    y1: s.top - root.top + s.height / 2,
    tabY: work.offsetTop,
    step: $('.runway').getBoundingClientRect().height,
  }
  for (const k of [
    'fontFamily',
    'fontSize',
    'fontWeight',
    'lineHeight',
    'letterSpacing',
    'fontStyle',
    'fontOpticalSizing',
  ])
    white.style[k] = font[k]
  white.style.left = geom.x1 + 'px'
  white.style.top = s.top - root.top + 'px'
  photo.style.width = mirror.style.width = w + 'px'
  if (aligned && previous !== geom.step)
    scroller.scrollTo({ top: held * geom.step, behavior: 'instant' })
  prev = -1
  render()
}
function setChapter(n) {
  if (n === active) return
  active = n
  buttons.forEach((b, i) => {
    const selected = i === n
    b.setAttribute('aria-pressed', String(selected))
    panels[i].inert = !selected
    panels[i].classList.toggle('live', selected)
    panels[i].setAttribute('aria-hidden', String(!selected))
  })
}
const contact = $('.contact'),
  lake = $('.lake')
let atEnd = false
function render() {
  frame = 0
  if (!geom) return
  const { w, h, tall, x, x0, y0, z0, x1, y1, step, tabY } = geom
  const y = Math.max(0, scroller.scrollTop),
    limit = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
  const pos = y < 1 ? 0 : y >= limit - 1 ? finish : clamp(y / step, 0, finish)
  if (prev === pos) return
  prev = pos
  const p = reduce.matches ? Math.round(pos) : pos
  const v = Math.min(1, p),
    t = smooth(v),
    travel = clamp(p - 1, 0, last)
  const outro = clamp(p - buttons.length),
    zoom = smooth(outro),
    lift = smooth(outro / 0.76)
  const mobile = x < 2
  const showSections = v > 0.994
  if (ready !== showSections) {
    ready = showSections
    stage.classList.toggle('ready', ready)
    if (ready && driveFocus) {
      buttons[0].focus({ preventScroll: true })
      driveFocus = false
    }
  }
  const lock = !ready || outro > 0.14
  if (work.inert !== lock) header.inert = work.inert = lock
  const showContact = outro > 0.94
  if (atEnd !== showContact) {
    atEnd = showContact
    contact.inert = !atEnd
  }
  const chapter = Math.round(travel)
  setChapter(chapter)
  const base = Math.min(last - 1, Math.floor(travel)),
    focal = mix(centers[base], centers[base + 1], smooth(travel - base))
  // The original painting is four times as wide as the landscape below the extended sky.
  const startH = Math.max(h, w / 4),
    endH = Math.max(tall * (mobile ? 0.784 : 0.746), w / 3.9)
  const camera = smooth((v - 0.04) / 0.92)
  const middleH =
    mix(startH, endH, t) - Math.sin(t * Math.PI) * Math.min(h * 0.18, Math.max(0, endH - 0.64 * h))
  // Keep the same coastline in view while pulling back to the full painting.
  const drawH = Math.exp(mix(Math.log(middleH), Math.log(w / 4), zoom))
  const finalGround = Math.min(0.69 * tall, 0.54 * tall + 0.046 * w)
  const bottom = mix(mix(h, tall, t), finalGround, zoom)
  const target = mobile ? 0.5 : 0.754
  const line = mix(0.894, focal, camera)
  const world = mix(line, 0.5, zoom),
    anchor = mix(mix(0.845, target, camera), 0.5, zoom)
  const tx = Math.max(w - 4 * drawH, anchor * w - world * 4 * drawH)
  const ty = bottom - (drawH * 2114) / 1350
  const shift = 'translate3d(' + tx + 'px,' + ty + 'px,0)',
    mag = (4 * drawH) / w
  photo.style.transform = shift + ' scale(' + mag + ')'
  mirror.classList.toggle('show', tx > 0.01)
  mirror.style.transform = shift + ' scale(' + -mag + ',' + mag + ')'
  lake.classList.toggle('visible', outro > 0)
  lake.style.transform =
    'translate3d(' +
    tx +
    'px,' +
    (bottom - 0.75) +
    'px,0) scale(' +
    mag +
    ',' +
    Math.max(mag, (tall - bottom + 3) / (0.75 * w)) +
    ')'
  // The light and dark text move together while the terrain masks the light layer.
  const move = 1 - (1 - t) ** 1.43,
    scale = mix(z0, 1, move),
    exit = lift * (tall + 34)
  const xx = mix(x0, x1, move),
    yy = mix(y0, y1, move) - exit
  title.style.transform = white.style.transform =
    'translate3d(' + (xx - x1) + 'px,' + (yy - y1) + 'px,0) scale(' + scale + ')'
  header.style.transform = 'translate3d(0,' + -exit + 'px,0)'
  const phase = smooth((t - 0.19) / 0.69)
  view.style.setProperty('--shade', String(1 - phase))
  view.style.setProperty('--mist', String(phase * (1 - smooth(outro / 0.94))))
  view.style.setProperty('--far', String(zoom))
  view.style.setProperty(
    '--hold',
    String(mobile ? 0.68 * smooth(outro / 0.225) * (1 - smooth((outro - 0.4) / 0.28)) : 0),
  )
  ink.style.clipPath = inkBoundary(t, w, tall, tx, ty, drawH, phase, mobile)
  const entrance = (1 - move) * Math.max(tall - tabY + 26, y0 - y1)
  const floatUp =
    ((travel * 3) / last) * (mobile ? Math.min(8, h * 0.009) : Math.min(21, h * 0.018))
  work.style.transform = 'translate3d(0,' + (entrance - floatUp - exit) + 'px,0)'
  work.style.opacity = smooth((v - (mobile ? 0.27 : 0.41)) / (mobile ? 0.35 : 0.26))
  header.style.opacity = smooth((v - 0.65) / 0.32)
  panels.forEach((panel, i) => {
    const dist = travel - i
    panel.style.opacity = smooth((v - 0.52) / 0.37) * (1 - smooth((Math.abs(dist) - 0.06) / 0.44))
    panel.style.transform = 'translate3d(0,' + (clamp(-dist * 44, -28, 28) + 22 * (1 - t)) + 'px,0)'
  })
  const end = smooth((outro - 0.49) / 0.48)
  contact.style.visibility = end > 0 ? 'visible' : 'hidden'
  contact.style.opacity = end
  contact.style.transform = 'translate3d(0,calc(-50% + ' + (1 - end) * tall * 0.14 + 'px),0)'
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(render)
}
scroller.addEventListener('scroll', schedule, { passive: true })
addEventListener('resize', layout)
window.visualViewport?.addEventListener('resize', layout)
addEventListener('pageshow', layout)
reduce.addEventListener('change', layout)
const observer = new ResizeObserver(layout)
observer.observe(stage)
observer.observe(art)
setChapter(0)
layout()
document.fonts.ready.then(layout)
prepareRidge(photo).then(() => {
  prev = -1
  render()
})
function followHash() {
  const i =
    location.hash === '#end'
      ? buttons.length
      : buttons.findIndex((button) => button.dataset.section === location.hash.slice(1))
  if (i >= 0) scroller.scrollTo({ top: geom.step * (i + 1), behavior: 'instant' })
}
addEventListener('hashchange', followHash)
followHash()

bindNavigation({
  scroller,
  stage,
  buttons,
  enter,
  reduce,
  step: () => geom.step,
  current: () => (atEnd ? buttons.length : active),
  requestFocus: (v) => {
    driveFocus = v
  },
})
