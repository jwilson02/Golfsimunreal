
import React, { useRef, useMemo } from 'react';
import Explosion from './Explosion';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

export default function Car({ position, color, isDestroyed, type = 'car' }) {
    const chassisRef = useRef();

    // Load detailed car textures
    const textures = useTexture({
        red: '/textures/car_red.png',
        blue: '/textures/car_blue.png',
        green: '/textures/car_green.png',
        rust: '/textures/rust.png', // Fallback
    });

    // Pick texture
    // Pick texture and tint
    const { map, tint } = useMemo(() => {
        if (textures[color]) {
            return { map: textures[color], tint: 'white' };
        }
        // naive tinting support for yellow/purple using rust texture
        return { map: textures.rust, tint: color };
    }, [color, textures]);

    // Configure texture
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1, 1);

    return (
        <group position={position}>
            {!isDestroyed ? (
                <group ref={chassisRef}>
                    {type === 'car' && (
                        <>
                            {/* Main Chassis */}
                            <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
                                <boxGeometry args={[1.9, 0.7, 4.2]} />
                                <meshStandardMaterial map={map} color={tint} roughness={0.7} metalness={0.4} />
                            </mesh>

                            {/* Cabin Top */}
                            <mesh position={[0, 1.1, -0.3]} castShadow>
                                <boxGeometry args={[1.7, 0.6, 2.4]} />
                                <meshStandardMaterial map={map} color={tint} roughness={0.7} metalness={0.4} />
                            </mesh>

                            {/* Windshield (Front) */}
                            <mesh position={[0, 1.2, 0.95]} rotation={[-0.2, 0, 0]}>
                                <planeGeometry args={[1.5, 0.5]} />
                                <meshStandardMaterial color="#88bdcc" roughness={0.2} metalness={0.9} />
                            </mesh>
                            {/* Rear Window */}
                            <mesh position={[0, 1.2, -1.55]} rotation={[0.2, 0, 0]}>
                                <planeGeometry args={[1.5, 0.5]} />
                                <meshStandardMaterial color="#88bdcc" roughness={0.2} metalness={0.9} side={THREE.DoubleSide} />
                            </mesh>

                            {/* Bumper Front */}
                            <mesh position={[0, 0.4, 2.15]}>
                                <boxGeometry args={[2.0, 0.3, 0.2]} />
                                <meshStandardMaterial color="#333" roughness={0.9} />
                            </mesh>

                            {/* Bumper Rear */}
                            <mesh position={[0, 0.4, -2.15]}>
                                <boxGeometry args={[2.0, 0.3, 0.2]} />
                                <meshStandardMaterial color="#333" roughness={0.9} />
                            </mesh>

                            {/* Headlights */}
                            <mesh position={[-0.7, 0.6, 2.12]}>
                                <circleGeometry args={[0.2, 16]} />
                                <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.5} />
                            </mesh>
                            <mesh position={[0.7, 0.6, 2.12]}>
                                <circleGeometry args={[0.2, 16]} />
                                <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.5} />
                            </mesh>

                            {/* Taillights */}
                            <mesh position={[-0.7, 0.6, -2.12]} rotation={[0, Math.PI, 0]}>
                                <circleGeometry args={[0.15, 16]} />
                                <meshStandardMaterial color="#e74c3c" emissive="#e74c3c" emissiveIntensity={0.5} />
                            </mesh>
                            <mesh position={[0.7, 0.6, -2.12]} rotation={[0, Math.PI, 0]}>
                                <circleGeometry args={[0.15, 16]} />
                                <meshStandardMaterial color="#e74c3c" emissive="#e74c3c" emissiveIntensity={0.5} />
                            </mesh>

                            {/* Wheels */}
                            <Wheel position={[-0.95, 0.35, 1.3]} />
                            <Wheel position={[0.95, 0.35, 1.3]} />
                            <Wheel position={[-0.95, 0.35, -1.3]} />
                            <Wheel position={[0.95, 0.35, -1.3]} />
                        </>
                    )}

                    {type === 'tnt' && (
                        <group>
                            <mesh position={[0, 1, 0]}>
                                <boxGeometry args={[2, 2, 2]} />
                                <meshStandardMaterial color="#e74c3c" />
                            </mesh>
                            <mesh position={[0, 1, 0]}>
                                <boxGeometry args={[2.1, 0.5, 2.1]} />
                                <meshStandardMaterial color="#000" />
                            </mesh>
                            <mesh position={[0, 1, 1.01]}>
                                <planeGeometry args={[1.5, 1]} />
                                <meshStandardMaterial color="#fff" />
                            </mesh>
                            {/* Text would be better but simple geometry for now */}
                        </group>
                    )}

                    {type === 'plasma' && (
                        <group>
                            <mesh position={[0, 1.5, 0]}>
                                <sphereGeometry args={[1.2, 32, 32]} />
                                <meshStandardMaterial
                                    color="#00ffff"
                                    emissive="#00ffff"
                                    emissiveIntensity={2}
                                    roughness={0}
                                    metalness={1}
                                />
                            </mesh>
                            <pointLight color="#00ffff" intensity={2} distance={10} />
                            {/* Orbital rings */}
                            <mesh position={[0, 1.5, 0]} rotation={[Math.PI / 3, 0, 0]}>
                                <torusGeometry args={[2, 0.1, 16, 100]} />
                                <meshStandardMaterial color="#fff" emissive="#fff" />
                            </mesh>
                            <mesh position={[0, 1.5, 0]} rotation={[-Math.PI / 3, 0, 0]}>
                                <torusGeometry args={[2, 0.1, 16, 100]} />
                                <meshStandardMaterial color="#fff" emissive="#fff" />
                            </mesh>
                        </group>
                    )}

                    {type === 'oil' && (
                        <group>
                            {/* Barrel Body */}
                            <mesh position={[0, 1, 0]}>
                                <cylinderGeometry args={[1, 1, 2.5, 16]} />
                                <meshStandardMaterial color="#2c3e50" roughness={0.5} />
                            </mesh>
                            {/* Ribs */}
                            <mesh position={[0, 1.5, 0]}>
                                <torusGeometry args={[1.05, 0.1, 8, 16]} />
                                <meshStandardMaterial color="#1a1a1a" />
                            </mesh>
                            <mesh position={[0, 0.5, 0]}>
                                <torusGeometry args={[1.05, 0.1, 8, 16]} />
                                <meshStandardMaterial color="#1a1a1a" />
                            </mesh>
                            {/* Green Goo Top */}
                            <mesh position={[0, 2.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                                <circleGeometry args={[0.9, 16]} />
                                <meshStandardMaterial color="#2ecc71" emissive="#2ecc71" emissiveIntensity={0.5} />
                            </mesh>
                        </group>
                    )}

                    {type === 'nuke' && (
                        <group>
                            {/* Warhead */}
                            <mesh position={[0, 1.5, 0]}>
                                <cylinderGeometry args={[0.5, 1, 3, 16]} />
                                <meshStandardMaterial color="#f1c40f" metalness={0.8} />
                            </mesh>
                            {/* Tip */}
                            <mesh position={[0, 3, 0]}>
                                <sphereGeometry args={[0.5, 16, 16]} />
                                <meshStandardMaterial color="#e74c3c" emissive="#e74c3c" />
                            </mesh>
                            {/* Fins */}
                            <mesh position={[0, 0.5, 0]}>
                                <boxGeometry args={[2, 1, 0.2]} />
                                <meshStandardMaterial color="#333" />
                            </mesh>
                            <mesh position={[0, 0.5, 0]} rotation={[0, Math.PI / 2, 0]}>
                                <boxGeometry args={[2, 1, 0.2]} />
                                <meshStandardMaterial color="#333" />
                            </mesh>
                            {/* Hazard Symbol (Abstract) */}
                            <mesh position={[0, 1.5, 0.51]}>
                                <circleGeometry args={[0.3, 3]} />
                                <meshStandardMaterial color="black" />
                            </mesh>
                        </group>
                    )}
                </group>
            ) : (
                <Explosion color={
                    type === 'car' ? color :
                        type === 'tnt' ? '#e74c3c' : // Red
                            type === 'oil' ? '#2ecc71' : // Toxic Green
                                type === 'plasma' ? '#00ffff' : // Cyan
                                    '#f1c40f' // Nuke (Yellow)
                } />
            )}
        </group>
    );
}

function Wheel({ position }) {
    return (
        <group position={position} rotation={[0, 0, Math.PI / 2]}>
            {/* Tire */}
            <mesh>
                <cylinderGeometry args={[0.35, 0.35, 0.4, 24]} />
                <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
            </mesh>
            {/* Hubcap */}
            <mesh position={[0, 0.21, 0]} rotation={[0, 0, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 0.05, 16]} />
                <meshStandardMaterial color="#95a5a6" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.21, 0]} rotation={[0, 0, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 0.05, 16]} />
                <meshStandardMaterial color="#95a5a6" metalness={0.8} roughness={0.2} />
            </mesh>
        </group>
    )
}
