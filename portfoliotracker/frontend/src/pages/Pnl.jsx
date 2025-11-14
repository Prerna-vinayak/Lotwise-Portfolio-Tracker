import React, { useEffect, useState } from 'react'
import { api } from '../api'

export default function PnL() {
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const load = async () => {
            try {
                const res = await api.get('/pnl')
                setRows(res.data)
            } catch (err) {
                console.error(err)
            } finally { setLoading(false) }
        }
        load()
    }, [])

    if (loading) return <p>Loading...</p>

    return (
        <div className="page pnl">
            <h2>Realized P&L</h2>
            {rows.length === 0 ? (
                <p>No realized P&L yet</p>
            ) : (
                rows.map((r) => (
                    <div key={r.symbol} className="pnl-card">
                        <h3>{r.symbol}</h3>
                        <div className="pnl-summary">
                            <p><strong>Total Realized P&L:</strong> <span className={r.realized_pnl >= 0 ? 'profit' : 'loss'}>${r.realized_pnl.toFixed(2)}</span></p>
                        </div>
                        <h4>Trade Details:</h4>
                        <table className="details-table">
                            <thead>
                                <tr>
                                    <th>Closed Qty</th>
                                    <th>Entry Price</th>
                                    <th>Exit Price</th>
                                    <th>P&L per Lot</th>
                                </tr>
                            </thead>
                            <tbody>
                                {r.details.map((detail, idx) => (
                                    <tr key={idx}>
                                        <td>{detail.closed_qty}</td>
                                        <td>${detail.entry_price.toFixed(2)}</td>
                                        <td>${detail.exit_price.toFixed(2)}</td>
                                        <td className={detail.pnl >= 0 ? 'profit' : 'loss'}>${detail.pnl.toFixed(2)}</td>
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
