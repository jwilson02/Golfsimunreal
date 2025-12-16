
import React, { useState, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const GRAVITY = 9.8; // m/s^2 (Simplified)
const SIM_SPEED = 2.0; // Speed up the flight for visual effect

import Dynamite from './Dynamite';

export default function Ball({ shotData, onShotComplete, targets, onHitTarget, aimOffset = 0 }) {
    const mesh = useRef();
    const [isFlying, setIsFlying] = useState(false);
    const [isExploded, setIsExploded] = useState(false);
    const [velocity, setVelocity] = useState(new THREE.Vector3(0, 0, 0));
    const [position, setPosition] = useState(new THREE.Vector3(0, 0.25, 0));

    // Calculate Aim Vector for visualization
    const aimVector = new THREE.Vector3(0, 0, -5).applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(-aimOffset));

    // Tumble rotation for dynamite effect
    useFrame((state, delta) => {
        if (isFlying && mesh.current) {
            mesh.current.rotation.x += delta * 10;
            mesh.current.rotation.z += delta * 5;
        } else if (mesh.current) {
            // Reset rotation
            mesh.current.rotation.set(0, 0, 0);
        }
    });

    // Teebox Height (0.2) + Tee Pin (0.05)
    const TEE_HEIGHT = 0.25;

    useEffect(() => {
        if (shotData && shotData.BallData) {
            const { Speed, VLA, HLA } = shotData.BallData;

            // Speed MPH -> m/s
            const speedMs = Speed * 0.44704;

            const vlaRad = THREE.MathUtils.degToRad(VLA);
            // Combine hardware HLA with Keyboard Offset
            const combinedHLA = HLA + aimOffset;
            const hlaRad = THREE.MathUtils.degToRad(-combinedHLA);

            const vy = speedMs * Math.sin(vlaRad);
            const forward = speedMs * Math.cos(vlaRad);

            const vx = forward * Math.sin(hlaRad);
            const vz = -forward * Math.cos(hlaRad);

            setVelocity(new THREE.Vector3(vx, vy, vz));
            setPosition(new THREE.Vector3(0, TEE_HEIGHT, 0));
            setIsFlying(true);
            setIsExploded(false); // Reset on new shot
        }
    }, [shotData, aimOffset]);

    // ... useFrame logic same as before ...

    // The constants below are duplicates of the ones at the top of the file.
    // They should be removed or consolidated. For now, I'll leave them as is
    // since the instruction doesn't explicitly ask to remove them.
    const SIM_SPEED_LOCAL = 1; // Renamed to avoid conflict with global SIM_SPEED
    const GRAVITY_LOCAL = 9.8; // Renamed to avoid conflict with global GRAVITY

    useFrame((state, delta) => {
        if (isFlying && mesh.current) {
            const dt = delta * SIM_SPEED_LOCAL; // Using local SIM_SPEED
            const newPos = position.clone().add(velocity.clone().multiplyScalar(dt));
            const newVel = velocity.clone();
            newVel.y -= GRAVITY_LOCAL * dt; // Using local GRAVITY

            // Ground Collision
            if (newPos.y <= 0.042) {
                newPos.y = 0.042;
                setIsFlying(false);
                setIsExploded(true); // Hide dynamite
                if (onShotComplete) onShotComplete();
            }

            // Target Collision
            if (targets) {
                for (let target of targets) {
                    const dist = newPos.distanceTo(target.position);
                    // Check if close AND not already destroyed
                    if (dist < 2.5 && !target.isDestroyed) {
                        if (onHitTarget) onHitTarget(target.id);

                        // Stop the dynamite on impact (Explode!)
                        setIsFlying(false);
                        setIsExploded(true); // Hide dynamite
                        if (onShotComplete) onShotComplete(); // Reset shot
                        break; // Only hit one thing
                    }
                }
            }

            if (isFlying) { // Only update if we didn't just explode
                setPosition(newPos);
                setVelocity(newVel);
                mesh.current.position.copy(newPos);
            }
        }
    });

    return (
        <group>
            {/* Dynamic Position based on state directly to ensure reset works */}
            <mesh ref={mesh} position={position} castShadow receiveShadow>
                {/* Replaced Ball with Dynamite */}
                {!isExploded && <Dynamite />}
            </mesh>

            {/* Small Tee Pin on the Box */}
            <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.005, 0.005, 0.05, 8]} />
                <meshStandardMaterial color="#888" />
            </mesh>
        </group>
    );
}
