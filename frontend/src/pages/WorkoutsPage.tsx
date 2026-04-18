import { useQuery } from '@tanstack/react-query';
import { healthApi } from '../services/api';
import { format } from 'date-fns';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import { useEffect, useState } from 'react';
import L from 'leaflet';

function RouteLayer({ route }: { route: { coordinates: number[][] } | null }) {
  const map = useMap();

  useEffect(() => {
    if (route?.coordinates && route.coordinates.length > 0) {
      const bounds = L.latLngBounds(route.coordinates.map(([lat, lon]) => [lat, lon] as [number, number]));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [route, map]);

  if (!route?.coordinates || route.coordinates.length === 0) {
    return null;
  }

  const positions: LatLngExpression[] = route.coordinates.map(([lat, lon]) => [lat, lon] as [number, number]);

  return (
    <>
      <Polyline positions={positions} color="#f59e0b" weight={4} opacity={0.8} />
      <Marker position={positions[0]}>
        <Popup>
          <div style={{ fontFamily: 'Inter, sans-serif' }}>
            <strong>Start</strong>
          </div>
        </Popup>
      </Marker>
      <Marker position={positions[positions.length - 1]}>
        <Popup>
          <div style={{ fontFamily: 'Inter, sans-serif' }}>
            <strong>Finish</strong>
          </div>
        </Popup>
      </Marker>
    </>
  );
}

export default function WorkoutsPage() {
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<number | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<{ coordinates: number[][] } | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([12.9387, 77.6968]);

  const { data: workoutsData, isLoading } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => healthApi.getWorkouts(undefined, undefined, 100, 0),
  });

  const { data: routeData } = useQuery({
    queryKey: ['workoutRoute', selectedWorkoutId],
    queryFn: () => selectedWorkoutId ? healthApi.getWorkoutRoute(selectedWorkoutId) : null,
    enabled: !!selectedWorkoutId,
  });

  useEffect(() => {
    const geojson = routeData?.geojson;
    if (geojson && (geojson as any).type === 'Feature' && (geojson as any).geometry) {
      const geometry = (geojson as any).geometry;
      if (geometry.type === 'LineString' && Array.isArray(geometry.coordinates)) {
        const coords = geometry.coordinates as [number, number][];
        setSelectedRoute({ coordinates: coords });
        if (coords.length > 0) {
          setMapCenter([coords[0][1], coords[0][0]]);
        }
      }
    }
  }, [routeData]);

  const formatDuration = (minutes: number | null) => {
    if (!minutes) return '--';
    const hrs = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  };

  const formatDistance = (meters: number | null) => {
    if (!meters) return '--';
    return `${(meters / 1000).toFixed(2)} km`;
  };

  const formatWorkoutType = (type: string | null) => {
    if (!type) return 'Workout';
    return type.replace('HKWorkoutActivityType', '').replace(/([A-Z])/g, ' $1').trim();
  };

  const totalDistance = workoutsData?.reduce((sum, w) => sum + (w.total_distance || 0), 0) || 0;
  const totalDuration = workoutsData?.reduce((sum, w) => sum + (w.duration || 0), 0) || 0;

  return (
    <div>
      <div className="page-header">
        <h2>Workouts</h2>
        <p>Your workout history with GPS routes</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card workout">
          <div className="stat-card-icon">🏋️</div>
          <h3>Total Workouts</h3>
          <div className="value">{workoutsData?.length || 0}</div>
          <div className="sub">In history</div>
        </div>
        <div className="stat-card workout">
          <div className="stat-card-icon">📍</div>
          <h3>Total Distance</h3>
          <div className="value">{(totalDistance / 1000).toFixed(1)}<span className="unit">km</span></div>
          <div className="sub">All workouts combined</div>
        </div>
        <div className="stat-card workout">
          <div className="stat-card-icon">⏱️</div>
          <h3>Total Duration</h3>
          <div className="value">{Math.round(totalDuration / 60)}<span className="unit">hrs</span></div>
          <div className="sub">Time spent exercising</div>
        </div>
        <div className="stat-card workout">
          <div className="stat-card-icon">🗺️</div>
          <h3>With GPS</h3>
          <div className="value">{selectedWorkoutId ? '1' : '0'}</div>
          <div className="sub">Route displayed</div>
        </div>
      </div>

      {isLoading ? (
        <div className="loading">Loading workouts...</div>
      ) : (
        <>
          <div className="map-container">
            <MapContainer
              center={mapCenter}
              zoom={13}
              scrollWheelZoom
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <RouteLayer route={selectedRoute} />
            </MapContainer>
          </div>

          <div className="chart-container">
            <h3>Recent Workouts</h3>
            <div className="workout-list" style={{ marginTop: 20 }}>
              {workoutsData?.slice(0, 20).map((workout) => (
                <div
                  key={workout.id}
                  className={`workout-item ${selectedWorkoutId === workout.id ? 'selected' : ''}`}
                  onClick={() => setSelectedWorkoutId(workout.id)}
                >
                  <div className="workout-info">
                    <h4>{formatWorkoutType(workout.workout_type)}</h4>
                    <p>{format(new Date(workout.start_date), 'MMM dd, yyyy • HH:mm')}</p>
                  </div>
                  <div className="workout-stats">
                    <div className="duration">{formatDuration(workout.duration)}</div>
                    <div className="distance">{formatDistance(workout.total_distance)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
