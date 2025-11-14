import React from 'react'
import { Routes, Route, NavLink } from 'react-router-dom'
import TradeInput from './pages/TradeInput'
import Positions from './pages/Positions'
import Pnl from './pages/Pnl'

export default function App() {
    return (
        <div className="app">
            <nav>
                <h1>📊 Lotwise Portfolio Tracker</h1>
                <ul>
                    <li><NavLink to="/" end>💼 Trade</NavLink></li>
                    <li><NavLink to="/positions">📈 Positions</NavLink></li>
                    <li><NavLink to="/pnl">💰 P&L</NavLink></li>
                </ul>
            </nav>

            <main>
                <Routes>
                    <Route path="/" element={<TradeInput />} />
                    <Route path="/positions" element={<Positions />} />
                    <Route path="/pnl" element={<Pnl />} />
                </Routes>
            </main>
        </div>
    )
}
