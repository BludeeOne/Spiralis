import { useEffect, useRef } from 'react'
import { createHazeField, FIELD_HEIGHT, FIELD_WIDTH, type Point } from './hazeField'
import { openingSky } from './openingState'
import { playWhileVisible } from './playWhileVisible'
import { createShader } from './shader'

// Slow fog around the spiral, printed as halftone dots. The dots stay in place
// and swell or shrink as the fog drifts past them.
// Distances, and the pointer, are in units of the hero picture, which is 1280 wide.
const FRAGMENT_SHADER = `
uniform float cleared; // 0 while the page opens in thick haze, 1 on the finished page
uniform sampler2D field; // how far the pointer has pushed the haze, from hazeField.ts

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
    if (radius > 1000.0) return;

    // The fog turns with the spiral, folds into itself, and is pushed aside by the pointer.
    vec3 pushed = texture2D(field, dotCenter / vec2(1280.0, 960.0)).xyz;
    vec2 push = pushed.xy * 255.0 - 128.0;
    float angle = -time * 0.035;
    mat2 drift = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
    vec2 p = drift * (fromSpiral - push / SCALE) / 150.0;
    vec2 fold = vec2(clouds(p + vec2(0.0, time * 0.07)), clouds(p + vec2(5.2, -time * 0.06)));
    float fog = smoothstep(0.34, 0.82, clouds(p * 1.15 + 2.6 * fold + vec2(time * 0.045, 0.0)));

    float glow = 0.30 * exp(-pow(radius / 150.0, 1.3));
    // Clears to a thin veil close to the strings, to leave the sky to the stars.
    float reach = mix(0.88 * exp(-pow(radius / 520.0, 2.6)), 0.50 * exp(-pow(radius / 250.0, 2.2)), cleared);
    float amount = clamp(radius / 125.0, 0.12, 1.0) * (glow + fog * reach) * (1.0 - pushed.z);
    // Fades out before the edges of the canvas, which would cut it off in a straight line.
    amount *= smoothstep(0.0, 130.0, dotCenter.y) * (1.0 - smoothstep(700.0, 820.0, dotCenter.y));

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

        const field = createHazeField()
        let pointer: Point | null = null
        let lastPointer: Point | null = null
        let isMoving = false
        let lastSeconds = 0

        const stop = playWhileVisible(canvas, {
            // Smoother while the haze reacts to the pointer, lighter while it only drifts.
            frameGap: () => (isMoving || pointer ? 16 : 32),
            resize: shader.resize,
            draw: (seconds, still) => {
                if (!still) isMoving = field.move(seconds - lastSeconds, lastPointer, pointer)
                lastSeconds = seconds
                lastPointer = pointer

                shader.setField(FIELD_WIDTH, FIELD_HEIGHT, field.pixels)
                shader.setNumber('cleared', openingSky.cleared)
                shader.draw(still ? 40 : 40 + seconds)
            }
        })

        const followPointer = (event: PointerEvent) => {
            const box = canvas.getBoundingClientRect()
            const scale = 1280 / box.width

            pointer = { x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale }
        }
        const releasePointer = () => { pointer = null }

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
