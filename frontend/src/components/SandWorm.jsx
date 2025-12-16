import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const SandWorm = () => {
    const group = useRef();
    const bodySegments = useRef([]);
    const jawRef = useRef();

    const [state, setState] = useState('HIDDEN'); // HIDDEN, RISING, IDLE, LOWERING
    const [targetPos, setTargetPos] = useState(new THREE.Vector3(0, -10, 0));
    const [timer, setTimer] = useState(0);

    // Config
    const RISE_HEIGHT = 0; // Base at 0 means full body out (approx 8 units tall)
    const HIDE_HEIGHT = -12;
    const RISE_SPEED = 8.0;

    // Pick random spot
    const pickSpot = () => {
        // Avoid center Tee Box (0,0) roughly.
        // Area: +/- 40 X, -20 to -60 Z (near cars/junk)
        const x = (Math.random() - 0.5) * 80;
        const z = -20 - (Math.random() * 60);
        return new THREE.Vector3(x, HIDE_HEIGHT, z);
    };

    useFrame((state, delta) => {
        if (!group.current) return;

        // Wiggle Animation (Always active for grotesque feel)
        const t = state.clock.elapsedTime;
        bodySegments.current.forEach((seg, i) => {
            if (seg) {
                // Wavelike motion
                const offset = i * 0.5;
                seg.position.x = Math.sin(t * 5 + offset) * 0.2;
                seg.rotation.z = Math.cos(t * 5 + offset) * 0.1;
            }
        });

        // Mouth Opening
        if (jawRef.current) {
            jawRef.current.scale.x = 1 + Math.sin(t * 10) * 0.2; // Pulsing maw
            jawRef.current.scale.z = 1 + Math.sin(t * 10) * 0.2;
        }


        // State Machine
        switch (state.current) { // React state inside loop reference
            // Handling logic below with local variables/state references 
        }

        // Logic using 'timer' needs ref or external state but simple implementation:
    });

    // We use a custom update loop or just robust logic in useFrame
    // Let's use a simpler ref-based state machine for the frame loop
    const mode = useRef('HIDDEN');
    const waitTime = useRef(0);
    const moveTarget = useRef(new THREE.Vector3());

    useFrame((rState, delta) => {
        if (!group.current) return;

        const pos = group.current.position;
        const t = rState.clock.elapsedTime;

        // --- ANIMATION UPDATES ---
        if (mode.current === 'SLITHERING') {
            // Serpentine Animation: Body segments follow sine wave on Y (Porpoising) and X (Winding)
            bodySegments.current.forEach((seg, i) => {
                if (seg) {
                    // Vertical Undulation (Swimming through sand)
                    // Head (i=last) leads? No, usually head is i=0 or last depending on build. 
                    // Array is built bottom-up (0 is tail).
                    // Let's make it look like a sea serpent.
                    const wave = Math.sin(t * 8 + i * 0.8);
                    seg.position.y = (i * 0.2) + (wave * 2.0) - 2.0; // Base height + Wave
                    // Horizontal Wiggle
                    seg.position.x = Math.cos(t * 8 + i * 0.8) * 0.5;
                }
            });

            // Move Forward
            const speed = 6.0;
            const dir = new THREE.Vector3().subVectors(moveTarget.current, pos).normalize();
            // Ignore Y in direction for movement
            dir.y = 0;

            pos.addScaledVector(dir, speed * delta);

            // Face Target
            const lookAtPoint = moveTarget.current.clone();
            lookAtPoint.y = pos.y;
            group.current.lookAt(lookAtPoint);

            // Check Arrival
            const dist = new THREE.Vector2(pos.x, pos.z).distanceTo(new THREE.Vector2(moveTarget.current.x, moveTarget.current.z));
            if (dist < 1.0) {
                mode.current = 'HIDDEN';
                waitTime.current = 2.0;
            }

        } else {
            // Standard Wiggle (Vertical Roar Mode)
            bodySegments.current.forEach((seg, i) => {
                if (seg) {
                    // Reset to vertical stack
                    seg.position.set(0, i * 1.5, 0);
                    // Wavelike motion
                    const offset = i * 0.5;
                    seg.position.x = Math.sin(t * 5 + offset) * 0.2;
                    seg.rotation.z = Math.cos(t * 5 + offset) * 0.1;
                }
            });
        }


        // --- STATE MACHINE ---
        if (mode.current === 'HIDDEN') {
            waitTime.current -= delta;
            if (waitTime.current <= 0) {
                // DECIDE ACTION
                if (Math.random() > 0.4) {
                    // 60% Chance: RISE & ROAR
                    const spot = pickSpot();
                    group.current.position.set(spot.x, HIDE_HEIGHT, spot.z);
                    group.current.rotation.set(0, Math.random() * Math.PI * 2, 0); // Random Facing
                    mode.current = 'RISING';
                } else {
                    // 40% Chance: SERPENTINE SLITHER
                    // Start at random spot
                    const start = pickSpot();
                    const end = pickSpot();

                    group.current.position.set(start.x, -2, start.z); // Start just below surface
                    moveTarget.current.copy(end);

                    mode.current = 'SLITHERING';
                    // No wait time, start moving
                }
            }
        }
        else if (mode.current === 'RISING') {
            pos.y += RISE_SPEED * delta;
            if (pos.y >= -2) { // Exposed enough
                mode.current = 'ROARING';
                waitTime.current = 2.0 + Math.random() * 2.0; // Stay up 2-4s
            }
        }
        else if (mode.current === 'ROARING') {
            waitTime.current -= delta;
            if (waitTime.current <= 0) {
                mode.current = 'LOWERING';
            }
        }
        else if (mode.current === 'LOWERING') {
            pos.y -= RISE_SPEED * delta;
            if (pos.y <= HIDE_HEIGHT) {
                mode.current = 'HIDDEN';
                waitTime.current = 2.0 + Math.random() * 4.0;
            }
        }
    });



    return (
        <group ref={group} position={[0, -10, 0]}>
            {/* Segmented Body */}
            {[...Array(6)].map((_, i) => (
                <mesh
                    key={i}
                    position={[0, i * 1.5, 0]}
                    ref={el => bodySegments.current[i] = el}
                >
                    <cylinderGeometry args={[1.2 - (i * 0.1), 1.5 - (i * 0.1), 1.6, 16]} />
                    <meshStandardMaterial color="#8d5524" roughness={0.6} /> {/* Fleshy Brown */}
                </mesh>
            ))}

            {/* Head / Maw */}
            <group position={[0, 9, 0]} ref={jawRef}>
                {/* Mouth Rim */}
                <mesh>
                    <torusGeometry args={[1.0, 0.3, 16, 32]} />
                    <meshStandardMaterial color="#5e2129" /> {/* Dark Red */}
                </mesh>

                {/* Teeth Ring */}
                {[...Array(8)].map((_, j) => (
                    <mesh
                        key={j}
                        position={[
                            Math.sin((j / 8) * Math.PI * 2) * 0.8,
                            0.5,
                            Math.cos((j / 8) * Math.PI * 2) * 0.8
                        ]}
                        rotation={[-0.2, (j / 8) * Math.PI * 2, 0]} // Angled In
                    >
                        <coneGeometry args={[0.15, 0.6, 8]} />
                        <meshStandardMaterial color="#f0e68c" /> {/* Yellow Teeth */}
                    </mesh>
                ))}

                {/* Eye Stalks (Grotesque) */}
                <mesh position={[0.5, 0.5, 0.5]}>
                    <sphereGeometry args={[0.2]} />
                    <meshStandardMaterial color="lime" emissive="lime" />
                </mesh>
                <mesh position={[-0.4, 0.6, -0.4]}>
                    <sphereGeometry args={[0.3]} />
                    <meshStandardMaterial color="lime" emissive="lime" />
                </mesh>
            </group>
        </group>
    );
};

export default SandWorm;
