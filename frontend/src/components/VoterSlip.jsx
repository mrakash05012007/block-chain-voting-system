import { QRCodeSVG } from 'qrcode.react';

function VoterSlip({ voter, booth, routeUrl }) {
    if (!voter || !booth) return null;

    return (
        <div className="voter-slip fade-in">
            <div className="voter-slip-header">
                <h2>🗳️ Digital Voter Slip</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
                    VoteChain AI — Blockchain Verified
                </p>
            </div>

            <div className="slip-row"><span className="label">Name</span><span className="value">{voter.name}</span></div>
            <div className="slip-row"><span className="label">EPIC Number</span><span className="value">{voter.epicNumber}</span></div>
            <div className="slip-row"><span className="label">Age / Gender</span><span className="value">{voter.age} / {voter.gender}</span></div>
            <div className="slip-row"><span className="label">Status</span><span className={`badge badge-${voter.status === 'allocated' ? 'success' : 'info'}`}>{voter.status}</span></div>

            <div style={{ borderTop: '1px solid var(--border-glass)', margin: '1rem 0', paddingTop: '1rem' }}>
                <div className="slip-row"><span className="label">Booth ID</span><span className="value">{booth.boothId}</span></div>
                <div className="slip-row"><span className="label">Booth Name</span><span className="value">{booth.name}</span></div>
                {booth.address && (
                    <div className="slip-row"><span className="label">Address</span><span className="value">{booth.address.city}, {booth.address.district}</span></div>
                )}
            </div>

            {voter.qrCode && (
                <div className="qr-container" style={{ marginTop: '1rem' }}>
                    <img src={voter.qrCode} alt="Voter QR Code" style={{ width: 160, height: 160, borderRadius: 12 }} />
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Scan at booth for instant verification</p>
                </div>
            )}

            {routeUrl && (
                <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                    <a href={routeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                        📍 Get Directions to Booth
                    </a>
                </div>
            )}
        </div>
    );
}

export default VoterSlip;
