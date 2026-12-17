// Positions are in card widths and heights, starting with the selected market.
// On wide screens all six seats face forward. On phones three sit on the rear arc.
const wide = [
  { x: -40, y: 0, scale: 1, angle: 0 },
  { x: 55, y: -2, scale: 0.78, angle: -5 },
  { x: 137, y: -5, scale: 0.74, angle: -9 },
  { x: 216, y: -9, scale: 0.72, angle: -14 },
  { x: -216, y: -9, scale: 0.72, angle: 14 },
  { x: -135, y: -5, scale: 0.78, angle: 8 },
]
const narrow = [
  { x: 0, y: 0, scale: 1, angle: 0 },
  { x: 98, y: -7, scale: 0.84, angle: -11 },
  { x: 90, y: -114, scale: 0.8, angle: -9 },
  { x: 0, y: -119, scale: 0.8, angle: 0 },
  { x: -90, y: -114, scale: 0.8, angle: 9 },
  { x: -98, y: -7, scale: 0.84, angle: 11 },
]

export function turntablePose(position: number, mobile: boolean) {
  const seats = mobile ? narrow : wide
  const index = Math.floor(position)
  const slot = ((index % seats.length) + seats.length) % seats.length
  const from = seats[slot]
  const to = seats[(slot + 1) % seats.length]
  const t = position - index
  const arc = Math.sin(Math.PI * t)
  const turn = (1 - Math.cos(Math.PI * t)) / 2
  const mix = (a: number, b: number, p = t) => a + (b - a) * p

  // Between the two outer seats the card travels behind the others, never
  // jumping across the screen. Reversing a swipe retraces the same curve.
  if (!mobile && slot === 3) {
    return {
      x: mix(from.x, to.x, turn) + 15 * Math.sin(2 * Math.PI * t),
      y: from.y - 43 * arc,
      scale: from.scale - 0.24 * arc,
      angle: mix(from.angle, to.angle) - 32 * Math.sin(2 * Math.PI * t),
      rear: arc,
    }
  }

  const side = mobile && (slot === 1 || slot === 4)
  const rear = mobile ? mix(Number(from.y < -100), Number(to.y < -100), turn) : 0
  return {
    x: mix(from.x, to.x) + (side ? Math.sign(from.x) * 14 * arc : 0),
    y: mix(from.y, to.y, side ? turn : t) + (side ? 0 : arc * (rear ? -1.5 : 1.2)),
    scale: mix(from.scale, to.scale, turn) - (side ? 0.09 * arc : 0),
    angle: mix(from.angle, to.angle) - (side ? Math.sign(from.x) * 26 * arc : 0),
    rear,
  }
}
