import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { getAllBooths, getBoothStats } from '../services/api';

// Fix Leaflet default marker issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function BoothMap() {
    const [booths, setBooths] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [boothRes, statsRes] = await Promise.all([getAllBooths(), getBoothStats()]);
                setBooths(boothRes.data || []);
                setStats(statsRes);
            } catch (err) {
                console.error('Failed to load booth data:', err);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    // Center of Tamil Nadu
    const center = [11.1271, 78.6569];

    const getStatusColor = (booth) => {
        const pct = (booth.currentLoad / booth.capacity) * 100;
        if (pct >= 90) return '#ef4444';
        if (pct >= 70) return '#f59e0b';
        if (pct >= 40) return '#3b82f6';
        return '#10b981';
    };

    return (
        <div className="page">
            <div className="container">
                <div className="page-header">
                    <h1>🗺️ Booth Map</h1>
                    <p>View all polling booths with real-time capacity and accessibility info</p>
                </div>

                {/* Overview Stats */}
                {stats?.overview && (
                    <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
                        <div className="card stat-card">
                            <div className="card-header"><div className="card-icon blue">🏛️</div><h3>Total Booths</h3></div>
                            <div className="card-value">{stats.overview.totalBooths}</div>
                        </div>
                        <div className="card stat-card">
                            <div className="card-header"><div className="card-icon green">👥</div><h3>Total Capacity</h3></div>
                            <div className="card-value">{stats.overview.totalCapacity?.toLocaleString()}</div>
                        </div>
                        <div className="card stat-card">
                            <div className="card-header"><div className="card-icon amber">📊</div><h3>Avg Turnout</h3></div>
                            <div className="card-value">{stats.overview.averageTurnout}%</div>
                        </div>
                        <div className="card stat-card">
                            <div className="card-header"><div className="card-icon red">⚠️</div><h3>High Load</h3></div>
                            <div className="card-value">{stats.overview.highLoadBooths}</div>
                        </div>
                    </div>
                )}

                {/* Map */}
                <div className="map-container">
                    {loading ? (
                        <div className="loading-overlay" style={{ height: '100%' }}><span className="loader" /> Loading map...</div>
                    ) : (
                        <MapContainer center={center} zoom={7} style={{ height: '100%', width: '100%' }}>
                            <TileLayer
                                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
                            />
                            {booths.map(booth => (
                                <Marker key={booth._id} position={[booth.location.lat, booth.location.lng]}>
                                    <Popup>
                                        <div style={{ fontFamily: 'Inter, sans-serif', minWidth: 200 }}>
                                            <h4 style={{ margin: '0 0 8px', color: '#1e293b' }}>{booth.name}</h4>
                                            <p style={{ margin: '2px 0', fontSize: '0.85rem' }}><strong>ID:</strong> {booth.boothId}</p>
                                            <p style={{ margin: '2px 0', fontSize: '0.85rem' }}><strong>District:</strong> {booth.district}</p>
                                            <p style={{ margin: '2px 0', fontSize: '0.85rem' }}>
                                                <strong>Load:</strong>{' '}
                                                <span style={{ color: getStatusColor(booth), fontWeight: 600 }}>
                                                    {booth.currentLoad}/{booth.capacity}
                                                </span>
                                            </p>
                                            <p style={{ margin: '2px 0', fontSize: '0.85rem' }}>
                                                <strong>Accessible:</strong> {booth.isAccessible ? '✅ Yes' : '❌ No'}
                                            </p>
                                            {booth.facilities && (
                                                <p style={{ margin: '4px 0', fontSize: '0.8rem', color: '#64748b' }}>
                                                    {booth.facilities.ramp ? '🔄 Ramp ' : ''}
                                                    {booth.facilities.wheelchairAccess ? '♿ Wheelchair ' : ''}
                                                    {booth.facilities.drinkingWater ? '💧 Water ' : ''}
                                                    {booth.facilities.shade ? '🏠 Shade' : ''}
                                                </p>
                                            )}
                                        </div>
                                    </Popup>
                                </Marker>
                            ))}
                        </MapContainer>
                    )}
                </div>

                {/* Booth Table */}
                <div className="card" style={{ marginTop: '2rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>📋 All Booths</h3>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Booth ID</th>
                                    <th>Name</th>
                                    <th>District</th>
                                    <th>Capacity</th>
                                    <th>Load</th>
                                    <th>Status</th>
                                    <th>Accessible</th>
                                </tr>
                            </thead>
                            <tbody>
                                {booths.map(booth => {
                                    const pct = ((booth.currentLoad / booth.capacity) * 100).toFixed(0);
                                    const status = pct >= 90 ? 'full' : pct >= 70 ? 'high' : pct >= 40 ? 'moderate' : 'low';
                                    const badgeClass = status === 'full' ? 'error' : status === 'high' ? 'warning' : status === 'moderate' ? 'info' : 'success';
                                    return (
                                        <tr key={booth._id}>
                                            <td><strong>{booth.boothId}</strong></td>
                                            <td>{booth.name}</td>
                                            <td>{booth.district}</td>
                                            <td>{booth.capacity}</td>
                                            <td>{booth.currentLoad} ({pct}%)</td>
                                            <td><span className={`badge badge-${badgeClass}`}>{status}</span></td>
                                            <td>{booth.isAccessible ? '✅' : '❌'}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default BoothMap;
