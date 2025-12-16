
import React, { useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';

export default function TrajectoryLine({ origin, velocity, visible, points }) {
    const calculatedPoints = useMemo(() => {
        // If external points provided, use them
        if (points) return points;

        if (!visible || !origin || !velocity) return [];

        // Simple projectile physics simulation for the line
        const pts = [];
        const simPos = origin.clone();
        const simVel = velocity.clone();
        const dt = 0.05;
        const gravity = 9.8;

        for (let i = 0; i < 30; i++) {
            pts.push([simPos.x, simPos.y, simPos.z]); // Array format
            simPos.add(simVel.clone().multiplyScalar(dt));
            simVel.y -= gravity * dt;

            if (simPos.y < 0) break;
        }
        return pts;
    }, [origin, velocity, visible, points]);

    // Check if we have valid points (either passed or calculated)
    if ((!points && !visible) || calculatedPoints.length < 2) return null;

    return (
        <Line
            points={calculatedPoints}
            color="#f1c40f"
            lineWidth={3}
        />
    );
}
