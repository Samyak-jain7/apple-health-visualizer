from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os

from .database import init_db
from .parser.xml_parser import parse_export_xml
from .parser.gpx_parser import parse_gpx_directory
from .routers import heartrate, hrv, sleep, workouts, analytics


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Starting Apple Health Visualizer API...")
    db_exists = os.path.exists("/data/health.db")
    if not db_exists:
        print("Parsing export.xml (this may take a few minutes)...")
        parse_export_xml()
        print("Parsing GPX routes...")
        parse_gpx_directory()
        print("Data loading complete!")
    else:
        print("Database already exists, skipping parsing.")
    yield
    print("Shutting down...")


app = FastAPI(
    title="Apple Health Visualizer API",
    description="API for visualizing Apple Health export data",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(heartrate.router)
app.include_router(hrv.router)
app.include_router(sleep.router)
app.include_router(workouts.router)
app.include_router(analytics.router)


@app.get("/api/v1/health")
async def health_check():
    return {"status": "healthy"}


@app.get("/api/v1/stats")
async def get_stats():
    from .database import get_db
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) as count FROM heart_rate")
    hr_count = cursor.fetchone()["count"]

    cursor.execute("SELECT COUNT(*) as count FROM hrv")
    hrv_count = cursor.fetchone()["count"]

    cursor.execute("SELECT COUNT(*) as count FROM sleep")
    sleep_count = cursor.fetchone()["count"]

    cursor.execute("SELECT COUNT(*) as count FROM workouts")
    workout_count = cursor.fetchone()["count"]

    cursor.execute("SELECT COUNT(*) as count FROM steps")
    steps_count = cursor.fetchone()["count"]

    conn.close()

    return {
        "heart_rate_records": hr_count,
        "hrv_records": hrv_count,
        "sleep_records": sleep_count,
        "workouts": workout_count,
        "steps_records": steps_count,
    }
