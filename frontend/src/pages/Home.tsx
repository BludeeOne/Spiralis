
import { Link } from 'react-router-dom'
import { Cable } from '../components/home/Cable'
import { Drum } from '../components/home/Drum'
import { Haze } from '../components/home/Haze'
import { Opening } from '../components/home/Opening'
import { Score } from '../components/home/Score'
import { StarField } from '../components/home/StarField'
import { Waves } from '../components/home/Waves'
import { Welcome } from '../components/home/Welcome'
import { usePhone } from '../session/usePhone'
import './home.css'

export function Home() {
    if (usePhone()) return <div className="home"><Welcome /></div>

    return (
        <div className="home">
            <Opening />

            <header className="home-section home-hero">
                <StarField />
                <Haze />
                <img className="home-strings" src="/home/strings.png" alt="" />

                <div className="home-inner">
                    <div className="home-hero-copy">
                        <h1>
                            <span>Explore</span>
                            <span className="over-strings">the universe</span>
                            <span>of music</span>
                            <span className="indent">theory</span>
                        </h1>

                        <p>
                            Spiralis is a music tool that helps you explore the world of sound. Play your instrument, create melodies, and analyze the music you make.
                        </p>

                        <Link to="/listen" className="home-button">Start creating</Link>
                    </div>
                </div>
            </header>

            <section className="home-section home-modes">
                <Waves />
                <img className="home-strings" src="/home/strings.png" alt="" />
                <div className="home-grain" />

                <div className="home-inner home-modes-list">
                    <div className="home-mode">
                        <h2>Listen</h2>
                        <p>For those who want to explore music theory through real-time analysis.</p>
                        <Link to="/listen" className="home-button">Open Listen</Link>
                    </div>

                    <div className="home-mode">
                        <h2>MIDI</h2>
                        <p>For those who want to explore music theory through MIDI.</p>
                        <p className="soon">Coming soon</p>
                    </div>

                    <div className="home-mode">
                        <h2>Write</h2>
                        <p>For those who want to explore music theory through written ideas.</p>
                        <p className="soon">Coming soon</p>
                    </div>
                </div>
            </section>

            <section id="how" className="home-section home-how">
                <img className="home-ear" src="/home/ear.png" alt="" loading="lazy" />
                <div className="home-grain" />

                <div className="home-inner">
                    <h2>How it <span>works</span></h2>
                </div>

                <Cable />

                <div className="home-inner">
                    <p className="home-how-intro">Spiralis works in three simple steps:</p>

                    <div className="home-steps">
                        <div className="home-step">
                            <h3>Play</h3>
                            <p>Strum your guitar and Spiralis listens through the browser.</p>
                        </div>

                        <div className="home-step">
                            <h3>Process</h3>
                            <p>The picked up audio is sent to the backend for analysis in its Theory Engine.</p>
                        </div>

                        <div className="home-step">
                            <h3>Suggest</h3>
                            <p>The theory engine names the notes, the chord, finds the key, and shows where you can go next!</p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="home-section home-score">
                <img className="home-ear-edge" src="/home/ear-edge.png" alt="" loading="lazy" />
                <img className="home-sand" src="/home/sand-edge.png" alt="" loading="lazy" />
                <div className="home-grain" />
                <Score />
            </section>

            <section id="about" className="home-section home-about">
                <div className="home-grain" />
                <Drum />

                <div className="home-inner home-about-copy">
                    <h2>Why <span>Spiralis?</span></h2>

                    <div className="home-about-text">
                        <p>
                            The original idea for Spiralis came long before the capstone class and was actually conceived as a frustration I had with the lack of a central hub for music theory and song creation. I have always been a musician and as all musicians do, I have spent countless hours not learning music theory and basically brute forcing my way through the world of music. Not the smartest idea.
                        </p>
                        <p>
                            There are of course a great deal of resources out there on the internet, but none held quite everything I was looking for, or were locked behind some sort of paywall. This is what ultimately inspired me to create Spiralis. I thought to myself, boy wouldn't it be cool if there was like one place that held everything. And here we are.
                        </p>
                        <p>
                            I started my college journey as a Music major, however there is no money in being mediocre at a hobby and I transitioned to computer science. But I never lost my love for music and I have always been fascinated by the intersection of music and technology. This is what ultimately inspired me to create what I have today.
                        </p>
                        <p>
                            I hope you enjoy it and I will keep adding to it as I continue to learn and grow as a developer and musician.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    )
}
