import { useQuery } from '@tanstack/react-query';
import { healthApi } from '../services/api';
import { format } from 'date-fns';

export const useHeartRateSummary = (startDate: Date, endDate: Date) => {
  return useQuery({
    queryKey: ['heartRateSummary', format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd')],
    queryFn: () => healthApi.getHeartRateSummary(
      format(startDate, 'yyyy-MM-dd'),
      format(endDate, 'yyyy-MM-dd')
    ),
  });
};

export const useHeartRateTrend = (startDate: Date, endDate: Date, resolution = 'hour') => {
  return useQuery({
    queryKey: ['heartRateTrend', format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd'), resolution],
    queryFn: () => healthApi.getHeartRateTrend(
      format(startDate, 'yyyy-MM-dd'),
      format(endDate, 'yyyy-MM-dd'),
      resolution
    ),
  });
};

export const useHRVSummary = (startDate: Date, endDate: Date) => {
  return useQuery({
    queryKey: ['hrvSummary', format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd')],
    queryFn: () => healthApi.getHRVSummary(
      format(startDate, 'yyyy-MM-dd'),
      format(endDate, 'yyyy-MM-dd')
    ),
  });
};

export const useSleepSummary = (startDate: Date, endDate: Date) => {
  return useQuery({
    queryKey: ['sleepSummary', format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd')],
    queryFn: () => healthApi.getSleepSummary(
      format(startDate, 'yyyy-MM-dd'),
      format(endDate, 'yyyy-MM-dd')
    ),
  });
};

export const useInsights = () => {
  return useQuery({
    queryKey: ['insights'],
    queryFn: () => healthApi.getInsights(),
  });
};

export const useStats = () => {
  return useQuery({
    queryKey: ['stats'],
    queryFn: () => healthApi.getStats(),
  });
};
