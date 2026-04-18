from fastapi import APIRouter, Query
from ..database import get_db
from ..models.health_record import SleepSummary

router = APIRouter(prefix="/api/v1/sleep", tags=["sleep"])


@router.get("/summary", response_model=list[SleepSummary])
async def get_sleep_summary(
    start: str = Query(..., description="Start date YYYY-MM-DD"),
    end: str = Query(..., description="End date YYYY-MM-DD"),
):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT date, sleep_type, COUNT(*) as count, SUM(duration_hours) as duration_hours
        FROM (
            SELECT DISTINCT
                date(substr(start_date, 1, 10)) as date,
                value as sleep_type,
                (julianday(substr(end_date, 1, 19)) - julianday(substr(start_date, 1, 19))) * 24 as duration_hours
            FROM sleep
            WHERE start_date >= ? AND start_date <= ?
            AND date(substr(start_date, 1, 10)) IS NOT NULL
            AND value NOT IN ('HKCategoryValueSleepAnalysisInBed', 'HKCategoryValueSleepAnalysisAwake')
        )
        GROUP BY date, sleep_type
        HAVING duration_hours > 0
        ORDER BY date
    """, (f"{start} 00:00:00", f"{end} 23:59:59"))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


@router.get("/analysis")
async def get_sleep_analysis(
    start: str = Query(..., description="Start date YYYY-MM-DD"),
    end: str = Query(..., description="End date YYYY-MM-DD"),
):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT
            date(substr(start_date, 1, 10)) as date,
            SUM((julianday(substr(end_date, 1, 19)) - julianday(substr(start_date, 1, 19))) * 24) as total_hours,
            COUNT(*) as sessions
        FROM sleep
        WHERE start_date >= ? AND start_date <= ?
        AND date(substr(start_date, 1, 10)) IS NOT NULL
        AND value NOT IN ('HKCategoryValueSleepAnalysisInBed', 'HKCategoryValueSleepAnalysisAwake')
        GROUP BY date(substr(start_date, 1, 10))
        HAVING total_hours > 0
        ORDER BY date
    """, (f"{start} 00:00:00", f"{end} 23:59:59"))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]
