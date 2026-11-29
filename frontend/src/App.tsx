/* App.tsx - page displayer */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Listen from './pages/Listen'

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<p>Home goes here</p>} />
                <Route path="/listen" element={<Listen />} />
            </Routes>
        </BrowserRouter>
    )
}