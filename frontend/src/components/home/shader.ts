const VERTEX_SHADER = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`

const SHARED = `
precision highp float;

uniform vec2 size; // of the canvas, in its own pixels
uniform float scale; // canvas pixels per CSS pixel
uniform float time;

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
`

const createProgram = (gl: WebGLRenderingContext, fragmentShader: string) => {
    const program = gl.createProgram()

    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, SHARED + fragmentShader]] as const) {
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

// Fills a canvas with a fragment shader, which can use everything in SHARED
// and declares what else it needs: `uniform vec3 points[n]`, with x, y and strength for each
// spot that reacts, `uniform float`s, each sent with setNumber,
// or `uniform sampler2D field`, a small picture sent with setField.
// Returns null where WebGL is not available.
export const createShader = (canvas: HTMLCanvasElement, fragmentShader: string) => {
    const gl = canvas.getContext('webgl', { antialias: false })
    const program = gl && createProgram(gl, fragmentShader)

    if (!gl || !program) return null

    // One triangle big enough to cover the canvas.
    const buffer = gl.createBuffer()
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)

    const corner = gl.getAttribLocation(program, 'corner')
    gl.enableVertexAttribArray(corner)
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

    const sizeUniform = gl.getUniformLocation(program, 'size')
    const scaleUniform = gl.getUniformLocation(program, 'scale')
    const timeUniform = gl.getUniformLocation(program, 'time')
    const pointsUniform = gl.getUniformLocation(program, 'points')
    let field: WebGLTexture | null = null

    return {
        resize: () => {
            // Capped so big monitors don't work harder than they need to.
            const width = Math.min(2200, canvas.offsetWidth * Math.min(window.devicePixelRatio || 1, 1.5))

            canvas.width = width
            canvas.height = width * canvas.offsetHeight / canvas.offsetWidth
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.uniform2f(sizeUniform, canvas.width, canvas.height)
            gl.uniform1f(scaleUniform, canvas.width / canvas.offsetWidth)
        },
        setNumber: (name: string, value: number) => gl.uniform1f(gl.getUniformLocation(program, name), value),
        setField: (width: number, height: number, pixels: Uint8Array) => {
            if (!field) {
                field = gl.createTexture()
                gl.bindTexture(gl.TEXTURE_2D, field)
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
            }
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        },
        draw: (time: number, points: number[][] = []) => {
            gl.uniform1f(timeUniform, time)
            if (points.length) gl.uniform3fv(pointsUniform, points.flat())
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        },
        remove: () => {
            gl.deleteBuffer(buffer)
            gl.deleteTexture(field)
            gl.deleteProgram(program)
        }
    }
}
