# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Apple Health Visualizer - A web application to visualize Apple Health export data (heart rate, HRV, sleep, workouts with GPS routes). Data is parsed from a large XML export (~859MB with 4M+ records) and 298 GPX workout route files.

## Tech Stack

- **Frontend**: React 18 + Vite + TypeScript, Recharts (charts), Leaflet (maps), Zustand (state), TanStack Query
- **Backend**: Python 3.11 + FastAPI + Pydantic + SQLite
- **Container**: Single Docker container with Nginx reverse proxy

## Running the App

```bash
# Build and run with Docker
docker-compose up --build

# App runs at http://localhost:3000
# API at http://localhost:3000/api/v1/
```

## Data Processing

The 859MB export.xml requires streaming XML parsing (iterparse) to avoid memory issues. Parsing happens on first startup:
- Batch inserts 50K records at a time to SQLite
- GPX files are parsed for workout routes

## Key Files

- `backend/app/parser/xml_parser.py` - Streaming XML parser with batch SQLite inserts
- `backend/app/parser/gpx_parser.py` - GPX route parser returning GeoJSON
- `backend/app/main.py` - FastAPI entry point with startup data loading
- `backend/app/database.py` - SQLite schema with indexes on date columns
- `frontend/src/services/api.ts` - Axios API client with all endpoints

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| GET /api/v1/heartrate/summary | Daily avg/min/max heart rate |
| GET /api/v1/heartrate/trend | Time-series data (downsampled) |
| GET /api/v1/hrv/summary | HRV daily trends |
| GET /api/v1/sleep/summary | Sleep duration by night |
| GET /api/v1/workouts | Paginated workout list |
| GET /api/v1/workouts/{id}/route | GPS route as GeoJSON |
| GET /api/v1/analytics/insights | Overall health insights |
| GET /api/v1/stats | Record counts |

## Frontend Pages

- `/` - Dashboard with summary stats
- `/heart-rate` - Heart rate charts and daily averages
- `/hrv` - HRV trends
- `/sleep` - Sleep analysis
- `/workouts` - Workout list with Leaflet map
