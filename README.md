# VoteChain AI — Blockchain + AI Voter Allocation System

A full-stack, **blockchain-secured**, **AI-powered** voter allocation system that assigns voters to the nearest accessible polling booth, verifies allocations on an immutable chain, and provides real-time crowd monitoring.

## 🏗️ Architecture

```
voter-allocation-system/
├─ backend/                    # Node.js/Express + MongoDB
│   ├─ app.js                 # Server entry point
│   ├─ models/                # Voter, Booth, Allocation schemas
│   ├─ controllers/           # Business logic
│   ├─ routes/                # API endpoints
│   ├─ middleware/             # Auth (JWT) & error handling
│   ├─ utils/
│   │   ├─ blockchain.js      # SHA-256 proof-of-work chain
│   │   ├─ aiAllocator.js     # AI allocation engine
│   │   ├─ geoMapping.js      # Haversine GIS calculations
│   │   ├─ batchProcessor.js  # Crash-safe batch operations
│   │   └─ logger.js          # Timestamped operation logging
│   ├─ seedData.js            # Sample data seeder
│   └─ data/                  # Blockchain JSON store
│
├─ frontend/                   # React + Vite
│   └─ src/
│       ├─ pages/             # Home, VoterPortal, AdminDashboard, BoothMap, VerifyQR
│       ├─ components/        # Navbar, VoterSlip
│       └─ services/          # Axios API client
│
├─ ai_model/                   # Python ML turnout predictor
│   └─ turnout_predictor.py
│
└─ docs/                       # Documentation
```

## 🚀 Quick Start

### Prerequisites
- **Node.js** ≥ 18
- **MongoDB** (local or Atlas)
- **Python 3.8+** (for AI model, optional)

### 1. Backend Setup
```bash
cd backend
npm install
```

Edit `.env` if needed:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/voter-allocation
JWT_SECRET=your_secret_key
```

Seed sample data:
```bash
npm run seed
```

Start server:
```bash
npm start
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

### 3. AI Model (Optional)
```bash
cd ai_model
pip install scikit-learn joblib
python turnout_predictor.py
```

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/voters/register` | Register voter (auto-allocate + QR) |
| `GET` | `/api/voters/:epicNumber` | Look up voter allocation |
| `POST` | `/api/voters/verify-qr` | Verify QR against blockchain |
| `POST` | `/api/voters/batch-register` | Batch register (max 10) |
| `GET` | `/api/booths` | List all booths |
| `GET` | `/api/booths/stats` | Booth stats + crowd data |
| `POST` | `/api/admin/login` | Admin login (admin / admin123) |
| `GET` | `/api/admin/dashboard` | Dashboard aggregation |
| `POST` | `/api/admin/allocate` | Trigger AI allocation |
| `GET` | `/api/admin/blockchain-status` | Chain validity |
| `GET` | `/api/admin/export` | Export allocations |

## 🔐 Key Features

- **Blockchain**: SHA-256 proof-of-work chain, batch-safe JSON persistence
- **AI Allocation**: Weighted scoring (distance + load + accessibility)
- **GIS**: Haversine distance, nearest booth finder
- **QR Codes**: Blockchain-verified voter slips
- **Batch Safety**: Max 5-10 items per batch, per-item error catching
- **Backups**: Automatic collection backup before mutations
- **Logging**: Timestamped console + file logs for every operation

## 🛡️ Safety Guarantees

1. **Never overwrites** existing voter records
2. **Backup before merge** — auto-dumps to `backups/` before batch operations
3. **Batch processing** — processes 5 items at a time, catches errors per-item
4. **Preview summaries** — every batch operation returns a detailed summary
5. **Blockchain immutability** — allocation records cannot be tampered

---

**Admin credentials**: `admin` / `admin123`
