
import { Link } from 'react-router-dom'
import { CircleOfFifths } from '../components/home/CircleOfFifths'
import { StarField } from '../components/home/StarField'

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
                    <span className="mode-num">1</span>
                    <h2>Listen</h2>
                    <p>For those who want to explore music theory through real-time analysis.</p>
                </Link>
                <div className="mode">
                    <span className="mode-dot" style={{ background: 'var(--minor)', color: 'var(--minor)' }} />
                    <span className="mode-num">2 · coming soon</span>
                    <h2>MIDI</h2>
                    <p>For those who want to explore music theory through MIDI</p>
                </div>
                <div className="mode">
                    <span className="mode-dot" style={{ background: 'var(--dom-7)', color: 'var(--dom-7)' }} />
                    <span className="mode-num">3 · coming soon</span>
                    <h2>Write</h2>
                    <p>For those who want to explore music theory through written ideas </p>
                </div>
            </section>
            <section id="how">
                <h1>How it works</h1>
                <p>Spiralis works in three simple steps:    </p>
                <div className="modes">
                    <div className="mode">
                        <h2>Play</h2>
                        <p>Strum your guitar and Spiralis listens through the browser</p>
                    </div>

                    <div className="mode">
                        <h2>Think</h2>
                        <p>The picked up audio is sent to the backend for analysis in its Theory Engine </p>
                    </div>

                    <div className="mode">
                        <h2>Suggest</h2>
                        <p>The theory engine names the notes, the chord, finds the key, and shows where you can go next, right on the fretboard.</p>
                    </div>
                    
                </div>
                <img
                        className="how-diagram"
                        src="/how-it-works.svg"
                        alt="How Spiralis works: microphone, strum detector, Essentia, theory engine, the board"
                    />
            </section>
            <section id="about">
                <h1>Why Spiralis?</h1>
                <p>The original idea for Spiralis came long before the capstone class and was actually concieved as a frustration I had with the lack of a central hub for music theory and song creation. I have always been 
                    a musician and as all musicians do, I have spent countless hours not learning music theory and basically brute forcing my way through the world of music. <br />Not the smartest idea.
                </p>
                <p>There are of course a great deal of resources out there on the internet, but none held quite everything I was looking for, or were locked behind some sort of paywall. This is what ultimately inspired me to create Spiralis.
                    I thought to myself, boy wouldnt it be cool if there was like one place that held everything. And here we are. </p>
                <p> I started my college journey as a Music major, however there is no money in being mediorce at a hobby and I transitioned to computer science.
                    But I never lost my love for music and I have always been fascinated by the intersection of music and technology. This is what ultimately inspired me to create what I have today. 
                </p>
                <p>I hope you enjoy it and I will keep adding to it as I continue to learn and grow as a developer and musician.</p>
            </section>
        </div>
    )
}