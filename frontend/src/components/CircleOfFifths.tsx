/* Circle of Fifths component */
/* the circle of fifths visual component that should connect nodes to other nodes
* also will be used for homescreen for a cool transition effect */

//imports



//consts
const CX = 200
const CY = 200
const MAJORS = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"]
const MINORS = ["Am", "Em", "Bm", "F#m", "C#m", "G#m", "D#m", "Bbm", "Fm", "Cm", "Gm", "Dm"]
const DIMS = ["B°", "F#°", "C#°", "G#°", "D#°", "A#°", "E#°", "C°", "G°", "D°", "A°", "E°"]
const ringPos = (i: number, r: number) => {
    const angle = (i / 12) * 2 * Math.PI - Math.PI / 2
    const x = CX + r * Math.cos(angle)
    const y = CY + r * Math.sin(angle)
    return { x, y }
}
const RINGS = [
    {names: MAJORS, r: 150, color: 'var(--major)', size: 16},
    {names: MINORS, r: 108, color: 'var(--minor)', size: 14},
    {names: DIMS, r: 70, color: 'var(--diminished)', size: 12}
]


//func
export function CircleOfFifths() {
    return (
        <svg viewBox="0 0 400 400" className="circle-of-fifths">

            {RINGS.map((ring) => (
                <circle
                    key={ring.r}
                    cx={CX}
                    cy={CY}
                    r={ring.r}
                    fill="none"
                    stroke={ring.color}
                    strokeOpacity={0.25}
                />
            ))}

            {RINGS.map((ring) => (
                <g key={ring.r}>
                    {ring.names.map((name, i) => {
                        const { x, y } = ringPos(i, ring.r)

                        return (
                            <g key={name}>
                                <circle
                                    cx={x}
                                    cy={y}
                                    r={ring.size}
                                    fill="var(--night)"
                                    stroke={ring.color}
                                    strokeWidth={1.5}
                                />

                                <text
                                    x={x}
                                    y={y}
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fill="var(--text)"
                                    fontSize={ring.size * 0.75}
                                >
                                    {name}
                                </text>
                            </g>
                        )
                    })}
                </g>
            ))}

        </svg>
    )
}
