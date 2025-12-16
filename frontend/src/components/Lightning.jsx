import React, { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const Lightning = () => {
    const lightRef = useRef();
    const boltRef = useRef();

    const [flash, setFlash] = useState(false);
    const [boltPath, setBoltPath] = useState([]);

    // Timer state references
    const timer = useRef(Math.random() * 5 + 3); // Initial wait
    const flashDuration = useRef(0);

    const generateBolt = () => {
        // Create a jagged path from sky to ground
        const start = new THREE.Vector3((Math.random() - 0.5) * 100, 40, (Math.random() - 0.5) * 50 - 40);
        const end = new THREE.Vector3(start.x + (Math.random() - 0.5) * 20, 0, start.z + (Math.random() - 0.5) * 20);

        const path = [];
        let curr = start.clone();
        const segments = 8;
        const step = start.y / segments;

        path.push(curr.clone());

        for (let i = 0; i < segments; i++) {
            curr.y -= step;
            curr.x += (Math.random() - 0.5) * 5;
            curr.z += (Math.random() - 0.5) * 5;
            path.push(curr.clone());
        }
        return path;
    };

    useFrame((state, delta) => {
        // Countdown to next strike
        if (timer.current > 0) {
            timer.current -= delta;
            if (timer.current <= 0) {
                // TRIGGER STRIKE
                setFlash(true);
                setBoltPath(generateBolt());
                flashDuration.current = 0.15 + Math.random() * 0.2; // 0.15s - 0.35s flash
            }
        }
        else {
            // During Flash
            flashDuration.current -= delta;

            // Flicker effect
            if (lightRef.current) {
                lightRef.current.intensity = Math.random() > 0.3 ? 5 : 0; // Strobe
            }

            if (flashDuration.current <= 0) {
                // End Flash
                setFlash(false);
                if (lightRef.current) lightRef.current.intensity = 0;
                timer.current = Math.random() * 10 + 5; // Wait 5-15 seconds for next
            }
        }
    });

    // Convert path vectors to Line geometry
    const lineGeo = useMemo(() => {
        if (!flash || boltPath.length === 0) return null;
        return new THREE.BufferGeometry().setFromPoints(boltPath);
    }, [flash, boltPath]);

    return (
        <>
            {/* The Flash Light */}
            <directionalLight
                ref={lightRef}
                position={[0, 50, -20]}
                intensity={0} // Controlled by frame loop
                color="#c2e1ff"
                castShadow={false} // Shadows might be too expensive/flickery
            />
            {/* Ambient burst for scene fill */}
            {flash && <ambientLight intensity={1.5} color="#fff" />}

            {/* The Bolt Visual */}
            {flash && lineGeo && (
                <line geometry={lineGeo}>
                    <lineBasicMaterial color="white" linewidth={3} />
                </line>
            )}

            {/* Thick Glow Mesh for Bolt (Optional for beefiness) */}
            {flash && boltPath.map((pt, i) => {
                if (i === 0) return null;
                const prev = boltPath[i - 1];
                // Render cylinder between points? A bit heavy. Line is fine for now usually.
                return null;
            })}
        </>
    );
};

export default Lightning;
