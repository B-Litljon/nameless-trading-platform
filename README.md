# Nexus - Stock Analysis Platform

A professional-grade stock analysis platform with real-time charting, technical analysis, and fundamental data.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│                 │     │                 │     │                 │
│    Frontend     │────▶│   API Gateway   │────▶│ Analysis Engine │
│  React + Vite   │     │ Node + Express  │     │ Python + FastAPI│
│                 │     │                 │     │                 │
└─────────────────┘     └────────┬────────┘     └─────────────────┘
                                 │
                                 ▼
                        ┌─────────────────┐
                        │                 │
                        │    MongoDB      │
                        │                 │
                        └─────────────────┘
```

## Tech Stack

- **Frontend:** React 18 + Vite + TypeScript + TailwindCSS + shadcn/ui
- **API Gateway:** Node.js + Express + TypeScript + Mongoose
- **Analysis Engine:** Python 3.11+ + FastAPI + Pandas + TA-Lib
- **Database:** MongoDB
- **Data Sources:** YFinance (dev) / Alpaca / Polygon.io (prod)

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.11+
- MongoDB 6+
- Docker & Docker Compose (optional)

### Development Setup

1. **Clone and install dependencies:**

```bash
# Frontend
cd frontend && npm install

# API Gateway
cd api-gateway && npm install

# Analysis Engine
cd analysis-engine
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
```

2. **Configure environment:**

```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Start services:**

```bash
# Terminal 1 - MongoDB (if not using Docker)
mongod

# Terminal 2 - Analysis Engine
cd analysis-engine && uvicorn app.main:app --reload --port 8000

# Terminal 3 - API Gateway
cd api-gateway && npm run dev

# Terminal 4 - Frontend
cd frontend && npm run dev
```

### Docker Setup

```bash
docker-compose up -d
```

## Project Structure

```
nexus/
├── frontend/          # React SPA
├── api-gateway/       # Node.js API + Auth
├── analysis-engine/   # Python analysis microservice
├── docker-compose.yml
└── .env.example
```

## API Documentation

- **API Gateway:** http://localhost:3000/api/docs
- **Analysis Engine:** http://localhost:8000/docs (Swagger UI)

## License

MIT
