import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { getDashboard, triggerAllocation, getBlockchainStatus } from '../services/api';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

function AdminDashboard() {
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [allocating, setAllocating] = useState(false);
    const [allocResult, setAllocResult] = useState(null);
    const [message, setMessage] = useState(null);

    useEffect(() => { fetchDashboard(); }, []);

    const fetchDashboard = async () => {
        setLoading(true);
        try {
            const res = await getDashboard();
            setDashboard(res.data);
        } catch (err) {
            setMessage({ type: 'error', text: `Failed to load dashboard: ${err.message}` });
        }
        setLoading(false);
    };

    const handleAllocate = async () => {
        setAllocating(true);
        setAllocResult(null);
        try {
            const res = await triggerAllocation();
            setAllocResult(res.summary);
            setMessage({ type: 'success', text: `✅ Allocation complete! ${res.persisted} voters allocated.` });
            fetchDashboard(); // Refresh
        } catch (err) {
            setMessage({ type: 'error', text: `❌ Allocation failed: ${err.message}` });
        }
        setAllocating(false);
    };

    if (loading) {
        return <div className="page"><div className="loading-overlay"><span className="loader" /> Loading dashboard...</div></div>;
    }

    const d = dashboard;
    const statusData = d?.votersByStatus?.map(s => ({ name: s._id || 'Unknown', value: s.count })) || [];
    const turnoutData = d?.turnoutPredictions || [];
    const districtData = d?.boothsByDistrict?.map(b => ({
        name: b._id, booths: b.count, capacity: b.totalCapacity, load: b.totalLoad
    })) || [];

    return (
        <div className="page">
            <div className="container">
                <div className="page-header">
                    <h1>📊 Admin Dashboard</h1>
                    <p>System overview, analytics, and allocation controls</p>
                </div>

                {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

                {/* Overview Stats */}
                <div className="stats-grid">
                    <div className="card stat-card">
                        <div className="card-header"><div className="card-icon blue">👥</div><h3>Total Voters</h3></div>
                        <div className="card-value">{d?.overview?.totalVoters || 0}</div>
                    </div>
                    <div className="card stat-card">
                        <div className="card-header"><div className="card-icon green">🏛️</div><h3>Total Booths</h3></div>
                        <div className="card-value">{d?.overview?.totalBooths || 0}</div>
                    </div>
                    <div className="card stat-card">
                        <div className="card-header"><div className="card-icon purple">✅</div><h3>Allocations</h3></div>
                        <div className="card-value">{d?.overview?.totalAllocations || 0}</div>
                    </div>
                    <div className="card stat-card">
                        <div className="card-header"><div className="card-icon amber">📈</div><h3>Efficiency</h3></div>
                        <div className="card-value">{d?.overview?.allocationEfficiency || 0}%</div>
                    </div>
                    <div className="card stat-card">
                        <div className="card-header"><div className="card-icon cyan">🔗</div><h3>Blockchain Blocks</h3></div>
                        <div className="card-value">{d?.overview?.blockchainBlocks || 0}</div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
                    <button className="btn btn-success" onClick={handleAllocate} disabled={allocating}>
                        {allocating ? <><span className="loader" /> Running AI Allocation...</> : '🤖 Trigger AI Allocation'}
                    </button>
                    <button className="btn btn-outline" onClick={fetchDashboard}>🔄 Refresh</button>
                </div>

                {/* Allocation Result */}
                {allocResult && (
                    <div className="card fade-in" style={{ marginBottom: '2rem' }}>
                        <h3 style={{ marginBottom: '1rem' }}>📋 Allocation Summary</h3>
                        <div className="stats-grid">
                            <div><span style={{ color: 'var(--text-muted)' }}>Total:</span> <strong>{allocResult.total}</strong></div>
                            <div><span style={{ color: 'var(--text-muted)' }}>Processed:</span> <strong style={{ color: 'var(--accent-green)' }}>{allocResult.processed}</strong></div>
                            <div><span style={{ color: 'var(--text-muted)' }}>Failed:</span> <strong style={{ color: 'var(--accent-red)' }}>{allocResult.failed}</strong></div>
                            <div><span style={{ color: 'var(--text-muted)' }}>Success Rate:</span> <strong>{allocResult.successRate}</strong></div>
                        </div>
                    </div>
                )}

                {/* Charts */}
                <div className="charts-grid">
                    {/* Turnout Prediction */}
                    <div className="card chart-card">
                        <h3>📊 Predicted Turnout by Booth</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={turnoutData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="boothId" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                <YAxis tick={{ fill: '#94a3b8' }} />
                                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f1f5f9' }} />
                                <Bar dataKey="predicted" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Predicted %" />
                                <Bar dataKey="currentLoad" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Current Load" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Voter Status Distribution */}
                    <div className="card chart-card">
                        <h3>🗳️ Voter Status Distribution</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie data={statusData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                                    {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f1f5f9' }} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    {/* District Overview */}
                    <div className="card chart-card">
                        <h3>🏙️ District Booth Distribution</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={districtData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                <YAxis tick={{ fill: '#94a3b8' }} />
                                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f1f5f9' }} />
                                <Bar dataKey="capacity" fill="#10b981" radius={[4, 4, 0, 0]} name="Total Capacity" />
                                <Bar dataKey="load" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Current Load" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Blockchain Status */}
                {d?.blockchainStatus && (
                    <div className="card" style={{ marginTop: '2rem' }}>
                        <h3 style={{ marginBottom: '1rem' }}>🔗 Blockchain Status</h3>
                        <div className="stats-grid">
                            <div className="card stat-card">
                                <div className="card-header"><div className="card-icon green">✅</div><h3>Chain Valid</h3></div>
                                <div className="card-value">{d.blockchainStatus.isValid ? 'Yes' : 'No'}</div>
                            </div>
                            <div className="card stat-card">
                                <div className="card-header"><div className="card-icon purple">#</div><h3>Chain Length</h3></div>
                                <div className="card-value">{d.blockchainStatus.length}</div>
                            </div>
                            <div className="card stat-card">
                                <div className="card-header"><div className="card-icon cyan">🔑</div><h3>Latest Hash</h3></div>
                                <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', wordBreak: 'break-all', color: 'var(--text-secondary)' }}>
                                    {d.blockchainStatus.latestBlock?.hash}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default AdminDashboard;
