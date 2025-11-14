const express = require('express');
const db = require('./db');
const { Kafka } = require('kafkajs');
require('dotenv').config();

const app = express();

app.use(express.json());

const kafka = new Kafka({
    clientId: 'portfolio-tracker',
    brokers: ['localhost:9092']  // Adjust if Kafka is not on localhost
});

const producer = kafka.producer();

const processTrade = async (trade) => {
    const { symbol, qty, price } = trade;
    const isBuy = qty > 0;
    const absQty = Math.abs(qty);

    const client = await db.connect();
    try {
        // Get current position
        const posResult = await client.query('SELECT * FROM positions WHERE symbol = $1', [symbol]);
        let position = posResult.rows[0];
        if (!position) {
            position = { symbol, qty: 0, avg_cost: 0, lots: '[]' };
        }
        let lots = JSON.parse(position.lots);

        let realizedPnl = 0;
        let details = [];

        if (isBuy) {
            // Add to lots
            lots.push({ qty: absQty, price });
            position.qty += absQty;
            // Recalculate avg_cost
            const totalCost = lots.reduce((sum, lot) => sum + lot.qty * lot.price, 0);
            position.avg_cost = totalCost / position.qty;
        } else {
            // Sell: close lots FIFO
            let remainingQty = absQty;
            while (remainingQty > 0 && lots.length > 0) {
                const lot = lots[0];
                if (lot.qty <= remainingQty) {
                    // Close full lot
                    realizedPnl += (price - lot.price) * lot.qty;
                    details.push({ closed_qty: lot.qty, entry_price: lot.price, exit_price: price, pnl: (price - lot.price) * lot.qty });
                    remainingQty -= lot.qty;
                    lots.shift();
                } else {
                    // Partial close
                    const closeQty = remainingQty;
                    realizedPnl += (price - lot.price) * closeQty;
                    details.push({ closed_qty: closeQty, entry_price: lot.price, exit_price: price, pnl: (price - lot.price) * closeQty });
                    lot.qty -= closeQty;
                    remainingQty = 0;
                }
            }
            position.qty -= absQty;
            if (position.qty > 0) {
                const totalCost = lots.reduce((sum, lot) => sum + lot.qty * lot.price, 0);
                position.avg_cost = totalCost / position.qty;
            } else {
                position.avg_cost = 0;
            }
        }

        // Update positions
        await client.query(`
            INSERT INTO positions (symbol, qty, avg_cost, lots) VALUES ($1, $2, $3, $4)
            ON CONFLICT (symbol) DO UPDATE SET
                qty = EXCLUDED.qty,
                avg_cost = EXCLUDED.avg_cost,
                lots = EXCLUDED.lots
        `, [symbol, position.qty, position.avg_cost, JSON.stringify(lots)]);

        // Update pnl
        const pnlResult = await client.query('SELECT * FROM pnl WHERE symbol = $1', [symbol]);
        let pnlRecord = pnlResult.rows[0];
        if (!pnlRecord) {
            pnlRecord = { symbol, realized_pnl: 0, details: '[]' };
        }
        let pnlDetails = JSON.parse(pnlRecord.details);
        pnlDetails.push(...details);
        pnlRecord.realized_pnl += realizedPnl;

        await client.query(`
            INSERT INTO pnl (symbol, realized_pnl, details) VALUES ($1, $2, $3)
            ON CONFLICT (symbol) DO UPDATE SET
                realized_pnl = EXCLUDED.realized_pnl,
                details = EXCLUDED.details
        `, [symbol, pnlRecord.realized_pnl, JSON.stringify(pnlDetails)]);
    } finally {
        client.release();
    }
};

// Basic test route
app.get('/', (req, res) => {
    res.send('🚀 Portfolio Tracker Backend Working!');
});

// POST /trades → add trade (symbol, qty, price, timestamp)
app.post('/trades', async (req, res) => {
    const { symbol, qty, price, timestamp } = req.body;
    if (!symbol || qty == null || !price) {
        return res.status(400).send('Missing required fields');
    }
    const client = await db.connect();
    try {
        const stmt = await client.query('INSERT INTO trades (symbol, qty, price, timestamp) VALUES ($1, $2, $3, $4)', [symbol.toUpperCase(), qty, price, timestamp || new Date().toISOString()]);

        // Process the trade to update positions and pnl
        await processTrade({ symbol: symbol.toUpperCase(), qty, price });

        // Publish to Kafka (commented out since Kafka not running)
        // await producer.connect();
        // await producer.send({
        //   topic: 'trades',
        //   messages: [{ value: JSON.stringify({ symbol: symbol.toUpperCase(), qty, price, timestamp: timestamp || new Date().toISOString() }) }]
        // });

        res.status(201).send('Trade added');
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server error');
    } finally {
        client.release();
    }
});// GET /positions → list open lots + average cost
app.get('/positions', async (req, res) => {
    const client = await db.connect();
    try {
        const result = await client.query('SELECT * FROM positions');
        const rows = result.rows.map(row => ({ ...row, lots: JSON.parse(row.lots) }));
        res.json(rows);
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server error');
    } finally {
        client.release();
    }
});

// GET /pnl → realized P&L summary
app.get('/pnl', async (req, res) => {
    const client = await db.connect();
    try {
        const result = await client.query('SELECT * FROM pnl');
        const rows = result.rows.map(row => ({ ...row, details: JSON.parse(row.details) }));
        res.json(rows);
    } catch (error) {
        console.error(error.message);
        res.status(500).send('Server error');
    } finally {
        client.release();
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));