import { useState } from 'react';
import { useSleepSummary } from '../hooks/useHealthData';
import { format, subDays, addDays } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export default function SleepPage() {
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

  const { data: sleepData, isLoading } = useSleepSummary(
    new Date(startDate),
    new Date(endDate)
  );

  const groupedData = sleepData?.reduce((acc: Record<string, any>, item) => {
    const date = item.date;
    if (!acc[date]) {
      acc[date] = { date, hours: 0, count: 0 };
    }
    acc[date].hours += item.duration_hours;
    acc[date].count += item.count;
    return acc;
  }, {});

  const chartData = Object.values(groupedData || {})
    .sort((a: any, b: any) => a.date.localeCompare(b.date))
    .slice(-21)
    .map((item: any) => ({
      date: item.date,
      display: format(new Date(item.date), 'MM/dd'),
      hours: Math.round(item.hours * 10) / 10,
      quality: item.hours >= 7 ? 'good' : item.hours >= 5 ? 'fair' : 'poor',
    }));

  const avgSleep = chartData.length > 0
    ? Math.round((chartData.reduce((sum, d) => sum + d.hours, 0) / chartData.length) * 10) / 10
    : 0;

  const goodSleepDays = chartData.filter(d => d.hours >= 7).length;
  const maxSleep = chartData.length > 0 ? Math.max(...chartData.map(d => d.hours)) : 0;

  const getBarColor = (quality: string) => {
    switch (quality) {
      case 'good': return '#6366f1';
      case 'fair': return '#f59e0b';
      default: return '#ef4444';
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Sleep Analysis</h2>
        <p>Your sleep patterns and duration trends</p>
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
        <div className="stat-card sleep">
          <div className="stat-card-icon">😴</div>
          <h3>Average Sleep</h3>
          <div className="value">{avgSleep}<span className="unit">hrs</span></div>
          <div className="sub">Per night</div>
        </div>
        <div className="stat-card sleep">
          <div className="stat-card-icon">⭐</div>
          <h3>Best Night</h3>
          <div className="value">{maxSleep}<span className="unit">hrs</span></div>
          <div className="sub">Longest sleep session</div>
        </div>
        <div className="stat-card sleep">
          <div className="stat-card-icon">✅</div>
          <h3>Good Sleep Days</h3>
          <div className="value">{goodSleepDays}</div>
          <div className="sub">7+ hours ({chartData.length > 0 ? Math.round(goodSleepDays / chartData.length * 100) : 0}%)</div>
        </div>
        <div className="stat-card sleep">
          <div className="stat-card-icon">📊</div>
          <h3>Nights Tracked</h3>
          <div className="value">{chartData.length}</div>
          <div className="sub">In selected period</div>
        </div>
      </div>

      <div className="chart-container">
        <h3>Sleep Duration History</h3>
        {isLoading ? (
          <div className="loading">Loading...</div>
        ) : chartData.length === 0 ? (
          <div className="empty-state">
            <p>No sleep data available for this period</p>
          </div>
        ) : (
          <>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="display"
                    tick={{ fontSize: 12, fill: '#94a3b8' }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#94a3b8' }}
                    domain={[0, 'auto']}
                    tickFormatter={(v) => `${v}h`}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                    }}
                    labelFormatter={(label) => `Date: ${label}`}
                    formatter={(value: number) => [`${value} hours`, 'Sleep']}
                  />
                  <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getBarColor(entry.quality)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="legend">
              <div className="legend-item">
                <div className="legend-dot" style={{ background: '#6366f1' }} />
                <span>Good (7+ hrs)</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot" style={{ background: '#f59e0b' }} />
                <span>Fair (5-7 hrs)</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot" style={{ background: '#ef4444' }} />
                <span>Poor (&lt;5 hrs)</span>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="two-col">
        <div className="chart-container">
          <h3>Sleep Quality Distribution</h3>
          {chartData.length === 0 ? (
            <div className="empty-state"><p>No data</p></div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', height: 200, marginTop: 20 }}>
              {[
                { label: 'Good', count: chartData.filter(d => d.quality === 'good').length, color: '#6366f1' },
                { label: 'Fair', count: chartData.filter(d => d.quality === 'fair').length, color: '#f59e0b' },
                { label: 'Poor', count: chartData.filter(d => d.quality === 'poor').length, color: '#ef4444' },
              ].map((item) => {
                const pct = chartData.length > 0 ? Math.round(item.count / chartData.length * 100) : 0;
                return (
                  <div key={item.label} style={{ textAlign: 'center' }}>
                    <div
                      style={{
                        width: 100,
                        height: 100,
                        borderRadius: '50%',
                        background: `conic-gradient(${item.color} 0% ${pct}%, #e2e8f0 ${pct}% 100%)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 12,
                      }}
                    >
                      <div style={{
                        width: 70,
                        height: 70,
                        borderRadius: '50%',
                        background: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20,
                        fontWeight: 600,
                        color: item.color,
                      }}>
                        {pct}%
                      </div>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{item.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.count} nights</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="chart-container">
          <h3>Sleep Insights</h3>
          <div style={{ marginTop: 20 }}>
            {[
              { icon: '💡', text: 'Adults need 7-9 hours of sleep per night for optimal health' },
              { icon: '🏃', text: 'Regular exercise can improve sleep quality, but avoid intense workouts close to bedtime' },
              { icon: '📱', text: 'Blue light from screens can disrupt melatonin production and sleep quality' },
              { icon: '☕', text: 'Caffeine has a half-life of 5-6 hours - avoid after 2pm for better sleep' },
            ].map((insight, i) => (
              <div key={i} style={{
                display: 'flex',
                gap: 14,
                padding: '14px 0',
                borderBottom: i < 3 ? '1px solid var(--border)' : 'none',
              }}>
                <span style={{ fontSize: 20 }}>{insight.icon}</span>
                <span style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{insight.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
