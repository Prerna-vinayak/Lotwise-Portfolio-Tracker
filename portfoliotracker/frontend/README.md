# PortfolioTracker Frontend (Vite + React)

This is a minimal Vite + React scaffold for the portfolio tracker frontend.

Pages included:
- Trade input form (POST /trades)
- Positions view (GET /positions)
- Realized P&L view (GET /pnl)

Quick start (from project root or `frontend` folder):

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

Notes:
- The backend default is expected on http://localhost:5000. Adjust `src/api.js` or `vite.config.js` proxy accordingly.
- If your backend does not allow CORS, either enable CORS in the backend or use the Vite proxy (already present in `vite.config.js`) and call `/api/...` endpoints from the frontend.
