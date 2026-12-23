import { useEffect, useRef } from 'react'
import { playWhileVisible } from './playWhileVisible'

const VERTEX_SHADER = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`

// Slow fog around the spiral, printed as halftone dots. The dots stay in place
// and swell or shrink as the fog drifts past them.
// Distances are in units of the hero picture, which is 1280 wide.
const FRAGMENT_SHADER = `
precision highp float;

uniform vec2 size;
uniform float time;
uniform vec3 pointer; // x, y, and how strongly the fog parts there

const vec2 CENTER = vec2(1002.0, 440.0); // of the spiral in hero-strings.png
const float SCALE = 0.8;
const float DOT = 4.75;
const vec3 RED = vec3(0.659, 0.063, 0.110);
const vec3 PINK = vec3(0.957, 0.765, 0.776);

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 345.45));
    p += dot(p, p + 34.345);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash(i), hash(i + vec2(1, 0)), f.x),
        mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
        f.y
    );
}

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
    vec2 fromPointer = dotCenter - pointer.xy;
    float parting = pointer.z * exp(-dot(fromPointer, fromPointer) / 11000.0);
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

const createProgram = (gl: WebGLRenderingContext) => {
    const program = gl.createProgram()

    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, FRAGMENT_SHADER]] as const) {
        const shader = gl.createShader(type)
        if (!program || !shader) return null

        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(program, shader)
        gl.deleteShader(shader)
    }

    gl.linkProgram(program)

    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

export function Haze() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const hero = canvas?.parentElement
        const gl = canvas?.getContext('webgl', { antialias: false })
        const program = gl && createProgram(gl)

        // Without WebGL the hero just has no haze.
        if (!canvas || !hero || !gl || !program) return

        // One triangle big enough to cover the canvas.
        const buffer = gl.createBuffer()
        gl.useProgram(program)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)

        const corner = gl.getAttribLocation(program, 'corner')
        gl.enableVertexAttribArray(corner)
        gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

        const sizeUniform = gl.getUniformLocation(program, 'size')
        const timeUniform = gl.getUniformLocation(program, 'time')
        const pointerUniform = gl.getUniformLocation(program, 'pointer')

        const pointer = [900, 400, 0]
        const target = [900, 400, 0]

        const stop = playWhileVisible(canvas, {
            frameGap: 32,
            resize: () => {
                // Capped so big monitors don't work harder than they need to.
                const width = Math.min(2200, canvas.offsetWidth * Math.min(window.devicePixelRatio || 1, 1.5))

                canvas.width = width
                canvas.height = width * canvas.offsetHeight / canvas.offsetWidth
                gl.viewport(0, 0, canvas.width, canvas.height)
                gl.uniform2f(sizeUniform, canvas.width, canvas.height)
            },
            draw: (seconds, still) => {
                pointer.forEach((value, i) => { pointer[i] += (target[i] - value) * 0.07 })

                gl.uniform1f(timeUniform, still ? 40 : 40 + seconds * 0.7)
                gl.uniform3f(pointerUniform, pointer[0], pointer[1], still ? 0 : pointer[2])
                gl.drawArrays(gl.TRIANGLES, 0, 3)
            }
        })

        const followPointer = (event: PointerEvent) => {
            const box = canvas.getBoundingClientRect()
            const scale = 1280 / box.width

            target[0] = (event.clientX - box.left) * scale
            target[1] = (event.clientY - box.top) * scale
            target[2] = 1
        }
        const releasePointer = () => { target[2] = 0 }

        hero.addEventListener('pointermove', followPointer)
        hero.addEventListener('pointerleave', releasePointer)

        return () => {
            stop()
            hero.removeEventListener('pointermove', followPointer)
            hero.removeEventListener('pointerleave', releasePointer)
            gl.deleteBuffer(buffer)
            gl.deleteProgram(program)
        }
    }, [])

    return <canvas ref={canvasRef} className="home-strings home-haze" aria-hidden="true" />
}
