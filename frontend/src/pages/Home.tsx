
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

            <div className="home-modes">
                <Link to="/listen" className="panel">
                    <h2>Listen</h2>
                    <p>Play guitar into your mic and see the chord, key, and scales live</p>
                </Link>

                <div className="panel">
                    <h2>MIDI</h2>
                    <p>Play a MIDI instrument and analyze the notes in real-time.</p>
                    <p>Coming Soon!</p>
                </div>

                <div className="panel">
                    <h2>Write</h2>
                    <p>Type a progression and see every possibility it comes with</p>
                    <p>Coming Soon!</p>
                </div>
            </div>
        </div>
    )
}
