from fastapi import APIRouter, Query
from pathlib import Path
from ..database import get_db
from ..models.health_record import Workout, WorkoutRoute
from ..parser.gpx_parser import parse_single_gpx, gpx_to_geojson
from ..config import GPX_DIR

router = APIRouter(prefix="/api/v1/workouts", tags=["workouts"])


@router.get("", response_model=list[Workout])
async def get_workouts(
    start: str = Query(None, description="Start date YYYY-MM-DD"),
    end: str = Query(None, description="End date YYYY-MM-DD"),
    limit: int = Query(100, description="Max records to return"),
    offset: int = Query(0, description="Offset for pagination"),
):
    conn = get_db()
    cursor = conn.cursor()

    if start and end:
        cursor.execute("""
            SELECT id, workout_type, start_date, end_date, duration,
                   total_energy, total_distance, source
            FROM workouts
            WHERE start_date >= ? AND start_date <= ?
            ORDER BY start_date DESC
            LIMIT ? OFFSET ?
        """, (f"{start} 00:00:00", f"{end} 23:59:59", limit, offset))
    else:
        cursor.execute("""
            SELECT id, workout_type, start_date, end_date, duration,
                   total_energy, total_distance, source
            FROM workouts
            ORDER BY start_date DESC
            LIMIT ? OFFSET ?
        """, (limit, offset))

    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


@router.get("/{workout_id}", response_model=Workout)
async def get_workout(workout_id: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, workout_type, start_date, end_date, duration,
               total_energy, total_distance, source
        FROM workouts WHERE id = ?
    """, (workout_id,))
    row = cursor.fetchone()
    conn.close()
    if row:
        return dict(row)
    return {"error": "Workout not found"}


@router.get("/{workout_id}/route")
async def get_workout_route(workout_id: int):
    gpx_dir = Path(GPX_DIR)
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT start_date FROM workouts WHERE id = ?", (workout_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        return {"error": "Workout not found"}

    start_date = row["start_date"]
    date_str = start_date.split(" ")[0].replace("-", "_").replace(":", ".")

    matching_files = list(gpx_dir.glob(f"route_{date_str}*.gpx"))
    if not matching_files:
        return {"error": "Route not found"}

    gpx_data = parse_single_gpx(matching_files[0])
    if not gpx_data:
        return {"error": "Could not parse GPX file"}

    geojson = gpx_to_geojson(gpx_data)
    return {
        "workout_id": workout_id,
        "geojson": geojson,
        "total_distance": gpx_data.get("total_distance"),
    }


@router.get("/routes/all")
async def get_all_routes(
    limit: int = Query(50, description="Max routes to return"),
):
    from ..parser.gpx_parser import parse_gpx_directory
    routes = parse_gpx_directory()
    return routes[:limit]
