import React, { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const Werewolf = ({ grid, onCrush, setBloodMoon }) => {
    const group = useRef();
    const headRef = useRef();
    const jawRef = useRef();
    const lArmRef = useRef();
    const rArmRef = useRef();

    // State: HIDDEN, JUMP_IN, ON_CAR, HOWLING, JUMP_OUT
    // Ref-based state for tight loop control
    const state = useRef({
        mode: 'HIDDEN',
        timer: 5.0 + Math.random() * 10,
        startPos: new THREE.Vector3(),
        targetPos: new THREE.Vector3(),
        startRot: 0,
        jumpProgress: 0,
        targetCar: null // {c, r, id}
    });

    // Helper to find a VALID car target (not destroyed)
    const findTarget = () => {
        const candidates = [];
        grid.forEach((col, c) => {
            col.forEach((car, r) => {
                if (!car.isDestroyed && car.type === 'car') {
                    candidates.push({ ...car, c, r });
                }
            });
        });
        if (candidates.length === 0) return null;
        return candidates[Math.floor(Math.random() * candidates.length)];
    };

    // Unmount cleanup
    React.useEffect(() => {
        return () => {
            if (setBloodMoon) setBloodMoon(false);
        }
    }, [setBloodMoon]);


    useFrame((rState, delta) => {
        if (!group.current) return;
        const s = state.current;
        const time = rState.clock.elapsedTime;

        if (s.mode === 'HIDDEN') {
            s.timer -= delta;

            // Randomly jump in if timer up
            if (s.timer <= 0) {
                const target = findTarget();
                if (target) {
                    // Start Jump
                    s.mode = 'JUMP_IN';
                    s.targetCar = target;

                    // Start Off-screen (Left or Right random)
                    const side = Math.random() > 0.5 ? 1 : -1;
                    s.startPos.set(side * 40, 0, -20 - Math.random() * 20); // Random depth

                    // Calc Target World Pos
                    // Need to match App.jsx logic for positions:
                    // X_OFFSET + c*3, BASE_Z - r*4
                    const COL_WIDTH = 3.0;
                    const ROW_HEIGHT = 4.0;
                    const BASE_Z = -20;
                    const COLS = 7;
                    const X_OFFSET = -((COLS * COL_WIDTH) / 2) + (COL_WIDTH / 2);

                    const tx = X_OFFSET + (target.c * COL_WIDTH);
                    const tz = BASE_Z - (target.r * ROW_HEIGHT);

                    s.targetPos.set(tx, 1.5, tz); // Land on top of car (Y=1.5)

                    s.jumpProgress = 0;

                    // Face target
                    group.current.position.copy(s.startPos);
                    group.current.lookAt(s.targetPos);
                    s.startRot = group.current.rotation.y;
                } else {
                    s.timer = 2.0; // Retry soon if no targets
                }
            }
        }
        else if (s.mode === 'JUMP_IN') {
            s.jumpProgress += delta * 0.7; // Slower jump (Dramatic Lob)

            if (s.jumpProgress >= 1.0) {
                // LANDED
                s.jumpProgress = 1.0;
                s.mode = 'HOWLING'; // Howl after crush
                s.timer = 5.0; // Howl duration extended

                // CRUSH IT!
                if (onCrush && s.targetCar) {
                    onCrush(s.targetCar.id);
                }

                // TRIGGER BLOOD MOON
                if (setBloodMoon) setBloodMoon(true);

                // --- FACE TEE BOX (0,0,0) ---
                // We just look at 0, 1.5, 0 (eye levelish)
                group.current.position.copy(s.targetPos); // Ensure pos
                group.current.lookAt(0, 1.5, 0);
                // Reset tilts
                group.current.rotation.x = 0;
                group.current.rotation.z = 0;
            }

            // Parabolic Arc (Sky High Lob)
            const t = s.jumpProgress;
            group.current.position.lerpVectors(s.startPos, s.targetPos, t);
            group.current.position.y += Math.sin(t * Math.PI) * 30; // HUGE HEIGHT (30u)

            // Dramatic Mid-air Tumble
            group.current.rotation.x -= delta * 5; // Front flip
        }
        else if (s.mode === 'HOWLING') {
            s.timer -= delta;

            // Animation: Tilt head back, pulse chest
            if (headRef.current) {
                // Head back
                headRef.current.rotation.x = -0.6 - Math.sin(time * 10) * 0.2;
            }
            if (jawRef.current) {
                // Howl mouth open
                jawRef.current.rotation.x = 0.5 + Math.sin(time * 20) * 0.2;
            }

            // --- ARM RAISE ANIMATION ---
            if (lArmRef.current && rArmRef.current) {
                // Raise arms up high (Movie style)
                // Lerp rotation.z to > 2.5 rads
                const armSpeed = delta * 5;
                lArmRef.current.rotation.z = THREE.MathUtils.lerp(lArmRef.current.rotation.z, -2.5, armSpeed);
                rArmRef.current.rotation.z = THREE.MathUtils.lerp(rArmRef.current.rotation.z, 2.5, armSpeed);

                // Shake arms
                lArmRef.current.rotation.x = Math.sin(time * 30) * 0.1;
                rArmRef.current.rotation.x = Math.sin(time * 30) * 0.1;
            }

            // Shake slightly
            group.current.position.x = s.targetPos.x + Math.sin(time * 50) * 0.05;

            if (s.timer <= 0) {
                // End Howl
                if (setBloodMoon) setBloodMoon(false);

                s.mode = 'JUMP_OUT';
                s.startPos.copy(group.current.position);
                // Target: Back off screen (Random side)
                const side = Math.random() > 0.5 ? 1 : -1;
                s.targetPos.set(side * 50, 0, -40);
                s.jumpProgress = 0;

                group.current.lookAt(s.targetPos);

                // Reset Arms
                if (lArmRef.current) lArmRef.current.rotation.z = 0;
                if (rArmRef.current) rArmRef.current.rotation.z = 0;
            }
        }
        else if (s.mode === 'JUMP_OUT') {
            s.jumpProgress += delta * 1.0; // Faster exit

            if (s.jumpProgress >= 1.0) {
                s.mode = 'HIDDEN';
                s.timer = 8.0 + Math.random() * 10.0; // Gone for a while
                // Ensure Blood moon off just in case
                if (setBloodMoon) setBloodMoon(false);
            }

            const t = s.jumpProgress;
            group.current.position.lerpVectors(s.startPos, s.targetPos, t);
            group.current.position.y += Math.sin(t * Math.PI) * 15;
            group.current.rotation.x -= delta * 5; // Exit flip
        }
    });

    return (
        <group ref={group} position={[0, -50, 0]} scale={[1.8, 1.8, 1.8]}> {/* Scalled UP for visibility */}
            {/* --- WEREWOLF MODEL --- */}

            {/* Body - lighter color for visibility */}
            <mesh position={[0, 1.2, 0]}>
                <boxGeometry args={[1, 1.5, 0.8]} />
                <meshStandardMaterial color="#5d4037" roughness={0.8} /> {/* Lighter Brown */}
            </mesh>

            {/* Fur Tuft (Chest) - Grey/Silver */}
            <mesh position={[0, 1.4, 0.45]}>
                <dodecahedronGeometry args={[0.4]} />
                <meshStandardMaterial color="#9e9e9e" />
            </mesh>

            {/* Head Group */}
            <group ref={headRef} position={[0, 2.0, 0]}>
                {/* Cranium */}
                <mesh position={[0, 0.2, 0]}>
                    <boxGeometry args={[0.7, 0.6, 0.8]} />
                    <meshStandardMaterial color="#3e2723" />
                </mesh>
                {/* Snout */}
                <mesh position={[0, 0.1, 0.5]}>
                    <boxGeometry args={[0.4, 0.3, 0.6]} />
                    <meshStandardMaterial color="#3e2723" />
                </mesh>
                {/* Nose */}
                <mesh position={[0, 0.2, 0.8]}>
                    <boxGeometry args={[0.15, 0.1, 0.1]} />
                    <meshStandardMaterial color="black" />
                </mesh>
                {/* Ears */}
                <mesh position={[0.25, 0.6, -0.1]} rotation={[0, 0, -0.2]}>
                    <coneGeometry args={[0.1, 0.4, 4]} />
                    <meshStandardMaterial color="#3e2723" />
                </mesh>
                <mesh position={[-0.25, 0.6, -0.1]} rotation={[0, 0, 0.2]}>
                    <coneGeometry args={[0.1, 0.4, 4]} />
                    <meshStandardMaterial color="#3e2723" />
                </mesh>

                {/* Jaw (Movable) */}
                <group ref={jawRef} position={[0, 0, 0.4]}>
                    <mesh position={[0, -0.15, 0.2]}>
                        <boxGeometry args={[0.35, 0.1, 0.5]} />
                        <meshStandardMaterial color="#4e342e" />
                    </mesh>
                    {/* Teeth */}
                    <mesh position={[0, -0.05, 0.4]}>
                        <boxGeometry args={[0.3, 0.05, 0.05]} />
                        <meshStandardMaterial color="white" />
                    </mesh>
                </group>

                {/* Eyes (Glowing Yellow) */}
                <mesh position={[0.15, 0.3, 0.35]}>
                    <sphereGeometry args={[0.08]} />
                    <meshStandardMaterial color="yellow" emissive="yellow" emissiveIntensity={2} />
                </mesh>
                <mesh position={[-0.15, 0.3, 0.35]}>
                    <sphereGeometry args={[0.08]} />
                    <meshStandardMaterial color="yellow" emissive="yellow" emissiveIntensity={2} />
                </mesh>
            </group>

            {/* Arms (Now with REFS and Groups for pivoting) */}
            <group ref={lArmRef} position={[0.6, 1.8, 0]}>
                {/* Pivot is shoulder */}
                <mesh position={[0, -0.6, 0]}>
                    <boxGeometry args={[0.3, 1.2, 0.4]} />
                    <meshStandardMaterial color="#3e2723" />
                </mesh>
            </group>

            <group ref={rArmRef} position={[-0.6, 1.8, 0]}>
                <mesh position={[0, -0.6, 0]}>
                    <boxGeometry args={[0.3, 1.2, 0.4]} />
                    <meshStandardMaterial color="#3e2723" />
                </mesh>
            </group>

            {/* Legs (Bent/Crouched look) */}
            <group position={[0.3, 0.5, 0]} rotation={[-0.4, 0, 0]}>
                <mesh position={[0, -0.4, 0]}>
                    <boxGeometry args={[0.35, 1.0, 0.5]} />
                    <meshStandardMaterial color="#212121" /> {/* Pants shreds */}
                </mesh>
            </group>
            <group position={[-0.3, 0.5, 0]} rotation={[-0.4, 0, 0]}>
                <mesh position={[0, -0.4, 0]}>
                    <boxGeometry args={[0.35, 1.0, 0.5]} />
                    <meshStandardMaterial color="#212121" />
                </mesh>
            </group>

        </group>
    );
};

export default Werewolf;
