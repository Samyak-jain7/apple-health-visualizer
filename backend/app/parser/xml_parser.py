import xml.etree.ElementTree as ET
from pathlib import Path
from ..config import XML_PATH, TARGET_RECORD_TYPES, BATCH_SIZE, GPX_DIR
from ..database import get_db, init_db


def parse_export_xml(xml_path: str = None, db_path: str = None):
    """Streaming XML parser that processes in batches to handle large files."""
    xml_path = xml_path or str(XML_PATH)
    init_db()

    conn = get_db()
    cursor = conn.cursor()

    batch_hr = []
    batch_hrv = []
    batch_sleep = []
    batch_steps = []
    batch_workouts = []
    count = 0

    for event, elem in ET.iterparse(xml_path, events=["end"]):
        if elem.tag == "Record":
            record_type = elem.get("type", "")
            if record_type in TARGET_RECORD_TYPES:
                record = extract_record(elem)
                if record:
                    if record_type == "HKQuantityTypeIdentifierHeartRate":
                        batch_hr.append(record)
                    elif record_type == "HKQuantityTypeIdentifierHeartRateVariabilitySDNN":
                        batch_hrv.append(record)
                    elif record_type == "HKCategoryTypeIdentifierSleepAnalysis":
                        batch_sleep.append(record)
                    elif record_type == "HKQuantityTypeIdentifierStepCount":
                        batch_steps.append(record)
                    count += 1
            elem.clear()
        elif elem.tag == "Workout":
            workout = extract_workout(elem)
            if workout:
                batch_workouts.append(workout)
            elem.clear()

        if (len(batch_hr) + len(batch_hrv) + len(batch_sleep) + len(batch_steps)) >= BATCH_SIZE:
            flush_batches(cursor, batch_hr, batch_hrv, batch_sleep, batch_steps, batch_workouts)
            batch_hr = []
            batch_hrv = []
            batch_sleep = []
            batch_steps = []
            batch_workouts = []
            print(f"Processed {count:,} records...")

    flush_batches(cursor, batch_hr, batch_hrv, batch_sleep, batch_steps, batch_workouts)
    conn.commit()
    conn.close()
    print(f"Total: {count:,} records processed")


def extract_record(elem):
    return {
        "value": elem.get("value"),
        "start_date": elem.get("startDate"),
        "end_date": elem.get("endDate"),
        "source": elem.get("sourceName"),
    }


def extract_workout(elem):
    return {
        "workout_type": elem.get("workoutActivityType"),
        "start_date": elem.get("startDate"),
        "end_date": elem.get("endDate"),
        "duration": elem.get("duration"),
        "total_energy": elem.get("totalEnergyBurned"),
        "total_distance": elem.get("totalDistance"),
        "source": elem.get("sourceName"),
    }


def flush_batches(cursor, hr, hrv, sleep, steps, workouts):
    if hr:
        cursor.executemany(
            "INSERT INTO heart_rate (value, start_date, end_date, source) VALUES (?, ?, ?, ?)",
            [(r["value"], r["start_date"], r["end_date"], r["source"]) for r in hr]
        )
    if hrv:
        cursor.executemany(
            "INSERT INTO hrv (value, start_date, end_date, source) VALUES (?, ?, ?, ?)",
            [(r["value"], r["start_date"], r["end_date"], r["source"]) for r in hrv]
        )
    if sleep:
        cursor.executemany(
            "INSERT INTO sleep (value, start_date, end_date, source) VALUES (?, ?, ?, ?)",
            [(r["value"], r["start_date"], r["end_date"], r["source"]) for r in sleep]
        )
    if steps:
        cursor.executemany(
            "INSERT INTO steps (value, start_date, end_date, source) VALUES (?, ?, ?, ?)",
            [(r["value"], r["start_date"], r["end_date"], r["source"]) for r in steps]
        )
    if workouts:
        cursor.executemany(
            """INSERT INTO workouts (workout_type, start_date, end_date, duration, total_energy, total_distance, source)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            [(w["workout_type"], w["start_date"], w["end_date"], w["duration"],
              w["total_energy"], w["total_distance"], w["source"]) for w in workouts]
        )
