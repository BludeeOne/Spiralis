/**
 * Burst.tsx — the comic burst behind the electric's neck, with speed lines shooting past.
 * Drawn at the size of the approved design, like the headstock.
 */
import { DESIGN_TO_NECK } from './neck'

const INK = 'var(--ink)'
const CREAM = '#fff3dc'

// two drawings of the same burst, outer edge and inner edge; swapping them makes it look hand drawn
const FRAMES = [
  {
    outer: 'M740 17L710 62L722 110L665 133L632 213L576 165L554 219L502 177L464 209L417 184L358 249L316 188L274 221L241 189L192 247L141 190L98 217L56 190L0 237L-28 190L-69 218L-120 190L-162 239L-191 190L-250 240L-291 189L-335 235L-366 187L-416 228L-446 182L-499 239L-530 173L-582 218L-619 154L-688 172L-693 108L-743 55L-712 23L-765 -15L-710 -60L-746 -133L-667 -132L-644 -215L-592 -162L-556 -204L-490 -178L-454 -216L-414 -184L-377 -231L-335 -188L-277 -254L-226 -190L-187 -258L-162 -190L-113 -259L-56 -190L0 -258L28 -190L75 -227L102 -190L152 -220L193 -190L251 -228L270 -189L315 -220L375 -186L410 -222L445 -182L514 -219L533 -173L578 -192L617 -154L684 -157L688 -114L744 -70L712 -8Z',
    inner: 'M717 15L691 60L695 106L641 123L604 188L554 149L531 193L483 159L445 185L401 165L344 218L304 168L262 195L233 170L183 216L135 170L91 192L55 170L0 208L-28 170L-67 192L-117 170L-156 210L-184 170L-240 210L-280 169L-322 206L-352 167L-400 200L-429 163L-479 209L-509 156L-558 192L-596 140L-657 156L-671 102L-719 53L-694 22L-737 -15L-692 -57L-712 -127L-643 -122L-614 -190L-569 -146L-533 -181L-471 -160L-435 -191L-399 -165L-362 -203L-322 -168L-266 -222L-218 -170L-180 -225L-156 -170L-107 -225L-55 -170L0 -225L28 -170L73 -200L99 -170L146 -194L184 -170L240 -201L259 -169L302 -194L361 -167L394 -195L428 -164L493 -193L513 -156L554 -171L593 -140L655 -143L666 -106L719 -68L694 -7Z',
  },
  {
    outer: 'M740 15L705 68L716 110L671 127L633 215L570 164L557 218L505 172L460 204L417 190L360 253L314 192L268 218L243 192L190 242L138 186L95 222L52 195L5 231L-30 190L-76 216L-114 184L-161 234L-190 195L-254 233L-297 189L-342 229L-366 192L-417 226L-444 176L-498 234L-528 180L-589 218L-618 149L-691 179L-686 103L-740 62L-716 24L-771 -17L-708 -58L-742 -139L-669 -127L-643 -215L-593 -155L-555 -211L-486 -181L-455 -220L-415 -187L-383 -229L-340 -184L-284 -250L-221 -190L-184 -262L-159 -191L-117 -252L-58 -192L5 -259L31 -195L80 -230L95 -183L147 -213L200 -188L244 -234L266 -191L317 -213L373 -191L411 -227L439 -182L517 -225L532 -170L581 -193L622 -159L686 -153L693 -114L739 -76L712 -12Z',
    inner: 'M719 9L695 56L688 101L641 123L602 184L554 156L532 199L476 166L451 186L402 166L350 212L306 169L260 198L236 164L185 216L135 172L85 194L53 175L-4 212L-24 172L-62 186L-115 172L-153 208L-190 165L-238 206L-286 167L-322 207L-359 171L-402 204L-436 170L-477 216L-502 161L-563 190L-600 144L-662 152L-676 96L-713 60L-696 26L-737 -15L-694 -55L-715 -130L-643 -126L-615 -184L-576 -152L-529 -187L-475 -155L-434 -195L-405 -168L-365 -199L-315 -164L-260 -216L-213 -164L-174 -231L-158 -173L-105 -226L-57 -165L-1 -229L24 -170L74 -199L98 -174L144 -196L180 -169L236 -198L261 -174L304 -196L360 -165L397 -190L431 -168L493 -195L506 -155L554 -165L591 -136L655 -149L669 -110L719 -74L687 -1Z',
  },
]

// shape, cream or ink, seconds to cross, head start
const SPEED_LINES: [string, boolean, number, number][] = [
  ['M0 237 L563 235 L0 246Z', true, 2.05, -0.16],
  ['M0 209 L397 207 L0 214Z', false, 2.05, -2.19],
  ['M0 617 L317 615 L0 626Z', false, 1.85, -1.85],
  ['M0 208 L335 206 L0 213Z', true, 3.37, -2.62],
  ['M0 217 L325 215 L0 227Z', false, 1.95, -2.90],
  ['M0 593 L320 591 L0 598Z', false, 1.72, -0.90],
  ['M0 591 L284 589 L0 597Z', true, 2.15, -2.09],
  ['M0 211 L281 209 L0 221Z', false, 1.64, -2.25],
  ['M0 593 L392 591 L0 600Z', false, 1.62, -0.14],
  ['M0 211 L303 209 L0 216Z', true, 3.08, -1.39],
  ['M0 724 L539 722 L0 729Z', false, 2.95, -2.39],
]

/** stretch makes it taller, for a taller neck; its dots stay round */
export function Burst({ stretch = 1 }: { stretch?: number }) {
  return (
    <g transform={DESIGN_TO_NECK} aria-hidden="true">
      <pattern id="burst-dots" width={12} height={12} patternUnits="userSpaceOnUse" patternTransform={`scale(1 ${1 / stretch}) rotate(45)`}>
        <circle cx={6} cy={6} r={2.9} fill="#ee7d22" />
      </pattern>
      {SPEED_LINES.map(([d, cream, seconds, delay]) => (
        <path
          key={d + delay}
          className="loop speed-line"
          d={d}
          fill={cream ? CREAM : INK}
          style={{ animationDuration: `${seconds}s`, animationDelay: `${delay}s` }}
        />
      ))}
      <g transform="translate(735 421)" strokeLinejoin="round">
        {FRAMES.map(({ outer, inner }) => (
          <g key={outer} className="loop burst-frame">
            <path d={outer} transform="translate(12 17)" fill={INK} />
            <path d={outer} fill={CREAM} stroke={INK} strokeWidth={6} />
            <path d={inner} fill="#f9b934" stroke={INK} strokeWidth={3.5} />
            <path d={inner} fill="url(#burst-dots)" />
          </g>
        ))}
      </g>
    </g>
  )
}
