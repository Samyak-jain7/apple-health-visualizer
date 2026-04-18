import sqlite3
from contextlib import contextmanager
from pathlib import Path
from .config import DB_PATH

DB_PATH.parent.mkdir(parents=True, exist_ok=True)


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def get_db_cursor():
    conn = get_db()
    try:
        yield conn.cursor()
        conn.commit()
    finally:
        conn.close()


def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS heart_rate (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            value REAL NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT,
            source TEXT
        )
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_hr_date ON heart_rate(start_date)")

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS hrv (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            value REAL NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT,
            source TEXT
        )
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_hrv_date ON hrv(start_date)")

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sleep (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            value TEXT NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            source TEXT
        )
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_sleep_date ON sleep(start_date)")

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS steps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            value REAL NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT,
            source TEXT
        )
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_steps_date ON steps(start_date)")

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS workouts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            workout_type TEXT NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            duration REAL,
            total_energy REAL,
            total_distance REAL,
            source TEXT,
            route_file TEXT
        )
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(start_date)")

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS workout_routes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            workout_id INTEGER,
            lat REAL NOT NULL,
            lon REAL NOT NULL,
            elevation REAL,
            time TEXT,
            speed REAL,
            FOREIGN KEY (workout_id) REFERENCES workouts(id)
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS activity_summary (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL UNIQUE,
            active_energy REAL,
            active_energy_goal REAL,
            exercise_minutes REAL,
            exercise_goal REAL,
            stand_hours REAL,
            stand_goal REAL
        )
    """)

    conn.commit()
    conn.close()
