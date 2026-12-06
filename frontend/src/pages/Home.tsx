
import { Link } from 'react-router-dom'
import { CircleOfFifths } from '../components/CircleOfFifths'
import { StarField } from '../components/StarField'

export function Home() {
    return (
        <div className="app">
            <section className="hero">
                <StarField />

                <div className="hero-visual">
                    <CircleOfFifths />
                </div>

                <div className="hero-copy">
                    <h1 className="hero-title">Explore the universe of music theory</h1>

                    <div className="hero-row">
                        <p className="hero-tag">
                            Spiralis is a music tool that helps you explore the world of sound. Play your instrument, create melodies, and analyze the music you make.
                        </p>

                        <Link to="/listen" className="cta">Start creating</Link>
                    </div>
                </div>
            </section>

            <section className="modes">
                <Link to="/Listen" className="mode">
                    <span className="mode-dot" style={{ background: 'var(--major)', color: 'var(--major)' }} />
                    <span className="mode-num">01</span>
                    <h2>Listen</h2>
                    <p>For those who want to explore music theory through real-time analysis.</p>
                </Link>
                <div className="mode">
                    <span className="mode-dot" style={{ background: 'var(--minor)', color: 'var(--minor)' }} />
                    <span className="mode-num">02 · coming soon</span>
                    <h2>MIDI</h2>
                    <p>For those who want to explore music theory through MIDI input.</p>
                </div>
                <div className="mode">
                    <span className="mode-dot" style={{ background: 'var(--dom-7)', color: 'var(--dom-7)' }} />
                    <span className="mode-num">03 · coming soon</span>
                    <h2>Write</h2>
                    <p>For those who want to explore music theory through composition.</p>
                </div>
            </section>
        </div>
    )
}
