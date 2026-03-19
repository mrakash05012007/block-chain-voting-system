import { Link } from 'react-router-dom';

function Home() {
    const features = [
        { icon: '🔗', title: 'Blockchain Security', desc: 'Immutable allocation records prevent tampering and duplicate registration.', color: 'var(--accent-purple)' },
        { icon: '🤖', title: 'AI Smart Allocation', desc: 'ML-powered turnout prediction balances booth loads and minimizes travel.', color: 'var(--accent-blue)' },
        { icon: '🗺️', title: 'GIS Mapping', desc: 'Haversine-based distance calculation assigns nearest accessible booth.', color: 'var(--accent-green)' },
        { icon: '📱', title: 'QR Verification', desc: 'Instant check-in at booths with blockchain-verified QR codes.', color: 'var(--accent-cyan)' },
        { icon: '📊', title: 'Real-Time Monitoring', desc: 'Live crowd tracking with dynamic load balancing and alerts.', color: 'var(--accent-amber)' },
        { icon: '♿', title: 'Accessibility First', desc: 'Special guidance for elderly, disabled, and rural voters.', color: 'var(--accent-red)' },
    ];

    return (
        <div className="page">
            {/* Hero */}
            <section className="hero container">
                <h1>Smart Voter Allocation<br />Powered by AI & Blockchain</h1>
                <p>
                    A next-generation system that assigns voters to the nearest accessible booth using
                    artificial intelligence, verifies allocations on an immutable blockchain, and ensures
                    transparent, secure, and efficient elections.
                </p>
                <div className="hero-buttons">
                    <Link to="/voter" className="btn btn-primary">🗳️ Voter Portal</Link>
                    <Link to="/admin" className="btn btn-success">📊 Admin Dashboard</Link>
                    <Link to="/booths" className="btn btn-outline">🗺️ View Booth Map</Link>
                </div>
            </section>

            {/* Features */}
            <section className="container">
                <div className="feature-grid">
                    {features.map((f, i) => (
                        <div key={i} className="card feature-card fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                            <div className="feature-icon" style={{ background: `${f.color}20`, color: f.color }}>
                                {f.icon}
                            </div>
                            <h3 style={{ marginBottom: '0.5rem' }}>{f.title}</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{f.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Stats Banner */}
            <section className="container" style={{ marginTop: '4rem' }}>
                <div className="stats-grid">
                    {[
                        { label: 'Built-in Security', value: '256-bit', icon: '🔒', color: 'purple' },
                        { label: 'Accuracy', value: '99.5%', icon: '🎯', color: 'green' },
                        { label: 'Batch Processing', value: 'Crash-Free', icon: '⚡', color: 'amber' },
                        { label: 'Verification', value: 'Real-Time', icon: '✅', color: 'cyan' },
                    ].map((s, i) => (
                        <div key={i} className="card stat-card fade-in" style={{ animationDelay: `${0.6 + i * 0.1}s` }}>
                            <div className="card-header">
                                <div className={`card-icon ${s.color}`}>{s.icon}</div>
                                <h3>{s.label}</h3>
                            </div>
                            <div className="card-value" style={{ background: 'var(--gradient-primary)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{s.value}</div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}

export default Home;
