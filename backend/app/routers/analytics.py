from fastapi import APIRouter, Query
from ..database import get_db

router = APIRouter(prefix="/api/v1/analytics", tags=["analytics"])


@router.get("/activity")
async def get_activity(
    start: str = Query(..., description="Start date YYYY-MM-DD"),
    end: str = Query(..., description="End date YYYY-MM-DD"),
):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT date(substr(start_date, 1, 10)) as date,
               SUM(value) as steps
        FROM steps
        WHERE start_date >= ? AND start_date <= ?
        AND date(substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY date(substr(start_date, 1, 10))
        ORDER BY date
    """, (f"{start} 00:00:00", f"{end} 23:59:59"))
    steps_data = {row["date"]: row["steps"] for row in cursor.fetchall() if row["date"]}

    cursor.execute("""
        SELECT date(substr(start_date, 1, 10)) as date,
               SUM(value) as active_energy
        FROM heart_rate
        WHERE start_date >= ? AND start_date <= ?
        AND date(substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY date(substr(start_date, 1, 10))
        ORDER BY date
    """, (f"{start} 00:00:00", f"{end} 23:59:59"))

    rows = cursor.fetchall()
    conn.close()

    result = []
    for row in rows:
        date = row["date"]
        result.append({
            "date": date,
            "steps": steps_data.get(date, 0),
            "active_energy": row["active_energy"],
        })
    return result


@router.get("/insights")
async def get_insights():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT AVG(value) as avg_hr, MIN(value) as min_hr, MAX(value) as max_hr
        FROM heart_rate
    """)
    hr_stats = dict(cursor.fetchone())

    cursor.execute("""
        SELECT AVG(value) as avg_hrv
        FROM hrv
    """)
    hrv_stats = dict(cursor.fetchone())

    cursor.execute("""
        SELECT COUNT(*) as total_workouts,
               SUM(duration) as total_duration,
               SUM(total_distance) as total_distance
        FROM workouts
    """)
    workout_stats = dict(cursor.fetchone())

    cursor.execute("""
        SELECT date, SUM(hours) as hours
        FROM (
            SELECT DISTINCT
                date(substr(start_date, 1, 10)) as date,
                (julianday(substr(end_date, 1, 19)) - julianday(substr(start_date, 1, 19))) * 24 as hours
            FROM sleep
            WHERE date(substr(start_date, 1, 10)) IS NOT NULL
            AND value NOT IN ('HKCategoryValueSleepAnalysisInBed', 'HKCategoryValueSleepAnalysisAwake')
        )
        GROUP BY date
        HAVING hours > 0 AND hours <= 24
        ORDER BY hours DESC
        LIMIT 1
    """)
    best_sleep = cursor.fetchone()

    cursor.execute("""
        SELECT strftime('%Y-%m', substr(start_date, 1, 10)) as month,
               AVG(value) as avg_hr
        FROM heart_rate
        GROUP BY strftime('%Y-%m', substr(start_date, 1, 10))
        ORDER BY avg_hr
        LIMIT 1
    """)
    lowest_hr_month = cursor.fetchone()

    cursor.execute("""
        SELECT strftime('%Y-%m', substr(start_date, 1, 10)) as month,
               AVG(value) as avg_hrv
        FROM hrv
        GROUP BY strftime('%Y-%m', substr(start_date, 1, 10))
        ORDER BY avg_hrv DESC
        LIMIT 1
    """)
    best_hrv_month = cursor.fetchone()

    cursor.execute("""
        SELECT strftime('%w', substr(start_date, 1, 10)) as day_of_week,
               AVG(value) as avg_hr
        FROM heart_rate
        WHERE strftime('%w', substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY strftime('%w', substr(start_date, 1, 10))
    """)
    hr_by_day = {row["day_of_week"]: row["avg_hr"] for row in cursor.fetchall()}

    cursor.execute("""
        SELECT strftime('%H', substr(start_date, 1, 10)) as hour,
               AVG(value) as avg_hr
        FROM heart_rate
        WHERE strftime('%H', substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY strftime('%H', substr(start_date, 1, 10))
        ORDER BY avg_hr DESC
        LIMIT 1
    """)
    highest_hr_hour = cursor.fetchone()

    cursor.execute("""
        SELECT strftime('%H', substr(start_date, 1, 10)) as hour,
               AVG(value) as avg_hr
        FROM heart_rate
        WHERE strftime('%H', substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY strftime('%H', substr(start_date, 1, 10))
        ORDER BY avg_hr
        LIMIT 1
    """)
    lowest_hr_hour = cursor.fetchone()

    cursor.execute("""
        SELECT date(substr(start_date, 1, 10)) as date, AVG(value) as avg_hr
        FROM heart_rate
        WHERE date(substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY date(substr(start_date, 1, 10))
        ORDER BY avg_hr DESC
        LIMIT 5
    """)
    highest_hr_days = [dict(row) for row in cursor.fetchall() if row["date"]]

    cursor.execute("""
        SELECT date(substr(start_date, 1, 10)) as date, AVG(value) as avg_hr
        FROM heart_rate
        WHERE date(substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY date(substr(start_date, 1, 10))
        HAVING COUNT(*) > 50
        ORDER BY avg_hr
        LIMIT 5
    """)
    lowest_hr_days = [dict(row) for row in cursor.fetchall() if row["date"]]

    cursor.execute("""
        SELECT date(substr(start_date, 1, 10)) as date, AVG(value) as avg_hrv
        FROM hrv
        WHERE date(substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY date(substr(start_date, 1, 10))
        HAVING COUNT(*) >= 3
        ORDER BY avg_hrv DESC
        LIMIT 5
    """)
    best_hrv_days = [dict(row) for row in cursor.fetchall() if row["date"]]

    cursor.execute("""
        SELECT date(substr(start_date, 1, 10)) as date, AVG(value) as avg_hrv
        FROM hrv
        WHERE date(substr(start_date, 1, 10)) IS NOT NULL
        GROUP BY date(substr(start_date, 1, 10))
        HAVING COUNT(*) >= 3
        ORDER BY avg_hrv
        LIMIT 5
    """)
    worst_hrv_days = [dict(row) for row in cursor.fetchall() if row["date"]]

    conn.close()

    day_names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

    return {
        "heart_rate": {
            "average": round(hr_stats.get("avg_hr", 0), 1),
            "min": hr_stats.get("min_hr"),
            "max": hr_stats.get("max_hr"),
        },
        "hrv": {
            "average": round(hrv_stats.get("avg_hrv", 0), 1),
        },
        "workouts": {
            "total": workout_stats.get("total_workouts", 0),
            "total_duration_hours": round(workout_stats.get("total_duration", 0) or 0, 1),
            "total_distance_km": round((workout_stats.get("total_distance", 0) or 0) / 1000, 1),
        },
        "best_sleep": {
            "date": best_sleep["date"] if best_sleep else None,
            "hours": round(best_sleep["hours"], 1) if best_sleep and best_sleep["hours"] else 0,
        },
        "time_insights": {
            "lowest_hr_month": {
                "month": lowest_hr_month["month"] if lowest_hr_month else None,
                "avg_hr": round(lowest_hr_month["avg_hr"], 1) if lowest_hr_month else None,
            },
            "best_hrv_month": {
                "month": best_hrv_month["month"] if best_hrv_month else None,
                "avg_hrv": round(best_hrv_month["avg_hrv"], 1) if best_hrv_month else None,
            },
            "highest_hr_hour": {
                "hour": highest_hr_hour["hour"] if highest_hr_hour else None,
                "avg_hr": round(highest_hr_hour["avg_hr"], 1) if highest_hr_hour else None,
            },
            "lowest_hr_hour": {
                "hour": lowest_hr_hour["hour"] if lowest_hr_hour else None,
                "avg_hr": round(lowest_hr_hour["avg_hr"], 1) if lowest_hr_hour else None,
            },
            "hr_by_day_of_week": {
                day_names[int(day)]: round(avg, 1) for day, avg in hr_by_day.items() if day is not None
            },
        },
        "best_periods": {
            "highest_hr_days": highest_hr_days,
            "lowest_hr_days": lowest_hr_days,
            "best_hrv_days": best_hrv_days,
            "worst_hrv_days": worst_hrv_days,
        },
    }


@router.get("/location-insights")
async def get_location_insights():
    from ..parser.gpx_parser import parse_gpx_directory

    routes = parse_gpx_directory()

    if not routes:
        return {"error": "No routes found"}

    locations = []
    total_distance = 0
    for route in routes:
        if route.get("start_lat") and route.get("start_lon"):
            dist = route.get("total_distance", 0) or 0
            total_distance += dist
            locations.append({
                "name": route["name"],
                "lat": route["start_lat"],
                "lon": route["start_lon"],
                "distance": dist,
                "start_time": route.get("start_time"),
            })

    locations.sort(key=lambda x: x["distance"], reverse=True)

    return {
        "total_routes": len(routes),
        "total_distance_m": total_distance,
        "total_distance_km": round(total_distance / 1000, 1),
        "locations": locations,
        "top_routes": locations[:10],
    }
