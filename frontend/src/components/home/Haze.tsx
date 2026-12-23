import { useEffect, useRef } from 'react'
import { easeStep, playWhileVisible } from './playWhileVisible'
import { createShader } from './shader'

// Slow fog around the spiral, printed as halftone dots. The dots stay in place
// and swell or shrink as the fog drifts past them.
// Distances, and the pointer, are in units of the hero picture, which is 1280 wide.
const FRAGMENT_SHADER = `
uniform vec3 points[2]; // the pointer, and the end of the wake it leaves

const vec2 CENTER = vec2(1002.0, 440.0); // of the spiral in strings.png
const float SCALE = 0.8;
const float DOT = 4.75;
const vec3 RED = vec3(0.659, 0.063, 0.110);
const vec3 PINK = vec3(0.957, 0.765, 0.776);

// Several layers of noise, each finer and fainter than the last.
float clouds(vec2 p) {
    float sum = 0.0, strength = 0.55;
    for (int i = 0; i < 4; i++) {
        sum += strength * noise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
        strength *= 0.47;
    }
    return sum;
}

void main() {
    // Find this pixel's dot on a grid turned by 38 degrees.
    vec2 position = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.x * 1280.0;
    mat2 turn = mat2(0.788, -0.616, 0.616, 0.788);
    vec2 grid = turn * position / DOT;
    vec2 inDot = fract(grid) - 0.5;
    vec2 dotCenter = (floor(grid) + 0.5) * DOT * turn;

    vec2 fromSpiral = (dotCenter - CENTER) / SCALE;
    float radius = length(fromSpiral);

    gl_FragColor = vec4(0.0);
    if (radius > 620.0) return;

    // The fog turns with the spiral, folds into itself, and is pushed aside by the pointer.
    // The gap is widest at the pointer and closes toward the end of its wake.
    vec2 wake = points[1].xy - points[0].xy;
    float along = clamp(dot(dotCenter - points[0].xy, wake) / max(dot(wake, wake), 1.0), 0.0, 1.0);
    vec2 fromPointer = dotCenter - points[0].xy - wake * along;
    float parting = mix(points[0].z, points[1].z, along) * exp(-dot(fromPointer, fromPointer) / 11000.0);
    float angle = -time * 0.035;
    mat2 drift = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
    vec2 p = drift * (fromSpiral - fromPointer * parting * 0.7) / 125.0;
    vec2 fold = vec2(clouds(p + vec2(0.0, time * 0.07)), clouds(p + vec2(5.2, -time * 0.06)));
    float fog = smoothstep(0.34, 0.82, clouds(p * 1.15 + 2.6 * fold + vec2(time * 0.045, 0.0)));

    float glow = 0.30 * exp(-pow(radius / 150.0, 1.3));
    float reach = 1.02 * exp(-pow(radius / 330.0, 2.6));
    float amount = clamp(radius / 125.0, 0.12, 1.0) * (glow + fog * reach) * (1.0 - 0.75 * parting);

    // More fog fills more of the dot, first red and then pink.
    float edge = 0.5 - 0.25 * (cos(inDot.x * 6.2832) + cos(inDot.y * 6.2832));
    float red = smoothstep(-0.05, 0.05, amount - edge * 0.95 - 0.07);
    float pink = smoothstep(-0.05, 0.05, amount - edge * 0.95 - 0.40);
    gl_FragColor = vec4(mix(RED, PINK, pink) * red, red);
}
`

export function Haze() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const hero = canvas?.parentElement
        const shader = canvas && createShader(canvas, FRAGMENT_SHADER)

        // Without WebGL the hero just has no haze.
        if (!canvas || !hero || !shader) return

        const pointer = [0, 0, 0]
        const wakeEnd = [0, 0, 0]
        let isOver = false
        let lastSeconds = 0

        const stop = playWhileVisible(canvas, {
            // Smoother while the haze reacts to the pointer, lighter while it only drifts.
            frameGap: () => (pointer[2] > 0.02 || isOver ? 16 : 32),
            resize: shader.resize,
            draw: (seconds, still) => {
                const elapsed = seconds - lastSeconds
                lastSeconds = seconds

                pointer[2] = still ? 0 : pointer[2] + (Number(isOver) - pointer[2]) * easeStep(elapsed, isOver ? 0.12 : 0.5)
                wakeEnd[0] += (pointer[0] - wakeEnd[0]) * easeStep(elapsed, 0.15)
                wakeEnd[1] += (pointer[1] - wakeEnd[1]) * easeStep(elapsed, 0.15)
                wakeEnd[2] = pointer[2] * 0.2

                shader.draw(still ? 40 : 40 + seconds * 0.7, [pointer, wakeEnd])
            }
        })

        // The gap sits exactly where the pointer is. Only the wake behind it takes time to close.
        const followPointer = (event: PointerEvent) => {
            const box = canvas.getBoundingClientRect()
            const scale = 1280 / box.width

            pointer[0] = (event.clientX - box.left) * scale
            pointer[1] = (event.clientY - box.top) * scale

            // Coming back after the haze has closed: start fresh, without a wake across the page.
            if (pointer[2] < 0.05) {
                wakeEnd[0] = pointer[0]
                wakeEnd[1] = pointer[1]
            }
            isOver = true
        }
        const releasePointer = () => { isOver = false }

        hero.addEventListener('pointermove', followPointer)
        hero.addEventListener('pointerleave', releasePointer)

        return () => {
            stop()
            hero.removeEventListener('pointermove', followPointer)
            hero.removeEventListener('pointerleave', releasePointer)
            shader.remove()
        }
    }, [])

    return <canvas ref={canvasRef} className="home-strings home-haze" aria-hidden="true" />
}
