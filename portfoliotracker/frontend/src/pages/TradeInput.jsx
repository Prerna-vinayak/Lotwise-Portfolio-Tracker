import React, { useState } from 'react'
import { api } from '../api'

export default function TradeInput() {
    const [form, setForm] = useState({ symbol: '', qty: '', price: '', type: 'buy' })
    const [msg, setMsg] = useState('')

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

    const submit = async (e) => {
        e.preventDefault()
        try {
            const qty = form.type === 'sell' ? -Number(form.qty) : Number(form.qty)
            const payload = {
                symbol: form.symbol.toUpperCase(),
                qty: qty,
                price: Number(form.price),
                timestamp: new Date().toISOString()
            }
            await api.post('/trades', payload)
            setMsg('Trade submitted')
            setForm({ symbol: '', qty: '', price: '', type: 'buy' })
        } catch (err) {
            console.error(err)
            setMsg('Error submitting trade')
        }
    }

    return (
        <div className="page trade-input">
            <h2>Submit Trade</h2>
            <form onSubmit={submit}>
                <label>Symbol
                    <input name="symbol" value={form.symbol} onChange={handleChange} required />
                </label>
                <label>Type
                    <select name="type" value={form.type} onChange={handleChange}>
                        <option value="buy">Buy</option>
                        <option value="sell">Sell</option>
                    </select>
                </label>
                <label>Quantity
                    <input name="qty" value={form.qty} onChange={handleChange} required type="number" min="1" />
                </label>
                <label>Price
                    <input name="price" value={form.price} onChange={handleChange} required type="number" step="0.01" />
                </label>
                <button type="submit">Add Trade</button>
            </form>
            {msg && <p className="msg">{msg}</p>}
        </div>
    )
}
