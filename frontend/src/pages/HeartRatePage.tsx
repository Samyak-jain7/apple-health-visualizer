import { useState } from 'react';
import { useHeartRateSummary, useHeartRateTrend } from '../hooks/useHealthData';
import { format, subDays, addDays } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';

export default function HeartRatePage() {
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));

  const handleStartDateChange = (newStart: string) => {
    const start = new Date(newStart);
    setStartDate(newStart);
    const oneYearLater = addDays(start, 365);
    if (new Date(endDate) < oneYearLater) {
      setEndDate(format(oneYearLater, 'yyyy-MM-dd'));
    }
  };

  const handleEndDateChange = (newEnd: string) => {
    const end = new Date(newEnd);
    setEndDate(newEnd);
    const oneYearBefore = subDays(end, 365);
    if (new Date(startDate) > oneYearBefore) {
      setStartDate(format(oneYearBefore, 'yyyy-MM-dd'));
    }
  };

  const { data: summary } = useHeartRateSummary(
    new Date(startDate),
    new Date(endDate)
  );

  const { data: trend, isLoading: trendLoading } = useHeartRateTrend(
    new Date(startDate),
    new Date(endDate),
    'hour'
  );

  const chartData = trend?.map((point) => ({
    time: format(new Date(point.timestamp), 'MM/dd HH:mm'),
    value: point.value,
    timestamp: point.timestamp,
  })) || [];

  const avgSummary = summary?.length
    ? Math.round(summary.reduce((sum, d) => sum + d.avg, 0) / summary.length)
    : 0;

  const maxSummary = summary?.length ? Math.max(...summary.map(d => d.max)) : 0;
  const minSummary = summary?.length ? Math.min(...summary.map(d => d.min)) : 0;

  return (
    <div>
      <div className="page-header">
        <h2>Heart Rate</h2>
        <p>Your heart rate trends and zones analysis</p>
      </div>

      <div className="date-range">
        <label>From:</label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => handleStartDateChange(e.target.value)}
          max={endDate}
        />
        <label>To:</label>
        <input
          type="date"
          value={endDate}
          onChange={(e) => handleEndDateChange(e.target.value)}
          max={format(new Date(), 'yyyy-MM-dd')}
        />
        <span className="date-hint">Max 1 year range</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Average Heart Rate</h3>
          <div className="value">{avgSummary}<span className="unit">bpm</span></div>
        </div>
        <div className="stat-card blue">
          <h3>Highest Recorded</h3>
          <div className="value">{maxSummary}<span className="unit">bpm</span></div>
        </div>
        <div className="stat-card green">
          <h3>Lowest Recorded</h3>
          <div className="value">{minSummary}<span className="unit">bpm</span></div>
        </div>
        <div className="stat-card">
          <h3>Days Tracked</h3>
          <div className="value">{summary?.length || 0}</div>
        </div>
      </div>

      <div className="chart-container">
        <h3>Heart Rate Over Time</h3>
        {trendLoading ? (
          <div className="loading">Loading chart...</div>
        ) : chartData.length === 0 ? (
          <div className="loading">No data available for this period</div>
        ) : (
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="hrGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    background: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    color: '#f8fafc'
                  }}
                  labelStyle={{ color: '#94a3b8' }}
                  formatter={(value: number) => [`${Math.round(value)} bpm`, 'Heart Rate']}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#hrGradient)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="chart-container">
        <h3>Daily Summary</h3>
        {summary && summary.length > 0 ? (
          <div style={{ marginTop: 16 }}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={summary.slice(-14).reverse()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={(val) => format(new Date(val), 'MM/dd')}
                />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    background: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    color: '#f8fafc'
                  }}
                  labelFormatter={(val) => format(new Date(val), 'MMM dd, yyyy')}
                  formatter={(value: number, name: string) => {
                    const labels: Record<string, string> = { avg: 'Avg', min: 'Min', max: 'Max' };
                    return [`${Math.round(value)} bpm`, labels[name] || name];
                  }}
                />
                <Line type="monotone" dataKey="avg" stroke="#6366f1" strokeWidth={2} dot={{ fill: '#6366f1', r: 3 }} />
                <Line type="monotone" dataKey="min" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 3 }} />
                <Line type="monotone" dataKey="max" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 3, background: '#6366f1', borderRadius: 2 }} />
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Average</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 3, background: '#10b981', borderRadius: 2 }} />
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Min</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 3, background: '#ef4444', borderRadius: 2 }} />
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Max</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="loading" style={{ height: 200 }}>No data available</div>
        )}
      </div>
    </div>
  );
}
