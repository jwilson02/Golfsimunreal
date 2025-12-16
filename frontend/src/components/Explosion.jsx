import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Reuse geometry to save draw calls/memory
const particleGeo = new THREE.BoxGeometry(1, 1, 1);
const shockwaveGeo = new THREE.SphereGeometry(1.5, 8, 8); // Low poly

export default function Explosion({ color }) {
    const group = useRef();

    // Reduce particles for performance (especially during chain reactions)
    const particleCount = 12;

    // Large visible chunks
    const particles = useMemo(() => {
        return new Array(particleCount).fill().map(() => ({
            position: [0, 0, 0],
            velocity: [
                (Math.random() - 0.5) * 8, // Slightly reduced spread
                Math.random() * 8,
                (Math.random() - 0.5) * 8
            ],
            scale: Math.random() * 0.8 + 0.5,
            color: Math.random() > 0.5 ? color : '#ffaa00',
            rotation: [Math.random() * Math.PI, Math.random() * Math.PI, 0]
        }));
    }, [color]);

    useFrame((state, delta) => {
        if (group.current) {
            // Cap delta to prevent huge jumps if frame lags
            const dt = Math.min(delta, 0.1);

            group.current.children.forEach((child, i) => {
                // First children are particles
                if (i >= particleCount) return;

                const p = particles[i];
                if (!p) return;

                // Move
                child.position.x += p.velocity[0] * dt;
                child.position.y += p.velocity[1] * dt;
                child.position.z += p.velocity[2] * dt;

                // Gravity
                p.velocity[1] -= 9.8 * dt;

                // Floor bounce
                if (child.position.y < 0) {
                    child.position.y = 0;
                    p.velocity[1] *= -0.5;
                }

                // Rotate
                child.rotation.x += dt * 5;
            });

            // Fade out shockwave (last child)
            const shockwave = group.current.children[particleCount];
            if (shockwave) {
                shockwave.scale.multiplyScalar(1.05);
                shockwave.material.opacity -= dt * 2;
                if (shockwave.material.opacity < 0) shockwave.visible = false;
            }
        }
    });

    return (
        <group ref={group}>
            {particles.map((p, i) => (
                <mesh
                    key={i}
                    geometry={particleGeo}
                    position={p.position}
                    scale={p.scale}
                    rotation={p.rotation}
                >
                    <meshStandardMaterial
                        color={p.color}
                        emissive={p.color}
                        emissiveIntensity={1.5}
                        roughness={1}
                    />
                </mesh>
            ))}
            {/* Removed PointLight (Too expensive for many explosions) */}

            {/* Shockwave Sphere */}
            <mesh geometry={shockwaveGeo}>
                <meshBasicMaterial color="orange" transparent opacity={0.6} />
            </mesh>
        </group>
    );
}
