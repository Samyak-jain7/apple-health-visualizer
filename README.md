# Apple Health Visualizer

A web application to visualize Apple Health export data — heart rate, HRV, sleep, workouts with GPS routes, and actionable health insights.

## Features

- **Heart Rate Trends** — Daily averages, min/max, and time-series charts with date filtering
- **HRV Tracking** — Heart Rate Variability trends with recovery insights
- **Sleep Analysis** — Sleep duration, quality distribution, and patterns
- **Workout Routes** — Interactive map with GPS polylines from GPX exports
- **Location Insights** — Top workout locations and total distances
- **Health Insights** — Best/worst periods for HR, HRV, sleep, and more

## Tech Stack

- **Frontend**: React 18 + Vite + TypeScript, Recharts, Leaflet, TanStack Query
- **Backend**: Python 3.11 + FastAPI + SQLite
- **Container**: Single Docker container with Nginx reverse proxy

## Prerequisites

- Docker and Docker Compose
- Apple Health export (export.zip from Apple Health app)
- GPX workout files (optional, for route mapping)

## Setup

### 1. Export Your Apple Health Data

1. Open the **Health** app on your iPhone
2. Tap your profile photo (top-right)
3. Tap **Export Health Data**
4. Save the ZIP file to your computer

### 2. Extract the Export

```bash
# Copy and extract the export
cp ~/Downloads/export.zip .
unzip export.zip
# This creates apple_health_export/ directory with:
# - export.xml (your health records)
# - workout_data/ (GPX route files, if available)
```

### 3. Configure Environment

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` if you want to customize the data path or port (defaults work for most users).

### 4. Build and Run

```bash
docker-compose up --build
```

The app will be available at **http://localhost:3000**

On first startup, the XML parser automatically:
- Parses your health records (~859MB XML with 4M+ records)
- Batch-inserts data into SQLite (50K records at a time)
- Processes GPX workout routes

Initial parsing may take a few minutes depending on data size.

### 5. Use the App

Navigate through the sidebar pages:
- **Dashboard** — Overview with key metrics
- **Heart Rate** — Filter by date range, see trends
- **HRV** — Recovery and variability insights
- **Sleep** — Sleep duration and quality analysis
- **Workouts** — List with interactive GPS map

Date pickers auto-adjust to a 1-year maximum range.

## Project Structure

```
apple-health-visualizer/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI entry, startup parsing
│   │   ├── database.py       # SQLite schema
│   │   ├── parser/
│   │   │   ├── xml_parser.py # Streaming XML parser
│   │   │   └── gpx_parser.py # GPX route parser
│   │   ├── routers/          # API endpoints
│   │   └── models/           # Pydantic models
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/            # React page components
│       ├── hooks/            # Data fetching hooks
│       └── services/         # API client
├── docker-compose.yml
├── Dockerfile
└── nginx.conf
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/heartrate/summary` | Daily avg/min/max heart rate |
| `GET /api/v1/heartrate/trend` | Time-series with downsampling |
| `GET /api/v1/hrv/summary` | HRV daily averages |
| `GET /api/v1/sleep/summary` | Sleep duration by night |
| `GET /api/v1/sleep/analysis` | Sleep sessions analysis |
| `GET /api/v1/workouts` | Paginated workout list |
| `GET /api/v1/workouts/{id}/route` | GPS route as GeoJSON |
| `GET /api/v1/analytics/activity` | Combined activity data |
| `GET /api/v1/analytics/insights` | Health insights |
| `GET /api/v1/analytics/location-insights` | Route location data |

## Development

### Local Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Local Frontend

```bash
cd frontend
npm install
npm run dev
```

### Running Tests

```bash
# Backend tests
cd backend && pytest

# Frontend tests
cd frontend && npm test
```

## Troubleshooting

**Empty data after startup?** — The XML export can be very large. Check Docker logs: `docker-compose logs -f`. Increase memory if needed.

**Missing workouts on map?** — Ensure your export includes workout GPX files in `workout_data/` directory.

**Date range limited to 1 year?** — This is intentional to prevent querying large datasets. Adjust `MAX_DATE_RANGE_DAYS` in `backend/app/config.py` if needed.

## License

MIT
