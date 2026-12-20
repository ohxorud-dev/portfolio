import { clamp, smooth } from './math.js'
// Build a small, smoothed lightness map from this panorama once.
let luma
const mapW = 960,
  mapH = 376
export async function prepareRidge(photo) {
  await photo.decode()
  const canvas = document.createElement('canvas')
  canvas.width = mapW
  canvas.height = mapH
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#dce4df'
  ctx.fillRect(0, 0, mapW, mapH)
  ctx.filter = 'blur(2px)'
  ctx.drawImage(photo, 0, 0, mapW, mapH)
  const rgb = ctx.getImageData(0, 0, mapW, mapH).data
  luma = new Float32Array(mapW * mapH)
  for (let i = 0; i < luma.length; i++)
    luma[i] = (0.22 * rgb[4 * i] + 0.7 * rgb[4 * i + 1] + 0.08 * rgb[4 * i + 2]) / 255
}
export function inkBoundary(t, w, h, tx, ty, d, phase, mobile) {
  if (t === 0) return 'inset(0)'
  if (t >= 0.87) return 'inset(100% 0 0)'
  if (!luma) return 'inset(55% 0 0)'
  const pts = [],
    N = Math.ceil(w / 8)
  for (let i = 0; i <= N; i++) {
    const f = i / N,
      px = clamp(Math.floor((Math.abs(w * f - tx) * mapW) / (4 * d)), 0, mapW - 1)
    const veil = mobile
      ? 0
      : phase * (0.92 - 0.11 * clamp(f / 0.42) - 0.81 * smooth((f - 0.405) / 0.35))
    let cut = h,
      prevLight = 1
    for (let j = 0; j < 104; j++) {
      const y = 0.29 + j * 0.0068,
        py = clamp(Math.round(((y * h - ty) * mapH) / ((d * 2114) / 1350)), 0, mapH - 1)
      let v = luma[py * mapW + px]
      const shade = mobile ? 0.81 * phase * smooth((y - 0.39) / 0.32) : 0
      const cover = (1 - phase) * 0.82 * clamp((y - 0.55) / 0.45)
      v = (v + (1 - v) * veil) * (1 - shade) * (1 - cover)
      if (v < 0.516) {
        cut = (y - 0.0068 * clamp((0.516 - v) / (prevLight - v))) * h
        break
      }
      prevLight = v
    }
    pts.push(cut)
  }
  const path = pts.map(
    (v, i) =>
      Math.round((i * w) / N) +
      'px ' +
      Math.round(0.25 * ((pts[i - 1] ?? v) + 2 * v + (pts[i + 1] ?? v))) +
      'px',
  )
  return 'polygon(' + path.join(',') + ',100% 100%,0 100%)'
}
