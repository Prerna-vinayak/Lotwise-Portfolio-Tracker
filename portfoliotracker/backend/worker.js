const { Kafka } = require('kafkajs');
const db = require('./db');

const kafka = new Kafka({
    clientId: 'portfolio-worker',
    brokers: ['localhost:9092']
});

const consumer = kafka.consumer({ groupId: 'portfolio-group' });

const run = async () => {
    await consumer.connect();
    await consumer.subscribe({ topic: 'trades', fromBeginning: true });

    await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
            const trade = JSON.parse(message.value.toString());
            console.log('Processing trade:', trade);

            // Apply lot logic
            await processTrade(trade);
        },
    });
};

const processTrade = async (trade) => {
    const { symbol, qty, price } = trade;
    const isBuy = qty > 0;
    const absQty = Math.abs(qty);

    // Get current position
    let position = db.prepare('SELECT * FROM positions WHERE symbol = ?').get(symbol);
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
    const posStmt = db.prepare('INSERT OR REPLACE INTO positions (symbol, qty, avg_cost, lots) VALUES (?, ?, ?, ?)');
    posStmt.run(symbol, position.qty, position.avg_cost, JSON.stringify(lots));

    // Update pnl
    let pnlRecord = db.prepare('SELECT * FROM pnl WHERE symbol = ?').get(symbol);
    if (!pnlRecord) {
        pnlRecord = { symbol, realized_pnl: 0, details: '[]' };
    }
    let pnlDetails = JSON.parse(pnlRecord.details);
    pnlDetails.push(...details);
    pnlRecord.realized_pnl += realizedPnl;

    const pnlStmt = db.prepare('INSERT OR REPLACE INTO pnl (symbol, realized_pnl, details) VALUES (?, ?, ?)');
    pnlStmt.run(symbol, pnlRecord.realized_pnl, JSON.stringify(pnlDetails));
};

run().catch(console.error);