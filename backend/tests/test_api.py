import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import init_db, get_db
import os

@pytest.fixture(scope="module")
def test_db():
    """Create a test database."""
    test_db_path = "/tmp/test_health.db"
    if os.path.exists(test_db_path):
        os.remove(test_db_path)

    original_db_path = os.environ.get("DB_PATH")
    os.environ["DB_PATH"] = test_db_path

    init_db()

    yield test_db_path

    if original_db_path:
        os.environ["DB_PATH"] = original_db_path
    else:
        del os.environ["DB_PATH"]

    if os.path.exists(test_db_path):
        os.remove(test_db_path)


@pytest.fixture
def client():
    return TestClient(app)


class TestHealthEndpoints:
    def test_health_check(self, client):
        """Test the health check endpoint."""
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        assert response.json() == {"status": "healthy"}

    def test_stats_endpoint(self, client):
        """Test the stats endpoint returns expected structure."""
        response = client.get("/api/v1/stats")
        assert response.status_code == 200
        data = response.json()
        assert "heart_rate_records" in data
        assert "hrv_records" in data
        assert "sleep_records" in data
        assert "workouts" in data


class TestHeartRateEndpoints:
    def test_heartrate_summary_with_date_range(self, client):
        """Test heart rate summary returns data for date range."""
        response = client.get("/api/v1/heartrate/summary", params={
            "start": "2024-01-01",
            "end": "2024-12-31"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    def test_heartrate_summary_without_dates_fails(self, client):
        """Test heart rate summary requires date parameters."""
        response = client.get("/api/v1/heartrate/summary")
        assert response.status_code == 422

    def test_heartrate_trend_endpoint(self, client):
        """Test heart rate trend returns data."""
        response = client.get("/api/v1/heartrate/trend", params={
            "start": "2024-01-01",
            "end": "2024-01-31"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    def test_heartrate_zones_endpoint(self, client):
        """Test heart rate zones returns zone distribution."""
        response = client.get("/api/v1/heartrate/zones", params={
            "start": "2024-01-01",
            "end": "2024-12-31"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestHRVEndpoints:
    def test_hrv_summary_endpoint(self, client):
        """Test HRV summary returns data."""
        response = client.get("/api/v1/hrv/summary", params={
            "start": "2024-01-01",
            "end": "2024-12-31"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    def test_hrv_history_endpoint(self, client):
        """Test HRV history returns paginated data."""
        response = client.get("/api/v1/hrv/history", params={
            "start": "2024-01-01",
            "end": "2024-12-31",
            "limit": 10
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) <= 10


class TestSleepEndpoints:
    def test_sleep_summary_endpoint(self, client):
        """Test sleep summary returns data."""
        response = client.get("/api/v1/sleep/summary", params={
            "start": "2024-01-01",
            "end": "2024-12-31"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    def test_sleep_analysis_endpoint(self, client):
        """Test sleep analysis returns aggregated data."""
        response = client.get("/api/v1/sleep/analysis", params={
            "start": "2024-01-01",
            "end": "2024-12-31"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestWorkoutEndpoints:
    def test_workouts_list_endpoint(self, client):
        """Test workouts list returns data."""
        response = client.get("/api/v1/workouts", params={"limit": 10})
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) <= 10

    def test_workouts_with_date_filter(self, client):
        """Test workouts can be filtered by date."""
        response = client.get("/api/v1/workouts", params={
            "start": "2024-01-01",
            "end": "2024-12-31",
            "limit": 5
        })
        assert response.status_code == 200


class TestAnalyticsEndpoints:
    def test_activity_endpoint(self, client):
        """Test activity analytics returns combined data."""
        response = client.get("/api/v1/analytics/activity", params={
            "start": "2024-01-01",
            "end": "2024-01-31"
        })
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)

    def test_insights_endpoint(self, client):
        """Test insights returns comprehensive health insights."""
        response = client.get("/api/v1/analytics/insights")
        assert response.status_code == 200
        data = response.json()
        assert "heart_rate" in data
        assert "hrv" in data
        assert "workouts" in data
        assert "best_sleep" in data
        # New deep insights
        assert "time_insights" in data
        assert "best_periods" in data

    def test_location_insights_endpoint(self, client):
        """Test location insights returns GPS-based insights."""
        response = client.get("/api/v1/analytics/location-insights")
        assert response.status_code == 200
        data = response.json()
        assert "total_routes" in data
        assert "locations" in data
