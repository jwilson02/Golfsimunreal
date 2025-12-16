import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const Rain = ({ count = 3000 }) => {
    const points = useRef();

    // Create rain particles with physics data
    const { positions, speeds } = useMemo(() => {
        const pos = new Float32Array(count * 3);
        const spd = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            // Positions
            const x = (Math.random() - 0.5) * 100; // Wide area X
            const y = Math.random() * 50;          // High start Y
            const z = (Math.random() - 0.5) * 60 - 20; // Depth Z (cover cars mostly)

            pos[i * 3] = x;
            pos[i * 3 + 1] = y;
            pos[i * 3 + 2] = z;

            // Speeds: Vary between 20 and 30 units/sec
            spd[i] = 20 + Math.random() * 10;
        }
        return { positions: pos, speeds: spd };
    }, [count]);

    useFrame((state, delta) => {
        if (!points.current) return;

        // Animate positions
        const posAttribute = points.current.geometry.attributes.position;
        const currentPositions = posAttribute.array;

        for (let i = 0; i < count; i++) {
            // Drop Down Y based on individual speed
            currentPositions[i * 3 + 1] -= speeds[i] * delta;

            // Reset if below ground
            if (currentPositions[i * 3 + 1] < 0) {
                // Reset to top with randomness to break up waves
                currentPositions[i * 3 + 1] = 50 + Math.random() * 10;

                // Optional: Jitter X/Z slightly so they don't fall in static lines
                currentPositions[i * 3] += (Math.random() - 0.5) * 0.1;
            }
        }
        posAttribute.needsUpdate = true;
    });

    return (
        <points ref={points}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={positions.length / 3}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            {/* Light Blue / Grey, Transparent for "Light Rain" look */}
            <pointsMaterial
                size={0.15}
                color="#aaddff"
                transparent
                opacity={0.6}
                sizeAttenuation={true}
            />
        </points>
    );
};

export default Rain;
