
import React from 'react';

export default function Scoreboard({ lastShot }) {
    if (!lastShot) return null;

    const { Speed, TotalSpin, VLA, HLA } = lastShot.BallData;

    return (
        <div style={{
            position: 'absolute',
            bottom: 40,
            right: 40,
            background: 'rgba(0, 0, 0, 0.8)',
            padding: '20px',
            borderRadius: '8px',
            borderLeft: '4px solid #e74c3c',
            color: 'white',
            fontFamily: 'sans-serif',
            minWidth: '200px',
            backdropFilter: 'blur(5px)'
        }}>
            <h3 style={{ margin: '0 0 10px 0', borderBottom: '1px solid #444', paddingBottom: '5px' }}>SHOT DATA</h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                    <div style={{ fontSize: '12px', color: '#888' }}>SPEED (MPH)</div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{Speed.toFixed(1)}</div>
                </div>

                <div>
                    <div style={{ fontSize: '12px', color: '#888' }}>SPIN (RPM)</div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{Math.round(TotalSpin)}</div>
                </div>

                <div>
                    <div style={{ fontSize: '12px', color: '#888' }}>LAUNCH (DEG)</div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{VLA.toFixed(1)}°</div>
                </div>

                <div>
                    <div style={{ fontSize: '12px', color: '#888' }}>HLA (DEG)</div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{HLA.toFixed(1)}°</div>
                </div>
            </div>
        </div>
    );
}
