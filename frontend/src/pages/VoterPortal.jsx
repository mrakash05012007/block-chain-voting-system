import { useState } from 'react';
import { registerVoter, getVoterByEpic } from '../services/api';
import VoterSlip from '../components/VoterSlip';

function VoterPortal() {
    const [activeTab, setActiveTab] = useState('register');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [voterResult, setVoterResult] = useState(null);

    // Registration form state
    const [form, setForm] = useState({
        name: '', epicNumber: '', aadhaar: '', age: '', gender: 'Male',
        lat: '', lng: '', city: '', district: '', state: 'Tamil Nadu',
        isDisabled: false, isElderly: false, isRural: false
    });

    // Lookup state
    const [lookupEpic, setLookupEpic] = useState('');

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);
        try {
            const data = {
                name: form.name,
                epicNumber: form.epicNumber,
                aadhaar: form.aadhaar,
                age: parseInt(form.age),
                gender: form.gender,
                address: { city: form.city, district: form.district, state: form.state },
                location: { lat: parseFloat(form.lat), lng: parseFloat(form.lng) },
                isDisabled: form.isDisabled,
                isElderly: form.isElderly,
                isRural: form.isRural
            };
            const res = await registerVoter(data);
            setMessage({ type: 'success', text: `✅ Voter registered successfully! EPIC: ${res.data.voter.epicNumber}` });
            setVoterResult(res.data);
        } catch (err) {
            setMessage({ type: 'error', text: `❌ ${err.message}` });
        }
        setLoading(false);
    };

    const handleLookup = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);
        setVoterResult(null);
        try {
            const res = await getVoterByEpic(lookupEpic);
            setVoterResult(res.data);
            setMessage({ type: 'success', text: `Found voter: ${res.data.voter.name}` });
        } catch (err) {
            setMessage({ type: 'error', text: `❌ ${err.message}` });
        }
        setLoading(false);
    };

    return (
        <div className="page">
            <div className="container">
                <div className="page-header">
                    <h1>🗳️ Voter Portal</h1>
                    <p>Register, look up your booth assignment, or download your voter slip</p>
                </div>

                {/* Tabs */}
                <div className="tabs" style={{ maxWidth: 500, margin: '0 auto 2rem' }}>
                    <button className={`tab ${activeTab === 'register' ? 'active' : ''}`} onClick={() => { setActiveTab('register'); setMessage(null); setVoterResult(null); }}>Register</button>
                    <button className={`tab ${activeTab === 'lookup' ? 'active' : ''}`} onClick={() => { setActiveTab('lookup'); setMessage(null); setVoterResult(null); }}>Look Up</button>
                    <button className={`tab ${activeTab === 'slip' ? 'active' : ''}`} onClick={() => { setActiveTab('slip'); setMessage(null); }}>Voter Slip</button>
                </div>

                {/* Messages */}
                {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

                {/* Registration Tab */}
                {activeTab === 'register' && (
                    <div className="card fade-in" style={{ maxWidth: 700, margin: '0 auto' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>📝 Register New Voter</h3>
                        <form onSubmit={handleRegister}>
                            <div className="form-group">
                                <label>Full Name</label>
                                <input name="name" value={form.name} onChange={handleChange} placeholder="Enter full name" required />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>EPIC Number</label>
                                    <input name="epicNumber" value={form.epicNumber} onChange={handleChange} placeholder="e.g. ABC1234567" required pattern="[A-Za-z]{3}[0-9]{7}" />
                                </div>
                                <div className="form-group">
                                    <label>Aadhaar Number</label>
                                    <input name="aadhaar" value={form.aadhaar} onChange={handleChange} placeholder="12-digit Aadhaar" required pattern="[0-9]{12}" />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Age</label>
                                    <input name="age" type="number" min="18" max="150" value={form.age} onChange={handleChange} required />
                                </div>
                                <div className="form-group">
                                    <label>Gender</label>
                                    <select name="gender" value={form.gender} onChange={handleChange}>
                                        <option>Male</option><option>Female</option><option>Other</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Latitude</label>
                                    <input name="lat" type="number" step="any" value={form.lat} onChange={handleChange} placeholder="e.g. 13.0827" required />
                                </div>
                                <div className="form-group">
                                    <label>Longitude</label>
                                    <input name="lng" type="number" step="any" value={form.lng} onChange={handleChange} placeholder="e.g. 80.2707" required />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>City</label>
                                    <input name="city" value={form.city} onChange={handleChange} placeholder="City" />
                                </div>
                                <div className="form-group">
                                    <label>District</label>
                                    <input name="district" value={form.district} onChange={handleChange} placeholder="District" />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Accessibility</label>
                                <div className="checkbox-group">
                                    <label><input type="checkbox" name="isDisabled" checked={form.isDisabled} onChange={handleChange} /> Physically Disabled</label>
                                    <label><input type="checkbox" name="isElderly" checked={form.isElderly} onChange={handleChange} /> Elderly (65+)</label>
                                    <label><input type="checkbox" name="isRural" checked={form.isRural} onChange={handleChange} /> Rural Area</label>
                                </div>
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
                                {loading ? <><span className="loader" /> Registering...</> : '🗳️ Register Voter'}
                            </button>
                        </form>
                    </div>
                )}

                {/* Lookup Tab */}
                {activeTab === 'lookup' && (
                    <div className="card fade-in" style={{ maxWidth: 500, margin: '0 auto' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>🔍 Look Up Booth Assignment</h3>
                        <form onSubmit={handleLookup}>
                            <div className="form-group">
                                <label>EPIC Number</label>
                                <input value={lookupEpic} onChange={(e) => setLookupEpic(e.target.value)} placeholder="Enter your EPIC number" required />
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                                {loading ? <><span className="loader" /> Searching...</> : '🔍 Find My Booth'}
                            </button>
                        </form>
                    </div>
                )}

                {/* Voter Slip Tab / Results */}
                {(activeTab === 'slip' || voterResult) && voterResult && (
                    <div className="fade-in" style={{ marginTop: '2rem' }}>
                        <VoterSlip
                            voter={voterResult.voter}
                            booth={voterResult.booth || voterResult.allocation}
                            routeUrl={voterResult.routeUrl}
                        />
                    </div>
                )}

                {activeTab === 'slip' && !voterResult && (
                    <div className="card" style={{ maxWidth: 500, margin: '0 auto', textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-secondary)' }}>Look up a voter first to view their slip.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default VoterPortal;
