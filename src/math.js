export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v))
