
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export default function Dynamite() {
    const fuseRef = useRef();

    // Animate fuse spark
    useFrame((state) => {
        if (fuseRef.current) {
            fuseRef.current.visible = Math.random() > 0.5;
        }
    });

    return (
        <group rotation={[Math.PI / 2, 0, 0]}>
            {/* Main Stick */}
            <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.08, 0.08, 0.6, 16]} />
                <meshStandardMaterial color="#c0392b" /> {/* Red */}
            </mesh>

            {/* Caps */}
            <mesh position={[0, 0.31, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.02, 16]} />
                <meshStandardMaterial color="#e74c3c" />
            </mesh>
            <mesh position={[0, -0.31, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.02, 16]} />
                <meshStandardMaterial color="#e74c3c" />
            </mesh>

            {/* Bands */}
            <mesh position={[0, 0.15, 0]}>
                <cylinderGeometry args={[0.082, 0.082, 0.05, 16]} />
                <meshStandardMaterial color="#111" />
            </mesh>
            <mesh position={[0, -0.15, 0]}>
                <cylinderGeometry args={[0.082, 0.082, 0.05, 16]} />
                <meshStandardMaterial color="#111" />
            </mesh>

            {/* Fuse */}
            <mesh position={[0, 0.35, 0]}>
                <cylinderGeometry args={[0.01, 0.01, 0.1, 8]} />
                <meshStandardMaterial color="#ecf0f1" />
            </mesh>

            {/* Spark */}
            <mesh ref={fuseRef} position={[0, 0.4, 0]}>
                <sphereGeometry args={[0.03]} />
                <meshBasicMaterial color="#f1c40f" />
            </mesh>
        </group>
    );
}
