import React, { useEffect, useState } from 'react'
import { api } from '../api'

export default function Positions() {
    const [positions, setPositions] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const load = async () => {
            try {
                const res = await api.get('/positions')
                setPositions(res.data)
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [])

    if (loading) return <p>Loading...</p>

    return (
        <div className="page positions">
            <h2>Open Positions</h2>
            {positions.length === 0 ? (
                <p>No open positions</p>
            ) : (
                positions.map((p) => (
                    <div key={p.symbol} className="position-card">
                        <h3>{p.symbol}</h3>
                        <div className="position-summary">
                            <p><strong>Total Quantity:</strong> {p.qty}</p>
                            <p><strong>Average Cost:</strong> ${p.avg_cost.toFixed(2)}</p>
                        </div>
                        <h4>Open Lots:</h4>
                        <table className="lots-table">
                            <thead>
                                <tr>
                                    <th>Lot Quantity</th>
                                    <th>Entry Price</th>
                                    <th>Total Value</th>
                                </tr>
                            </thead>
                            <tbody>
                                {p.lots.map((lot, idx) => (
                                    <tr key={idx}>
                                        <td>{lot.qty}</td>
                                        <td>${lot.price.toFixed(2)}</td>
                                        <td>${(lot.qty * lot.price).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))
            )}
        </div>
    )
}
