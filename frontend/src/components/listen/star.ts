/** star.ts — a four-pointed star of radius 1, for the constellations and the tuner */
export const star = (waist: number, turn = 0) => 'M' + Array.from({ length: 8 }, (_, i) => {
  const a = i * Math.PI / 4 + turn, r = i % 2 ? waist : 1
  return `${(r * Math.sin(a)).toFixed(3)} ${(-r * Math.cos(a)).toFixed(3)}`
}).join('L') + 'Z'
