import { useInsights } from '../hooks/useHealthData';

export default function Dashboard() {
  const { data: insights, isLoading } = useInsights();

  if (isLoading) {
    return <div className="loading">Loading your health data...</div>;
  }

  const timeInsights = insights?.time_insights;
  const bestPeriods = insights?.best_periods;

  return (
    <div>
      <div className="page-header">
        <h2>Health Dashboard</h2>
        <p>Your Apple Health data overview with insights</p>
      </div>

      <div className="stats-grid stagger-children">
        <div className="stat-card heart">
          <div className="stat-card-icon">❤️</div>
          <h3>Average Heart Rate</h3>
          <div className="value">
            {insights?.heart_rate?.average || '--'}
            <span className="unit">bpm</span>
          </div>
          <div className="sub">Min: {insights?.heart_rate?.min || '--'} / Max: {insights?.heart_rate?.max || '--'}</div>
        </div>

        <div className="stat-card hrv">
          <div className="stat-card-icon">📊</div>
          <h3>HRV Average</h3>
          <div className="value">
            {insights?.hrv?.average || '--'}
            <span className="unit">ms</span>
          </div>
          <div className="sub">Heart Rate Variability</div>
        </div>

        <div className="stat-card workout">
          <div className="stat-card-icon">🏋️</div>
          <h3>Total Workouts</h3>
          <div className="value">
            {insights?.workouts?.total || 0}
          </div>
          <div className="sub">{insights?.workouts?.total_distance_km || 0} km total</div>
        </div>

        <div className="stat-card sleep">
          <div className="stat-card-icon">😴</div>
          <h3>Best Sleep</h3>
          <div className="value">
            {insights?.best_sleep?.hours || '--'}
            <span className="unit">hrs</span>
          </div>
          <div className="sub">{insights?.best_sleep?.date || 'N/A'}</div>
        </div>
      </div>

      <div className="insights-grid stagger-children">
        <div className="insight-card">
          <h4>Best HR Month</h4>
          <div className="insight-value">
            {timeInsights?.lowest_hr_month?.month || '--'}
          </div>
          <div className="insight-detail">
            Avg HR: {timeInsights?.lowest_hr_month?.avg_hr || '--'} bpm
          </div>
        </div>

        <div className="insight-card">
          <h4>Best HRV Month</h4>
          <div className="insight-value">
            {timeInsights?.best_hrv_month?.month || '--'}
          </div>
          <div className="insight-detail">
            Avg HRV: {timeInsights?.best_hrv_month?.avg_hrv || '--'} ms
          </div>
        </div>

        <div className="insight-card highlight">
          <h4>Highest HR Hour</h4>
          <div className="insight-value">
            {timeInsights?.highest_hr_hour?.hour || '--'}:00
          </div>
          <div className="insight-detail">
            Avg: {timeInsights?.highest_hr_hour?.avg_hr || '--'} bpm
          </div>
        </div>

        <div className="insight-card highlight">
          <h4>Lowest HR Hour</h4>
          <div className="insight-value">
            {timeInsights?.lowest_hr_hour?.hour || '--'}:00
          </div>
          <div className="insight-detail">
            Avg: {timeInsights?.lowest_hr_hour?.avg_hr || '--'} bpm
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="chart-container">
          <h3>Heart Rate by Day of Week</h3>
          {timeInsights?.hr_by_day_of_week ? (
            <div className="bar-chart">
              {Object.entries(timeInsights.hr_by_day_of_week).map(([day, avg]) => {
                const values = Object.values(timeInsights.hr_by_day_of_week || {});
                const max = Math.max(...values);
                const height = Math.max(30, ((avg || 0) / max) * 150);
                return (
                  <div key={day} className="bar-item">
                    <div className="bar-value">{Math.round(avg || 0)}</div>
                    <div
                      className="bar"
                      style={{
                        height: height,
                        background: 'linear-gradient(180deg, #00897b 0%, #4db6ac 100%)'
                      }}
                    />
                    <div className="bar-label">{day.slice(0, 3)}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state"><p>No data available</p></div>
          )}
        </div>

        <div className="chart-container">
          <h3>Best HRV Days</h3>
          {bestPeriods?.best_hrv_days && bestPeriods.best_hrv_days.length > 0 ? (
            <div className="rank-list">
              {bestPeriods.best_hrv_days.map((day, i) => (
                <div key={day.date} className="rank-item">
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <span className="rank-badge">#{i + 1}</span>
                    <span className="rank-date">{day.date}</span>
                  </div>
                  <span className="rank-value">{Math.round(day.avg_hrv * 10) / 10} ms</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No HRV data available</p>
            </div>
          )}
        </div>
      </div>

      <div className="chart-container">
        <h3>Lowest Heart Rate Days (Most Relaxed)</h3>
        {bestPeriods?.lowest_hr_days && bestPeriods.lowest_hr_days.length > 0 ? (
          <div className="rank-list">
            {bestPeriods.lowest_hr_days.map((day, i) => (
              <div key={day.date} className="rank-item">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span className="rank-badge">#{i + 1}</span>
                  <span className="rank-date">{day.date}</span>
                </div>
                <span className="rank-value" style={{ color: 'var(--info)' }}>
                  {Math.round(day.avg_hr * 10) / 10} bpm
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No data available</p>
          </div>
        )}
      </div>
    </div>
  );
}
