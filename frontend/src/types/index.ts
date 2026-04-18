import { Feature } from 'geojson';

export interface HeartRateSummary {
  date: string;
  avg: number;
  min: number;
  max: number;
  count: number;
}

export interface HeartRateTrendPoint {
  timestamp: string;
  value: number;
}

export interface HRVSummary {
  date: string;
  avg: number;
  min: number;
  max: number;
  count: number;
}

export interface SleepSummary {
  date: string;
  duration_hours: number;
  sleep_type: string;
  count: number;
}

export interface Workout {
  id: number;
  workout_type: string;
  start_date: string;
  end_date: string;
  duration: number | null;
  total_energy: number | null;
  total_distance: number | null;
  source: string | null;
}

export interface WorkoutRoute {
  workout_id: number;
  geojson: Feature | null;
  total_distance: number | null;
}

export interface GPXRoute {
  name: string;
  file: string;
  points: Array<{
    lat: number;
    lon: number;
    elevation?: number;
    time?: string;
    speed?: number;
  }>;
  start_time: string;
  end_time: string;
  start_lat: number;
  start_lon: number;
  total_distance: number;
}

export interface Insights {
  heart_rate: {
    average: number;
    min: number;
    max: number;
  };
  hrv: {
    average: number;
  };
  workouts: {
    total: number;
    total_duration_hours: number;
    total_distance_km: number;
  };
  best_sleep: {
    date: string | null;
    hours: number;
  };
  time_insights?: {
    lowest_hr_month?: { month: string; avg_hr: number };
    best_hrv_month?: { month: string; avg_hrv: number };
    highest_hr_hour?: { hour: string; avg_hr: number };
    lowest_hr_hour?: { hour: string; avg_hr: number };
    hr_by_day_of_week?: Record<string, number>;
  };
  best_periods?: {
    highest_hr_days?: Array<{ date: string; avg_hr: number }>;
    lowest_hr_days?: Array<{ date: string; avg_hr: number }>;
    best_hrv_days?: Array<{ date: string; avg_hrv: number }>;
    worst_hrv_days?: Array<{ date: string; avg_hrv: number }>;
  };
}

export interface Stats {
  heart_rate_records: number;
  hrv_records: number;
  sleep_records: number;
  workouts: number;
  steps_records: number;
}
