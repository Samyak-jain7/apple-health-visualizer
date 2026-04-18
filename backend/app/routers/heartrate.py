from fastapi import APIRouter, Query
from typing import Optional
from ..database import get_db
from ..models.health_record import HeartRateSummary, HeartRateTrendPoint

router = APIRouter(prefix="/api/v1/heartrate", tags=["heartrate"])


@router.get("/summary", response_model=list[HeartRateSummary])
async def get_heart_rate_summary(
    start: str = Query(..., description="Start date YYYY-MM-DD"),
    end: str = Query(..., description="End date YYYY-MM-DD"),
):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT date(substr(start_date, 1, 10)) as date,
               AVG(value) as avg,
               MIN(value) as min,
               MAX(value) as max,
               COUNT(*) as count
        FROM heart_rate
        WHERE start_date >= ? AND start_date <= ?
        AND date(substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY date(substr(start_date, 1, 10))
        ORDER BY date
    """, (f"{start} 00:00:00", f"{end} 23:59:59"))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


@router.get("/trend", response_model=list[HeartRateTrendPoint])
async def get_heart_rate_trend(
    start: str = Query(..., description="Start date YYYY-MM-DD"),
    end: str = Query(..., description="End date YYYY-MM-DD"),
    resolution: str = Query("hour", description="Resolution: minute, hour, day"),
    limit: int = Query(2000, description="Max points to return"),
):
    conn = get_db()
    cursor = conn.cursor()

    if resolution == "day":
        cursor.execute("""
            SELECT start_date as timestamp, value
            FROM heart_rate
            WHERE start_date >= ? AND start_date <= ?
            ORDER BY start_date
            LIMIT ?
        """, (f"{start} 00:00:00", f"{end} 23:59:59", limit))
    else:
        sample_rate = max(1, 10000 // limit)
        cursor.execute(f"""
            SELECT start_date as timestamp, value
            FROM heart_rate
            WHERE start_date >= ? AND start_date <= ?
            AND ROWID % ? = 0
            ORDER BY start_date
            LIMIT ?
        """, (f"{start} 00:00:00", f"{end} 23:59:59", sample_rate, limit))

    rows = cursor.fetchall()
    conn.close()
    return [HeartRateTrendPoint(timestamp=row["timestamp"], value=row["value"]) for row in rows]


@router.get("/zones")
async def get_heart_rate_zones(
    start: str = Query(..., description="Start date YYYY-MM-DD"),
    end: str = Query(..., description="End date YYYY-MM-DD"),
):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        WITH zones AS (
            SELECT
                CASE
                    WHEN value < 60 THEN 'Rest'
                    WHEN value < 100 THEN 'Fat Burn'
                    WHEN value < 140 THEN 'Cardio'
                    ELSE 'Peak'
                END as zone,
                value
            FROM heart_rate
            WHERE start_date >= ? AND start_date <= ?
        )
        SELECT zone, COUNT(*) as count, AVG(value) as avg_value
        FROM zones
        GROUP BY zone
        ORDER BY
            CASE zone
                WHEN 'Rest' THEN 1
                WHEN 'Fat Burn' THEN 2
                WHEN 'Cardio' THEN 3
                WHEN 'Peak' THEN 4
            END
    """, (f"{start} 00:00:00", f"{end} 23:59:59"))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]
