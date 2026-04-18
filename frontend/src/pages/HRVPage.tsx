import { useState } from 'react';
import { useHRVSummary } from '../hooks/useHealthData';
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

export default function HRVPage() {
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

  const { data: hrvData, isLoading } = useHRVSummary(
    new Date(startDate),
    new Date(endDate)
  );

  const chartData = hrvData?.map((day) => ({
    date: day.date,
    display: format(new Date(day.date), 'MM/dd'),
    value: Math.round(day.avg * 10) / 10,
    min: day.min,
    max: day.max,
  })) || [];

  const avgHRV = hrvData && hrvData.length > 0
    ? Math.round((hrvData.reduce((sum, d) => sum + d.avg, 0) / hrvData.length) * 10) / 10
    : 0;

  const maxHRV = hrvData && hrvData.length > 0 ? Math.max(...hrvData.map(d => d.max)) : 0;
  const minHRV = hrvData && hrvData.length > 0 ? Math.min(...hrvData.map(d => d.min)) : 0;

  return (
    <div>
      <div className="page-header">
        <h2>Heart Rate Variability</h2>
        <p>Your HRV trends and recovery insights</p>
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
        <div className="stat-card hrv">
          <div className="stat-card-icon">📊</div>
          <h3>Average HRV</h3>
          <div className="value">{avgHRV}<span className="unit">ms</span></div>
          <div className="sub">Heart Rate Variability</div>
        </div>
        <div className="stat-card hrv">
          <div className="stat-card-icon">📈</div>
          <h3>Highest HRV</h3>
          <div className="value">{maxHRV}<span className="unit">ms</span></div>
          <div className="sub">Best recovery day</div>
        </div>
        <div className="stat-card hrv">
          <div className="stat-card-icon">📉</div>
          <h3>Lowest HRV</h3>
          <div className="value">{minHRV}<span className="unit">ms</span></div>
          <div className="sub">Most stressed day</div>
        </div>
        <div className="stat-card hrv">
          <div className="stat-card-icon">📅</div>
          <h3>Days Tracked</h3>
          <div className="value">{hrvData?.length || 0}</div>
          <div className="sub">With HRV measurements</div>
        </div>
      </div>

      <div className="chart-container">
        <h3>HRV Trend Over Time</h3>
        {isLoading ? (
          <div className="loading">Loading...</div>
        ) : chartData.length === 0 ? (
          <div className="empty-state">
            <p>No HRV data available for this period</p>
          </div>
        ) : (
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="hrvGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="display"
                  tick={{ fontSize: 12, fill: '#94a3b8' }}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                  }}
                  labelFormatter={(label) => `Date: ${label}`}
                  formatter={(value: number) => [`${value} ms`, 'HRV']}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fill="url(#hrvGradient)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="two-col">
        <div className="chart-container">
          <h3>Daily Min/Max Range</h3>
          {chartData.length === 0 ? (
            <div className="empty-state"><p>No data</p></div>
          ) : (
            <div style={{ marginTop: 20 }}>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData.slice(-14).reverse()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="display"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                    }}
                    formatter={(value: number, name: string) => {
                      const labels: Record<string, string> = { avg: 'Avg', min: 'Min', max: 'Max' };
                      return [`${value} ms`, labels[name] || name];
                    }}
                  />
                  <Line type="monotone" dataKey="max" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="avg" stroke="#a78bfa" strokeWidth={2} dot={{ fill: '#a78bfa', r: 3 }} />
                  <Line type="monotone" dataKey="min" stroke="#c4b5fd" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
              <div className="legend">
                <div className="legend-item">
                  <div className="legend-dot" style={{ background: '#8b5cf6' }} />
                  <span>Max</span>
                </div>
                <div className="legend-item">
                  <div className="legend-dot" style={{ background: '#a78bfa' }} />
                  <span>Avg</span>
                </div>
                <div className="legend-item">
                  <div className="legend-dot" style={{ background: '#c4b5fd' }} />
                  <span>Min</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="chart-container">
          <h3>Understanding HRV</h3>
          <div style={{ marginTop: 20, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.8 }}>
            <p style={{ marginBottom: 16 }}>
              <strong style={{ color: 'var(--text-primary)' }}>Heart Rate Variability (HRV)</strong> measures the variation in time between heartbeats. Higher HRV generally indicates better cardiovascular health and recovery.
            </p>
            <div style={{ marginBottom: 12 }}>
              <strong style={{ color: 'var(--hrv)' }}>Higher HRV</strong> — Better recovery, more relaxed state, good for training
            </div>
            <div style={{ marginBottom: 16 }}>
              <strong style={{ color: 'var(--text-primary)' }}>Lower HRV</strong> — May indicate stress, fatigue, or overtraining
            </div>
            <p>
              HRV is influenced by exercise, sleep, nutrition, and stress levels. Track it over time to understand your body's recovery patterns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
