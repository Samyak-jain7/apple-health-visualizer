import { Routes, Route, Link, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import HeartRatePage from './pages/HeartRatePage';
import HRVPage from './pages/HRVPage';
import SleepPage from './pages/SleepPage';
import WorkoutsPage from './pages/WorkoutsPage';

function App() {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>HealthViz</h1>
          <span>Apple Health Analytics</span>
        </div>
        <nav className="nav">
          <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>
            <span className="nav-icon">📊</span>
            <span>Dashboard</span>
          </Link>
          <Link to="/heart-rate" className={`nav-link ${isActive('/heart-rate') ? 'active' : ''}`}>
            <span className="nav-icon">❤️</span>
            <span>Heart Rate</span>
          </Link>
          <Link to="/hrv" className={`nav-link ${isActive('/hrv') ? 'active' : ''}`}>
            <span className="nav-icon">📈</span>
            <span>HRV</span>
          </Link>
          <Link to="/sleep" className={`nav-link ${isActive('/sleep') ? 'active' : ''}`}>
            <span className="nav-icon">😴</span>
            <span>Sleep</span>
          </Link>
          <Link to="/workouts" className={`nav-link ${isActive('/workouts') ? 'active' : ''}`}>
            <span className="nav-icon">🏃</span>
            <span>Workouts</span>
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/heart-rate" element={<HeartRatePage />} />
          <Route path="/hrv" element={<HRVPage />} />
          <Route path="/sleep" element={<SleepPage />} />
          <Route path="/workouts" element={<WorkoutsPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
