// Seeded canvas artwork. Render with npm run artwork.
let seed = 123456
const rand = () => {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}
const mix = (a, b, k) => a + (b - a) * k
const smooth = (t) => t * t * (3 - 2 * t)
const table = Array.from({ length: 65536 }, rand)
function noise(x) {
  let n = Math.floor(x)
  return mix(table[n & 65535], table[(n + 1) & 65535], smooth(x - n)) - 0.5
}
function rough(x) {
  let v = 0,
    a = 1
  for (let j = 0; j < 9; j++) {
    v += noise(x) * a
    a *= 0.58
    x = x * 2.08 + 13.34
  }
  return v
}
function interp(p, t) {
  let n = Math.floor(t * (p.length - 1))
  return mix(p[n], p[n + 1] || p[n], smooth(t * (p.length - 1) - n))
}
function panorama(c, W, H) {
  const sat = (v) => Math.min(1, Math.max(0, v)),
    step = (x, a, b) => smooth(sat((x - a) / (b - a)))
  const color = (x, cols) => {
    let i = Math.min(2, Math.floor(sat(x) * 3)),
      t = smooth(sat(x * 3 - i)),
      u = parseInt(cols[i], 16),
      v = parseInt(cols[i + 1], 16)
    return [16, 8, 0].map((b) => Math.floor(mix((u >> b) & 255, (v >> b) & 255, t)))
  }
  function shade(arr) {
    const g = c.createLinearGradient(0.126 * W, 0, 0.874 * W, 0)
    for (let j = 0; j <= 120; j++) {
      g.addColorStop(j / 120, 'rgb(' + color(j / 120, arr).join(',') + ')')
    }
    return g
  }
  function line(x, y, x1, y1, width, col) {
    c.strokeStyle = col
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x1, y1)
    c.stroke()
  }
  const bg = shade(['becfdd', 'd7e2df', 'd7d7bf', 'ffd3a9'])
  c.fillStyle = bg
  c.fillRect(0, 0, W, H)
  let sky = c.createLinearGradient(0, 0, 0, H * 0.67)
  sky.addColorStop(0, '#f7f4eb17')
  sky.addColorStop(0.46, '#fcf8f16a')
  sky.addColorStop(1, '#fff9ebea')
  c.fillStyle = sky
  c.fillRect(0, 0, W, H)
  let sun = c.createRadialGradient(W * 0.918, H * 0.345, 0, W * 0.918, H * 0.345, H * 0.29)
  sun.addColorStop(0, '#fff7dbdb')
  sun.addColorStop(1, '#fff7db00')
  c.fillStyle = sun
  c.fillRect(0, 0, W, H)
  function forest(x, y, h, col) {
    const w = h * (0.133 + rand() * 0.097)
    c.fillStyle = col
    c.beginPath()
    c.moveTo(x, y - h)
    for (let i = 1; i <= 18; i++) {
      let k = i / 18
      c.lineTo(x - k * w * (0.55 + 0.55 * rand()), y - (1 - k) * h)
      c.lineTo(x - k * w * 0.39, y - (1 - k) * h - 0.107 * h)
    }
    for (let i = 18; i > 0; i--) {
      let k = i / 18
      c.lineTo(x + k * w * (0.55 + 0.55 * rand()), y - (1 - k) * h)
      c.lineTo(x + k * w * 0.4, y - (1 - k) * h - 0.094 * h)
    }
    c.fill()
  }
  const coast = 0.665
  function layer(level, scale, offset, palette, trees = 0, rock = 0) {
    let points = []
    let ink = shade(palette)
    c.fillStyle = ink
    c.beginPath()
    c.moveTo(0, H)
    for (let i = 0; i < W; i++) {
      let t = i / W,
        y = interp(level, t) + scale * rough(t * 37 + offset) * (1 - 0.53 * step(t, 0.23, 0.4))
      points.push(y * H)
      c.lineTo(i, y * H)
    }
    c.lineTo(W, H)
    c.closePath()
    c.fill()
    if (rock) {
      c.save()
      c.clip()
      for (let i = 0; i < W * 0.78; i++) {
        const k = (points[Math.min(i + 11, W - 1)] - points[Math.max(i - 20, 0)]) / 30
        const sz = H * (0.034 + 0.23 * rand()) * (1 - step(i / W, 0.16, 0.35) * 0.86)
        const x = i,
          y = points[i],
          v = rough(x * 0.002 + 20) + 0.39
        c.globalAlpha = rand() * 0.053
        c.fillStyle = k < -0.2 ? '#04192e' : i < W * 0.275 ? '#fffdf1' : '#ecf6f8'
        c.beginPath()
        c.moveTo(x, y)
        for (let j = 0; j <= 14; j++)
          c.lineTo(
            x - sz * ((j / 14) * 0.53 + rough(j * 0.17 + i * 0.007 + 153) * 0.4),
            y + (j * sz) / 14,
          )
        c.lineTo(x + 2 + rand() * 4, y)
        c.fill()
      }
      c.restore()
    }
    if (trees) {
      for (let i = 0; i < W; i++) {
        const n = i / W,
          g = step(n, 0.31, 0.59) * (1 - step(n, 0.71, 0.83)) + 0.12
        if (rand() > 0.3 || g < 0.1) continue
        forest(i, points[i] + H * 0.004, trees * H * (0.19 + rand() ** 2 * 0.81) * g, ink)
      }
    }
    return points
  }
  layer(
    [
      0.32, 0.265, 0.15, 0.33, 0.265, 0.35, 0.274, 0.335, 0.357, 0.43, 0.27, 0.5, 0.54, 0.66, 0.69,
      0.75, 0.76,
    ],
    0.068,
    261,
    ['acbfd0', 'becfcd', 'b3bfa1', 'e6b58e'],
    0,
    1,
  )
  layer(
    [
      0.41, 0.3, 0.262, 0.354, 0.39, 0.37, 0.38, 0.43, 0.424, 0.39, 0.44, 0.415, 0.375, 0.525, 0.66,
      0.61, 0.59,
    ],
    0.076,
    463,
    ['849eb6', '95abab', '97ac9a', 'd29976'],
    0.01,
    1,
  )
  layer(
    [
      0.42, 0.411, 0.31, 0.398, 0.458, 0.47, 0.456, 0.41, 0.513, 0.446, 0.56, 0.502, 0.47, 0.578,
      0.61, 0.81, 0.64,
    ],
    0.084,
    55,
    ['526e8d', '688e92', '738e7c', 'bc8069'],
    0.028,
    1,
  )
  function mist(y, x, op) {
    c.save()
    c.beginPath()
    c.rect(x * W, 0, (0.796 - x) * W, H)
    c.clip()
    for (let j = 0; j < 62; j++) {
      let t = rand() * 0.39 + 0.209,
        hh = rand() * 0.043 + 0.013,
        ww = 0.06 + rand() * 0.072
      c.save()
      c.translate(t * W, (y + rough(t * 12 + 32) * 0.064 + rand() * 0.105) * H)
      c.scale(ww * W, hh * H)
      let g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, 'rgba(247,247,230,' + op + ')')
      g.addColorStop(1, '#f7f7e600')
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    c.restore()
  }
  mist(0.391, 0.04, 0.52)
  layer(
    [
      0.427, 0.47, 0.577, 0.489, 0.413, 0.565, 0.545, 0.483, 0.62, 0.6, 0.535, 0.583, 0.55, 0.64,
      0.686, 0.805, 0.73,
    ],
    0.063,
    175,
    ['2e506c', '416674', '4c7062', '955e4e'],
    0.035,
    1,
  )
  mist(0.486, 0.04, 0.51)
  layer(
    [
      0.565, 0.623, 0.661, 0.6, 0.623, 0.543, 0.624, 0.627, 0.67, 0.651, 0.59, 0.65, 0.617, 0.77,
      0.92, 0.95, 0.69,
    ],
    0.06,
    475,
    ['193851', '274d55', '244d43', '78513d'],
    0.055,
  )
  mist(0.535, 0.04, 0.37)
  let lake = c.createLinearGradient(0, coast * H, 0, H)
  lake.addColorStop(0, '#f5e5cd')
  lake.addColorStop(0.23, '#bfced0')
  lake.addColorStop(1, '#3e7183')
  c.fillStyle = lake
  c.fillRect(0, H * coast, W, H)
  for (let i = 0; i < 89000; i++) {
    let x = rand(),
      n = rand(),
      y = coast + n * (1 - coast)
    c.globalAlpha = rand() * 0.51
    c.fillStyle = rand() < 0.6 ? '#fff7ef' : '#2d515c'
    c.fillRect(x * W, y * H, (0.008 + rand() * 0.034) * H * (0.6 + n), 0.36 + rand() * n * 2.65)
  }
  c.globalAlpha = 1
  layer(
    [
      0.56, 0.635, 0.854, 0.83, 0.564, 0.68, 0.795, 0.662, 0.71, 0.723, 0.66, 0.533, 0.68, 0.767,
      0.995, 1.21, 0.779,
    ],
    0.041,
    24,
    ['0c273b', '1f4348', '163d36', '3e4445'],
    0.113,
  )
  layer(
    [
      0.722, 0.895, 1.126, 0.918, 0.755, 0.896, 0.819, 0.865, 0.858, 0.832, 0.813, 0.731, 0.667,
      0.793, 1.18, 1.35, 0.89,
    ],
    0.047,
    57,
    ['091f2f', '173239', '0d2d2a', '2c3d44'],
    0.19,
  )
  const pine = '#092021'
  for (let i = 0; i < 480; i++) {
    let x = 0.455 + rand() * 0.334,
      n = step(x, 0.46, 0.565) * (1 - step(x, 0.726, 0.789))
    const h = (0.18 + 0.24 * rand() + 0.066 * noise(x * 89)) * n
    if (h > 0.08) forest(x * W, H * 1.025, H * h, pine)
  }
  function sail(x, y, s) {
    x *= W
    y *= H
    s *= H
    c.fillStyle = '#172c3a'
    c.beginPath()
    c.moveTo(x - s * 0.57, y)
    c.lineTo(x + s * 0.52, y)
    c.lineTo(x + s * 0.33, y + s * 0.11)
    c.lineTo(x - s * 0.4, y + s * 0.11)
    c.fill()
    c.fillStyle = '#fffcee'
    c.beginPath()
    c.moveTo(x, y - s)
    c.lineTo(x, y - 2)
    c.lineTo(x - s * 0.46, y - 2)
    c.fill()
    c.fillStyle = '#c43d1e'
    c.beginPath()
    c.moveTo(x + 2, y - s * 0.87)
    c.lineTo(x + s * 0.29, y - 2)
    c.lineTo(x + 2, y - 2)
    c.fill()
    for (let i = 0; i < 12; i++)
      line(
        x - rand() * s * 0.45,
        y + s * (0.17 + i * 0.025),
        x + rand() * s * 0.51,
        y + s * (0.17 + i * 0.025),
        rand() * 1.9,
        '#1e293971',
      )
  }
  sail(0.894, 0.804, 0.058)
  for (let q of [0.127, 0.382, 0.601, 0.861]) {
    for (let i = 0; i < 5; i++) {
      let x = (q + rand() * 0.063 - 0.03) * W,
        y = (0.13 + rand() * 0.09) * H,
        s = H * (0.005 + rand() * 0.008)
      c.fillStyle = '#243747'
      c.beginPath()
      c.moveTo(x - s, y)
      c.quadraticCurveTo(x - s * 0.35, y - s * 0.12, x, y + s * 0.4)
      c.quadraticCurveTo(x + s * 0.3, y + s * 0.1, x + s, y + s * 0.14)
      c.quadraticCurveTo(x + s * 0.46, y + s * 0.23, x, y + s * 0.59)
      c.quadraticCurveTo(x - s * 0.3, y + s * 0.16, x - s, y)
      c.fill()
    }
  }
  const image = c.getImageData(0, 0, W, H)
  let rgb = image.data
  for (let i = 0; i < rgb.length; i += 4) {
    const n = (rand() + rand() + rand() - 1.5) * (rgb[i + 1] > 192 ? 13 : 23)
    for (let j = 0; j < 3; j++) rgb[i + j] += n
  }
  c.putImageData(image, 0, 0)
}

// Extend the sky above the four scenes.
function longsky(c, W, H, im) {
  let r = 764,
    s = 28833
  c.drawImage(im, 0, r)
  let rgb = c.getImageData(0, 0, W, r + 1),
    d = rgb.data
  for (let x = 0; x < W; x++) {
    let tint = [0, 0, 0]
    for (let j = -32; j <= 32; j++)
      for (let k = 0; k < 3; k++)
        tint[k] += d[(r * W + Math.min(W - 1, Math.max(0, x + j))) * 4 + k] / 65
    for (let y = 0; y < r; y++) {
      s = (1664525 * s + 1013904223) >>> 0
      let n = (s / 4294967296 - 0.5) * 18,
        q = (y / r) ** 1.25
      for (let k = 0; k < 3; k++)
        d[(y * W + x) * 4 + k] = [246, 244, 237][k] * (1 - q) + q * tint[k] + n * (0.41 + 0.59 * q)
      d[(y * W + x) * 4 + 3] = 255
    }
  }
  c.putImageData(rgb, 0, 0)
}

// Sample the shoreline with horizontal ripples for the last scene.
function reflection(c, W, H, scene) {
  const yBase = W / 4
  c.drawImage(scene, 0, 0, W, yBase)
  let s = 25149433
  function rand() {
    s = (1664525 * s + 1013904223) >>> 0
    return s / 4294967296
  }
  let v = Array.from({ length: 65536 }, rand)

  function noise(x) {
    let i = Math.floor(x)
    return mix(v[i & 65535], v[(i + 1) & 65535], smooth(x - i)) - 0.5
  }
  const src = c.getImageData(0, 0, W, yBase).data,
    im = c.createImageData(W, H),
    d = im.data
  const clamp = (t) => Math.max(0, Math.min(t, 1))
  for (let y = 0; y < H; y++) {
    let t = y / H,
      p = y / yBase,
      phase = noise(y * 0.159 + 671) * 5
    let deep = smooth(clamp(p * 1.47)),
      veil = 0.22 * smooth(clamp(5 * p)) + 0.045
    for (let x = 0; x < W; x++) {
      let k = x / W,
        z = rand() - 0.5
      let a =
        (0.38 + rand() * 0.16) * noise(x * 0.014 + y * 0.87 + phase) +
        0.56 * noise(x * 0.046 + y * 0.22 + phase * 0.32) +
        z * 0.072
      let l = noise(x * 0.021 + noise(y * 0.45 + 100) * 9 + y * 3)
      let xp = Math.round(
        Math.min(W - 1, Math.max(0, x + (a * 88 + l * 32) * smooth(clamp(p / 0.12)))),
      )
      let yp = Math.round(
        (yBase - 1) * (1 - clamp(p * 0.75 + (a * 0.19 + l * 0.066) * smooth(clamp(p / 0.2)))),
      )
      let tint = [8 + 3 * k, 28 + 7 * k, 39 + 8 * k],
        col = [43, 76, 94]
      let shine =
        (13 * a + 19 * l + z * 8 + Math.max(0, a + 0.21) ** 6 * 880) *
        clamp(p * 25) *
        (1 - 0.63 * t)
      for (let j = 0; j < 3; j++) {
        let ref = src[(yp * W + xp) * 4 + j]
        let raw = mix(mix(ref, col[j], veil), tint[j], deep)
        d[(y * W + x) * 4 + j] = raw + shine
      }
      d[(y * W + x) * 4 + 3] = 255
    }
  }
  c.putImageData(im, 0, 0)
}
