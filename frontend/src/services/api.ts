import axios from 'axios';
import type {
  HeartRateSummary,
  HeartRateTrendPoint,
  HRVSummary,
  SleepSummary,
  Workout,
  WorkoutRoute,
  GPXRoute,
  Insights,
  Stats,
} from '../types';

const api = axios.create({
  baseURL: '/api/v1',
});

export const healthApi = {
  getHeartRateSummary: async (start: string, end: string): Promise<HeartRateSummary[]> => {
    const { data } = await api.get('/heartrate/summary', { params: { start, end } });
    return data;
  },

  getHeartRateTrend: async (start: string, end: string, resolution = 'hour', limit = 2000): Promise<HeartRateTrendPoint[]> => {
    const { data } = await api.get('/heartrate/trend', { params: { start, end, resolution, limit } });
    return data;
  },

  getHeartRateZones: async (start: string, end: string) => {
    const { data } = await api.get('/heartrate/zones', { params: { start, end } });
    return data;
  },

  getHRVSummary: async (start: string, end: string): Promise<HRVSummary[]> => {
    const { data } = await api.get('/hrv/summary', { params: { start, end } });
    return data;
  },

  getSleepSummary: async (start: string, end: string): Promise<SleepSummary[]> => {
    const { data } = await api.get('/sleep/summary', { params: { start, end } });
    return data;
  },

  getSleepAnalysis: async (start: string, end: string) => {
    const { data } = await api.get('/sleep/analysis', { params: { start, end } });
    return data;
  },

  getWorkouts: async (start?: string, end?: string, limit = 100, offset = 0): Promise<Workout[]> => {
    const { data } = await api.get('/workouts', { params: { start, end, limit, offset } });
    return data;
  },

  getWorkout: async (id: number): Promise<Workout> => {
    const { data } = await api.get(`/workouts/${id}`);
    return data;
  },

  getWorkoutRoute: async (id: number): Promise<WorkoutRoute> => {
    const { data } = await api.get(`/workouts/${id}/route`);
    return data;
  },

  getAllRoutes: async (limit = 50): Promise<GPXRoute[]> => {
    const { data } = await api.get('/workouts/routes/all', { params: { limit } });
    return data;
  },

  getInsights: async (): Promise<Insights> => {
    const { data } = await api.get('/analytics/insights');
    return data;
  },

  getActivity: async (start: string, end: string) => {
    const { data } = await api.get('/analytics/activity', { params: { start, end } });
    return data;
  },

  getStats: async (): Promise<Stats> => {
    const { data } = await api.get('/stats');
    return data;
  },

  healthCheck: async () => {
    const { data } = await api.get('/health');
    return data;
  },
};
