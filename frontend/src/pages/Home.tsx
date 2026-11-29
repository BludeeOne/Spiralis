import { Link } from 'react-router-dom'


export function Home() {
    return (
        <div className="app">
            <h1 className="wordmark">Spiralis</h1>
            <p>Play music, create melodies, and explore the world of sound.</p>
            <div className="home-modes">
                <Link to="/listen" className="panel">
                    <h2>Listen</h2>
                    <p>Play guitar into your mic and see the chord, key, and scales live</p>
                </Link>
                <div className="panel">
                    <h2>MIDI</h2>
                    <p>play a MIDI instrument and analyze the notes in real-time.</p>
                    <p> Coming Soon! </p>
                </div>
                <div className="panel">
                    <h2>Write</h2>
                    <p>Type a progression and see every possibility it comes with</p>
                    <p> Coming Soon!</p>
                </div>
            </div>
            
        </div>
    )
}