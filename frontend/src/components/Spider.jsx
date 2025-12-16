import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const Spider = () => {
    const group = useRef();
    const legsRef = useRef([]);

    // State for roaming
    const [target, setTarget] = useState(new THREE.Vector3(0, 3.2, -40)); // Start on top of cars
    const [isIdle, setIsIdle] = useState(false);

    // Boundaries (Top of Car Grid)
    const MIN_X = -25;
    const MAX_X = 25;
    const MIN_Z = -80;
    const MAX_Z = -20;
    const Y_LEVEL = 3.2; // Height of car roof roughly

    // Pick new random target
    const pickTarget = (currentPos) => {
        // Pick a point relatively close to walk to (smooth wandering)
        const range = 15;
        let nextX = currentPos.x + (Math.random() - 0.5) * range;
        let nextZ = currentPos.z + (Math.random() - 0.5) * range;

        // Clamp to grid
        nextX = Math.max(MIN_X, Math.min(MAX_X, nextX));
        nextZ = Math.max(MIN_Z, Math.min(MAX_Z, nextZ));

        return new THREE.Vector3(nextX, Y_LEVEL, nextZ);
    };

    useFrame((state, delta) => {
        if (!group.current) return;

        if (isIdle) return;

        const currentPos = group.current.position;
        const speed = 4.0;

        // Move towards target
        const dist = currentPos.distanceTo(target);

        if (dist < 0.5) {
            // Arrived. Pause then pick new target.
            setIsIdle(true);
            setTimeout(() => {
                setTarget(pickTarget(currentPos));
                setIsIdle(false);
            }, Math.random() * 2000 + 1000); // Wait 1-3 seconds
        } else {
            // Move
            const dir = new THREE.Vector3().subVectors(target, currentPos).normalize();
            currentPos.addScaledVector(dir, speed * delta);

            // Face movement
            group.current.lookAt(target);

            // Animate Legs (SCURRY!)
            const t = state.clock.elapsedTime * 20; // Fast leg movement
            legsRef.current.forEach((leg, i) => {
                if (leg) {
                    // Alternate leg groups
                    const offset = i % 2 === 0 ? 0 : Math.PI;
                    leg.rotation.z = Math.sin(t + offset) * 0.3;
                    leg.rotation.y = Math.cos(t + offset) * 0.2;
                }
            });
        }
    });

    return (
        <group ref={group} position={[0, Y_LEVEL, -40]}>
            {/* Body */}
            <mesh position={[0, 0.4, 0]}>
                <sphereGeometry args={[0.4, 16, 16]} />
                <meshStandardMaterial color="black" roughness={0.4} />
            </mesh>
            {/* Head */}
            <mesh position={[0, 0.4, 0.45]}>
                <sphereGeometry args={[0.25, 16, 16]} />
                <meshStandardMaterial color="#111" />
            </mesh>
            {/* Eyes (Red Glowing) */}
            <mesh position={[0.1, 0.5, 0.6]}>
                <sphereGeometry args={[0.05]} />
                <meshStandardMaterial color="red" emissive="red" emissiveIntensity={2} />
            </mesh>
            <mesh position={[-0.1, 0.5, 0.6]}>
                <sphereGeometry args={[0.05]} />
                <meshStandardMaterial color="red" emissive="red" emissiveIntensity={2} />
            </mesh>

            {/* Legs (8 legs) */}
            {/* We create a group for each side and angle them */}
            {[...Array(8)].map((_, i) => {
                const isRight = i < 4;
                const index = i % 4; // 0-3
                const zOffset = (index - 1.5) * 0.3;
                const xSide = isRight ? 1 : -1;

                return (
                    <group
                        key={i}
                        position={[xSide * 0.3, 0.3, zOffset]}
                        rotation={[0, 0, xSide * 0.5]} // Initial splay
                        ref={el => legsRef.current[i] = el}
                    >
                        {/* Upper Leg */}
                        <mesh position={[xSide * 0.4, 0.2, 0]} rotation={[0, 0, -xSide * 0.5]}>
                            <boxGeometry args={[0.8, 0.1, 0.1]} />
                            <meshStandardMaterial color="black" />
                        </mesh>
                        {/* Lower Leg (Tip) */}
                        <mesh position={[xSide * 0.8, -0.2, 0]} rotation={[0, 0, -xSide * 0.8]}>
                            <boxGeometry args={[0.1, 0.8, 0.1]} />
                            <meshStandardMaterial color="black" />
                        </mesh>
                    </group>
                )
            })}

        </group>
    );
};

export default Spider;
