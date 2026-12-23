import { useEffect, useRef } from 'react'
import { easeStep, playWhileVisible } from './playWhileVisible'
import { createShader } from './shader'

// Rings from two notes a fifth apart: their wavelengths sit 3:2, and so do their speeds.
// The point each one spreads from slowly circles.
const FRAGMENT_SHADER = `
uniform vec3 points[3]; // the middle of each word, and how loudly it rings

const float TURN = 6.2832;
const vec3 INK = vec3(0.616, 0.561, 0.902);

float ring(float radius, float wavelength, float speed) {
    return sin((radius / wavelength - time * speed) * TURN);
}

void main() {
    // Lay a 1920 by 1500 drawing over the section, like object-fit: cover.
    vec2 box = size / scale;
    vec2 pixel = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / scale;
    vec2 p = (pixel - box * 0.5) / max(box.x / 1920.0, box.y / 1500.0) + vec2(960.0, 750.0);

    float wobble = (noise(p / 170.0) - 0.5) * 24.0;
    float grain = (noise(pixel * 0.95) - 0.5) * 0.52 + (noise(pixel / 4.0) - 0.5) * 0.44;

    float angle = time * 0.13;
    float low = length(p - vec2(120.0, 1420.0) - 58.0 * vec2(cos(angle), -sin(angle))) + wobble;
    float high = length(p - vec2(1560.0, 360.0) - 58.0 * vec2(cos(angle), sin(angle))) + wobble;
    float wave = ring(high, 66.0, 0.15) * clamp(1.25 - high / 1900.0, 0.25, 1.0)
        + ring(low, 99.0, 0.10) * clamp(1.25 - low / 1900.0, 0.25, 1.0);

    // Each word can send out its own, tighter rings.
    for (int i = 0; i < 3; i++) {
        float fromWord = length(pixel - points[i].xy) + wobble * 0.3;
        wave = mix(wave, 1.9 * ring(fromWord, 42.0, 0.55), points[i].z * exp(-fromWord * fromWord / 60000.0));
    }

    float ink = smoothstep(0.54, 0.70, wave + grain);
    gl_FragColor = vec4(INK * ink, ink);
}
`

export function Waves() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const section = canvas?.parentElement
        const shader = canvas && createShader(canvas, FRAGMENT_SHADER)

        // Without WebGL the section stays plain lilac.
        if (!canvas || !section || !shader) return

        // Every word keeps its own strength, so one can fade out while the next one starts.
        const words = Array.from(section.querySelectorAll('.home-mode'), (mode) => ({
            mode, title: mode.querySelector('h2') ?? mode, ringing: false, point: [0, 0, 0]
        }))
        let lastSeconds = 0

        const stop = playWhileVisible(canvas, {
            frameGap: () => 32,
            resize: () => {
                const box = canvas.getBoundingClientRect()

                shader.resize()
                words.forEach(({ title, point }) => {
                    const rect = title.getBoundingClientRect()

                    point[0] = rect.left + rect.width / 2 - box.left
                    point[1] = rect.top + rect.height / 2 - box.top
                })
            },
            draw: (seconds, still) => {
                const elapsed = seconds - lastSeconds
                lastSeconds = seconds

                words.forEach(({ ringing, point }) => {
                    point[2] = still ? 0 : point[2] + (Number(ringing) - point[2]) * easeStep(elapsed, ringing ? 0.45 : 0.7)
                })
                shader.draw(seconds, words.map(({ point }) => point))
            }
        })

        const listeners = new AbortController()
        const { signal } = listeners

        words.forEach((word) => {
            const start = () => { word.ringing = true }
            const end = () => { word.ringing = false }

            word.mode.addEventListener('pointerenter', start, { signal })
            word.mode.addEventListener('pointerleave', end, { signal })
            word.mode.addEventListener('focusin', start, { signal })
            word.mode.addEventListener('focusout', end, { signal })
        })

        return () => {
            stop()
            listeners.abort()
            shader.remove()
        }
    }, [])

    return <canvas ref={canvasRef} className="home-texture" aria-hidden="true" />
}
