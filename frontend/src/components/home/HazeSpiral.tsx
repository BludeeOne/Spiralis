import { useEffect, useRef } from 'react'
import { playWhileVisible } from './playWhileVisible'
import { createShader } from './shader'

interface Spot {
    center: string // in the window, from 0 to 1
    unit: string // how much the spiral grows with the window
}

const SPOTS = {
    welcome: { center: 'vec2(0.53, 0.31)', unit: 'min(box.x / 390.0, box.y / 780.0)' },
    // beside the form, or above it in a narrow window
    signIn: {
        center: '(wide ? vec2(0.70, 0.45) : vec2(0.53, 0.24))',
        unit: 'wide ? min(box.x / 680.0, box.y / 420.0) : 0.86 * min(box.x / 390.0, box.y / 780.0)'
    }
}

// A haze that curls into the spiral, with one grain over all of it.
// Distances are in units of a 390 pixel wide phone.
const spiralShader = ({ center, unit }: Spot) => `
const float TIGHT = 0.158; // how fast the spiral widens
const float TURN = 6.2832;

vec3 shade(float t) {
    vec3 color = mix(vec3(0.043, 0.035, 0.047), vec3(0.243, 0.020, 0.047), clamp(t / 0.25, 0.0, 1.0));
    color = mix(color, vec3(0.659, 0.063, 0.110), clamp((t - 0.25) / 0.27, 0.0, 1.0));
    color = mix(color, vec3(0.886, 0.384, 0.361), clamp((t - 0.52) / 0.24, 0.0, 1.0));
    return mix(color, vec3(0.949, 0.667, 0.620), clamp((t - 0.76) / 0.24, 0.0, 1.0));
}

// Like noise(), which repeats every few dozen specks: over a wide screen that shows as stripes.
float speckHash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

float specks(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(speckHash(i), speckHash(i + vec2(1, 0)), f.x),
        mix(speckHash(i + vec2(0, 1)), speckHash(i + vec2(1, 1)), f.x),
        f.y
    );
}

void main() {
    vec2 box = size / scale;
    vec2 pixel = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / scale;
    vec2 at = pixel / box;

    // Black at the top left, red on the right, pink at the bottom. The edges sway a little.
    float sway = sin(time * 0.21) * 0.05;
    float red = smoothstep(-0.28, 0.42, at.x - 0.62 + sway + 0.55 * smoothstep(0.30, 0.72, at.y) - 0.10 * sin(at.y * 7.0 + time * 0.16));
    float pink = smoothstep(0.60, 0.84, at.y + 0.05 * cos((at.x - 0.5) * 3.0 + sin(time * 0.17)));
    float haze = 0.52 * max(red, pink) + 0.48 * pink;

    // Bright along the spiral's inner edge, then fading outward until the next turn.
    bool wide = box.x > 900.0; // the same width as in login.css
    vec2 p = (pixel - box * ${center}) / (${unit});
    float radius = length(p) + 0.001;
    // Turns a second. A small spiral needs more of them to look as fast as a big one.
    float spin = wide ? 0.067 : 0.134;
    float turn = fract((log(radius / 4.0) + TIGHT * atan(p.y, p.x)) / (TURN * TIGHT) + time * spin);
    float shown = smoothstep(2.0, 8.0, radius) * (1.0 - smoothstep(108.0, 182.0, radius));
    float light = smoothstep(0.0, 0.035, turn) * exp(-3.4 * turn);
    float dark = smoothstep(0.6, 1.0, turn);
    float amount = haze * (1.0 - 0.55 * dark * shown) + light * shown * (0.98 - 0.55 * haze);

    // Turned, so the grain never lines up with the screen's own pixels.
    vec2 speck = mat2(0.788, -0.616, 0.616, 0.788) * pixel;
    float grain = specks(speck * 1.6) + specks(speck * 1.1 + 40.0) - 1.0;
    amount += grain * 0.17 * (0.5 + 1.2 * sqrt(clamp(amount, 0.0, 1.0)));
    gl_FragColor = vec4(shade(amount), 1.0);
}
`

export function HazeSpiral({ spot = 'welcome' }: { spot?: keyof typeof SPOTS }) {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const shader = canvas && createShader(canvas, spiralShader(SPOTS[spot]))

        // Without WebGL the page keeps its plain gradient.
        if (!canvas || !shader) return

        const stop = playWhileVisible(canvas, {
            frameGap: () => 32,
            resize: shader.resize,
            draw: (seconds) => shader.draw(seconds)
        })

        return () => {
            stop()
            shader.remove()
        }
    }, [spot])

    return <canvas ref={canvasRef} className="welcome-haze" aria-hidden="true" />
}
