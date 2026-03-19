import { useState } from 'react';
import { verifyQR, getVoterByEpic } from '../services/api';

function VerifyQR() {
    const [mode, setMode] = useState('lookup'); // 'lookup' or 'manual'
    const [epic, setEpic] = useState('');
    const [manualData, setManualData] = useState({ epic: '', booth: '', hash: '' });
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    const handleLookup = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);
        setResult(null);
        try {
            const res = await getVoterByEpic(epic);
            if (res.data.voter?.qrCode) {
                setResult(res.data);
                setMessage({ type: 'success', text: `Found QR code for voter: ${res.data.voter.name}` });
            } else {
                setMessage({ type: 'error', text: 'No QR code found. Voter may not be allocated yet.' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: `❌ ${err.message}` });
        }
        setLoading(false);
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);
        try {
            const res = await verifyQR(manualData);
            if (res.verified) {
                setMessage({ type: 'success', text: `✅ VERIFIED! Voter ${res.data.voterName} is valid at booth ${res.data.booth}.` });
                setResult(res.data);
            } else {
                setMessage({ type: 'error', text: '❌ Verification failed!' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: `❌ ${err.message}` });
        }
        setLoading(false);
    };

    return (
        <div className="page">
            <div className="container">
                <div className="page-header">
                    <h1>🔍 QR Verification</h1>
                    <p>Verify voter allocation using QR code or EPIC number</p>
                </div>

                {/* Tabs */}
                <div className="tabs" style={{ maxWidth: 400, margin: '0 auto 2rem' }}>
                    <button className={`tab ${mode === 'lookup' ? 'active' : ''}`} onClick={() => { setMode('lookup'); setMessage(null); setResult(null); }}>
                        QR Lookup
                    </button>
                    <button className={`tab ${mode === 'manual' ? 'active' : ''}`} onClick={() => { setMode('manual'); setMessage(null); setResult(null); }}>
                        Manual Verify
                    </button>
                </div>

                {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

                {/* QR Lookup */}
                {mode === 'lookup' && (
                    <div className="card fade-in" style={{ maxWidth: 500, margin: '0 auto' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>📱 View Voter QR Code</h3>
                        <form onSubmit={handleLookup}>
                            <div className="form-group">
                                <label>EPIC Number</label>
                                <input value={epic} onChange={(e) => setEpic(e.target.value)} placeholder="Enter EPIC number" required />
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                                {loading ? <><span className="loader" /> Searching...</> : '🔍 Find QR Code'}
                            </button>
                        </form>

                        {result?.voter?.qrCode && (
                            <div className="qr-container" style={{ marginTop: '2rem' }}>
                                <img src={result.voter.qrCode} alt="Voter QR" style={{ width: 200, height: 200, borderRadius: 12 }} />
                                <p style={{ fontWeight: 600 }}>{result.voter.name}</p>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>EPIC: {result.voter.epicNumber}</p>
                                {result.booth && (
                                    <p style={{ color: 'var(--accent-green)', fontSize: '0.9rem' }}>
                                        📍 Booth: {result.booth.boothId} — {result.booth.name}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Manual Verification */}
                {mode === 'manual' && (
                    <div className="card fade-in" style={{ maxWidth: 500, margin: '0 auto' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>🔐 Manual QR Verification</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                            Enter the data decoded from a voter's QR code to verify against the blockchain.
                        </p>
                        <form onSubmit={handleVerify}>
                            <div className="form-group">
                                <label>EPIC Number</label>
                                <input value={manualData.epic} onChange={(e) => setManualData(d => ({ ...d, epic: e.target.value }))} placeholder="e.g. ABC1234567" required />
                            </div>
                            <div className="form-group">
                                <label>Booth ID</label>
                                <input value={manualData.booth} onChange={(e) => setManualData(d => ({ ...d, booth: e.target.value }))} placeholder="e.g. BTH001" required />
                            </div>
                            <div className="form-group">
                                <label>Hash (first 16 chars)</label>
                                <input value={manualData.hash} onChange={(e) => setManualData(d => ({ ...d, hash: e.target.value }))} placeholder="Blockchain hash from QR" required />
                            </div>
                            <button type="submit" className="btn btn-success" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                                {loading ? <><span className="loader" /> Verifying...</> : '✅ Verify Against Blockchain'}
                            </button>
                        </form>

                        {result?.voterName && mode === 'manual' && (
                            <div className="alert alert-success" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✅</div>
                                <div><strong>{result.voterName}</strong></div>
                                <div style={{ fontSize: '0.85rem' }}>Verified at {result.booth} on {new Date(result.verifiedAt).toLocaleString()}</div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default VerifyQR;
