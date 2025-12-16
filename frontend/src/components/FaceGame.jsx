import React, { useEffect, useState } from 'react';

const FaceGame = ({ shotData }) => {
    const [score, setScore] = useState(null);
    const [impact, setImpact] = useState({ x: 0, y: 0 });
    const [show, setShow] = useState(false);

    useEffect(() => {
        if (!shotData) return;

        const club = shotData.ClubData || {};

        // Check for Impact Data (ProTee usually sends ImpactHorizontal/Vertical in mm)
        // Fallback to 0 if missing (or maybe show error?)
        // Let's assume 0 is center if missing for now, or check keys.
        const hasImpact = club.hasOwnProperty('ImpactHorizontal') || club.hasOwnProperty('ImpactVertical');

        // Check for Impact Data (Keys found: HorizontalFaceImpact, VerticalFaceImpact)
        // Values seen: H=0.43, V=0.011. Units unclear (maybe cm or inches?).
        const rawX = club.HorizontalFaceImpact || 0;
        const rawY = club.VerticalFaceImpact || 0;

        console.log(`[FaceGame] Impact Raw: X=${rawX}, Y=${rawY}`);

        setImpact({ x: rawX, y: rawY });

        // Calculate Score (0-100)
        // Distance from center (0,0)
        const dist = Math.sqrt(rawX * rawX + rawY * rawY);

        // SCALING:
        // If unit is Inches: 0.5 inch off center is decent. 1 inch is bad.
        // Score = 100 - (dist * scalar).
        // If dist is 0.5, we want ~80-90 points. 100 - (0.5 * 20) = 90.
        // If dist is 1.0, we want ~50 points. 100 - (1.0 * 50) = 50.
        // Let's try scalar 40 for now. (1.0 offset = 60 points).
        const calculatedScore = Math.max(0, Math.round(100 - (dist * 40)));
        // Multiplier 2.5 means 40mm off center = 0 points.

        setScore(calculatedScore);
        setShow(true);

        // Hide after 5 seconds
        const timer = setTimeout(() => setShow(false), 5000);
        return () => clearTimeout(timer);
    }, [shotData]);

    if (!show) return null;

    return (
        <div style={{
            position: 'absolute',
            top: '50%',
            left: '20px',
            transform: 'translateY(-50%)',
            width: '200px',
            height: '300px',
            background: 'rgba(20, 20, 30, 0.9)',
            border: '2px solid #444',
            borderRadius: '15px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            color: 'white',
            fontFamily: 'monospace',
            zIndex: 100,
            padding: '10px'
        }}>
            <h3 style={{ color: '#f1c40f', margin: '5px 0' }}>FACE IMPACT</h3>

            {/* Club Face Graphic */}
            <div style={{
                width: '180px',
                height: '100px',
                border: '3px solid #666',
                borderRadius: '20px 20px 50px 20px', // Roughly club shape
                position: 'relative',
                background: '#222',
                marginTop: '20px',
                overflow: 'hidden'
            }}>
                {/* Grooves */}
                {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} style={{
                        position: 'absolute',
                        top: `${20 + i * 12}px`,
                        left: '10px',
                        right: '10px',
                        height: '1px',
                        background: '#444'
                    }} />
                ))}

                {/* Center Marker */}
                <div style={{
                    position: 'absolute',
                    top: '50%', left: '50%',
                    width: '4px', height: '4px',
                    background: '#888',
                    transform: 'translate(-50%, -50%)',
                    borderRadius: '50%'
                }} />

                {/* Impact Point */}
                <div style={{
                    position: 'absolute',
                    top: '50%', left: '50%',
                    width: '12px', height: '12px',
                    background: score === 100 ? '#00ff00' : (score > 80 ? '#f1c40f' : '#e74c3c'),
                    borderRadius: '50%',
                    transform: `translate(calc(-50% + ${impact.x * 2}px), calc(-50% - ${impact.y * 2}px))`, // Flip Y? Usually +Y is up on face. Script flip might be needed depending on SDK.
                    boxShadow: '0 0 10px white',
                    transition: 'all 0.5s ease-out'
                }} />
            </div>

            {/* Metrics */}
            <div style={{ marginTop: '20px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.8rem', color: '#aaa' }}>OFFSET</div>
                <div>H: {impact.x.toFixed(1)}mm</div>
                <div>V: {impact.y.toFixed(1)}mm</div>
            </div>

            {/* Score */}
            <div style={{
                marginTop: 'auto',
                fontSize: '3rem',
                fontWeight: 'bold',
                color: score === 100 ? '#00ff00' : 'white',
                textShadow: '0 0 10px rgba(255,255,255,0.2)'
            }}>
                {score}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#888' }}>POINTS</div>

        </div>
    );
};

export default FaceGame;
