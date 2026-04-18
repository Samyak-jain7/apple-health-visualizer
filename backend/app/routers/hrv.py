from fastapi import APIRouter, Query
from ..database import get_db
from ..models.health_record import HRVSummary

router = APIRouter(prefix="/api/v1/hrv", tags=["hrv"])


@router.get("/summary", response_model=list[HRVSummary])
async def get_hrv_summary(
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
        FROM hrv
        WHERE start_date >= ? AND start_date <= ?
        AND date(substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY date(substr(start_date, 1, 10))
        ORDER BY date
    """, (f"{start} 00:00:00", f"{end} 23:59:59"))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


@router.get("/history")
async def get_hrv_history(
    start: str = Query(..., description="Start date YYYY-MM-DD"),
    end: str = Query(..., description="End date YYYY-MM-DD"),
    limit: int = Query(500, description="Max records to return"),
):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT start_date, value, source
        FROM hrv
        WHERE start_date >= ? AND start_date <= ?
        ORDER BY start_date DESC
        LIMIT ?
    """, (f"{start} 00:00:00", f"{end} 23:59:59", limit))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]
