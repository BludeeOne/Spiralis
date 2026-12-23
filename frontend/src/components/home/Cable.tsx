// Guitar cable: runs in from the right edge, loops once and ends in a plug on the left.
const PATH = 'M 1330 34 C 1130 -20 1010 40 960 120 C 905 210 770 200 790 118 C 808 48 930 76 900 158 C 860 262 560 120 380 150 C 320 160 300 172 262 172'

export function Cable() {
    return (
        <svg className="home-cable" viewBox="0 0 1280 250" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
            <path className="cable-shadow" d={PATH} transform="translate(5 9)" />
            <path className="cable-wire" d={PATH} />

            <g transform="translate(262 172)" fill="var(--cream)">
                <rect x="-96" y="-19" width="100" height="38" rx="9" fill="var(--black)" />
                <rect x="-104" y="-14" width="12" height="28" />
                <rect x="-168" y="-8" width="66" height="16" />
                <rect x="-150" y="-8" width="6" height="16" fill="var(--black)" />
                <path d="M-166 -8 L-184 -10 L-194 0 L-184 10 L-166 8 Z" />
            </g>
        </svg>
    )
}
