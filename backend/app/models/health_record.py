from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class HeartRateSummary(BaseModel):
    date: str
    avg: float
    min: float
    max: float
    count: int


class HeartRateTrendPoint(BaseModel):
    timestamp: str
    value: float


class HRVSummary(BaseModel):
    date: str
    avg: float
    min: float
    max: float
    count: int


class SleepSummary(BaseModel):
    date: str
    duration_hours: float
    sleep_type: str
    count: int


class Workout(BaseModel):
    id: int
    workout_type: str
    start_date: str
    end_date: str
    duration: Optional[float]
    total_energy: Optional[float]
    total_distance: Optional[float]
    source: Optional[str]


class WorkoutRoute(BaseModel):
    workout_id: int
    geojson: dict
    total_distance: Optional[float]


class DailyActivity(BaseModel):
    date: str
    steps: int
    active_energy: float
    exercise_minutes: float
    stand_hours: float
