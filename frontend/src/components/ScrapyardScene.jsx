import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Car from './Car';
import { Text, useTexture, RoundedBox } from '@react-three/drei';

export default function ScrapyardScene({ grid }) {
    if (!grid) return null;

    // Load HD Textures
    const [groundTex, rustTex, catPaintTex, tracksTex] = useTexture([
        '/textures/ground.png',
        '/textures/rust.png',
        '/textures/cat_paint.png',
        '/textures/tracks.png'
    ]);

    // Optimize textures
    groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(50, 50);
    rustTex.wrapS = rustTex.wrapT = THREE.RepeatWrapping;
    catPaintTex.wrapS = catPaintTex.wrapT = THREE.RepeatWrapping;
    catPaintTex.repeat.set(2, 2);
    tracksTex.wrapS = tracksTex.wrapT = THREE.RepeatWrapping;
    tracksTex.repeat.set(4, 1);

    return (
        <group>
            {/* Ground - Textured */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[500, 500]} />
                <meshStandardMaterial
                    map={groundTex}
                    color="#594a6e" // Tinted slightly purple
                    roughness={0.9}
                    metalness={0.1}
                />
            </mesh>

            <GroundVariations />

            {/* Distance Markers - Between Left Fence (-20) and Cars (~-10) -> X=-16 */}
            <YardageMarker yardage={25} position={[-16, 0, -22.86]} texture={rustTex} />
            <YardageMarker yardage={50} position={[-16, 0, -45.72]} texture={rustTex} />
            <YardageMarker yardage={75} position={[-16, 0, -68.58]} texture={rustTex} />
            <YardageMarker yardage={100} position={[-16, 0, -91.44]} texture={rustTex} />
            <YardageMarker yardage={125} position={[-16, 0, -114.30]} texture={rustTex} />
            <YardageMarker yardage={150} position={[-16, 0, -137.16]} texture={rustTex} />

            {/* Render Grid of Cars */}
            {grid.map((col, colIndex) => (
                <group key={colIndex}>
                    {col.map((car, rowIndex) => (
                        <CarWrapper
                            key={car.id}
                            car={car}
                            colIndex={colIndex}
                            rowIndex={rowIndex}
                        />
                    ))}
                </group>
            ))}

            {/* Tee Box Marker */}
            {/* Tee Box - Styled */}
            <group position={[0, 0.1, 0]}>
                {/* Main Turf Platform */}
                <RoundedBox args={[3, 0.2, 2]} radius={0.05} smoothness={4} receiveShadow>
                    <meshStandardMaterial
                        map={groundTex}
                        color="#27ae60"
                        roughness={0.8}
                        map-repeat={[2, 2]}
                    />
                </RoundedBox>

                {/* Base Rim */}
                <mesh position={[0, -0.11, 0]}>
                    <boxGeometry args={[3.1, 0.05, 2.1]} />
                    <meshStandardMaterial color="#222" metalness={0.8} roughness={0.2} />
                </mesh>

                {/* Tee Markers */}
                <mesh position={[-1.2, 0.15, 0]} castShadow>
                    <sphereGeometry args={[0.15, 16, 16]} />
                    <meshStandardMaterial color="#ffffff" metalness={0.5} roughness={0.1} />
                </mesh>
                <mesh position={[1.2, 0.15, 0]} castShadow>
                    <sphereGeometry args={[0.15, 16, 16]} />
                    <meshStandardMaterial color="#ffffff" metalness={0.5} roughness={0.1} />
                </mesh>

                {/* Tech Plate */}
                <Text
                    position={[0, 0.11, 0.8]}
                    rotation={[-Math.PI / 2, 0, 0]}
                    fontSize={0.2}
                    color="#444"
                >
                    TEE 1
                </Text>
            </group>

            {/* --- SCENERY ASSETS --- */}

            {/* Rusty Perimeter Fence Left */}
            <group position={[-20, 0, -50]}>
                <mesh position={[0, 2.5, 0]}>
                    <boxGeometry args={[0.5, 5, 100]} />
                    <meshStandardMaterial map={rustTex} color="#4a4a4a" />
                </mesh>
                {/* Posts */}
                {[-40, -20, 0, 20, 40].map((z, i) => (
                    <mesh key={i} position={[0, 0, z]}>
                        <boxGeometry args={[1, 6, 1]} />
                        <meshStandardMaterial color="#2c3e50" />
                    </mesh>
                ))}
            </group>

            {/* Rusty Perimeter Fence Right */}
            <group position={[15, 0, -50]}>
                <mesh position={[0, 2.5, 0]}>
                    <boxGeometry args={[0.5, 5, 100]} />
                    <meshStandardMaterial map={rustTex} color="#4a4a4a" />
                </mesh>
            </group>

            {/* Junk Piles (Random low-poly mounds) */}
            <JunkPile position={[-20, 0, -30]} scale={1} texture={rustTex} />
            <JunkPile position={[-25, 0, -60]} scale={1.5} texture={rustTex} />
            <JunkPile position={[22, 0, -40]} scale={1.2} texture={rustTex} />
            <JunkPile position={[18, 0, -80]} scale={0.8} texture={rustTex} />

            {/* Detailed Scrapyard Crane */}
            <Excavator
                position={[25, 0, -20]}
                rotation={[0, -0.8, 0]}
                catPaintTex={catPaintTex}
                tracksTex={tracksTex}
            />

        </group>
    );
}

// Helper to position cars based on Grid Index
function CarWrapper({ car, colIndex, rowIndex }) {
    // Grid settings
    const COL_WIDTH = 3.0; // Wider spacing
    const ROW_HEIGHT = 4.0; // Longer spacing (depth)
    const BASE_Z = -20; // Start further back

    // Calculate Target Position
    const X_OFFSET = -((7 * COL_WIDTH) / 2) + (COL_WIDTH / 2);
    const targetX = X_OFFSET + (colIndex * COL_WIDTH);
    const targetZ = BASE_Z - (rowIndex * ROW_HEIGHT);
    const targetY = 0;

    // Ref for the mesh grouping to animate
    const groupRef = useRef();

    useFrame((state, delta) => {
        if (groupRef.current) {
            // Smooth Lerp (10 is speed factor)
            groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, delta * 5);
            groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, delta * 5);
            // Y is usually constant 0, but if we wanted them to drop in we could lerp Y too
            // For now just slide x/z
        }
    });

    return (
        <group ref={groupRef}>
            {/* Position managed by useFrame for smooth animation */}
            <Car
                position={[0, 0, 0]}
                color={car.color}
                isDestroyed={car.isDestroyed}
                type={car.type}
            />
        </group>
    );
}

// Simple procedural junk pile
function JunkPile({ position, scale = 1, texture }) {
    const parts = React.useMemo(() => {
        return new Array(10).fill().map(() => ({
            pos: [(Math.random() - 0.5) * 5, Math.random() * 2, (Math.random() - 0.5) * 5],
            rot: [Math.random() * Math.PI, Math.random() * Math.PI, 0],
            scale: Math.random() * 0.5 + 0.5,
            color: Math.random() > 0.5 ? '#7f8c8d' : '#95a5a6'
        }));
    }, []);

    return (
        <group position={position} scale={scale}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[4, 8]} />
                <meshStandardMaterial map={texture} color="#3e3a45" />
            </mesh>
            {parts.map((p, i) => (
                <mesh key={i} position={p.pos} rotation={p.rot} scale={p.scale}>
                    <boxGeometry />
                    <meshStandardMaterial map={texture} color={p.color} />
                </mesh>
            ))}
        </group>
    )
}


// Scatter dirt patches to break tiling
function GroundVariations() {
    const tex = useTexture('/textures/grunge_stain.png');

    const patches = React.useMemo(() => {
        return new Array(40).fill().map(() => ({
            pos: [(Math.random() - 0.5) * 200, 0.02, (Math.random() - 0.5) * 200], // Spread wide
            rot: [-Math.PI / 2, 0, Math.random() * Math.PI],
            scale: Math.random() * 10 + 5, // 5-15m large patches
            opacity: Math.random() * 0.5 + 0.3
        }));
    }, []);

    return (
        <group>
            {patches.map((p, i) => (
                <mesh key={i} position={p.pos} rotation={p.rot} scale={p.scale}>
                    <planeGeometry />
                    <meshStandardMaterial
                        map={tex}
                        transparent
                        opacity={p.opacity}
                        color="#3e2723" // Dark dirt color
                        blending={THREE.MultiplyBlending}
                        depthWrite={false} // Prevent z-fighting occlusion
                    />
                </mesh>
            ))}
        </group>
    )
}

// Props: yardage (int), position ([x,y,z]), texture
function YardageMarker({ yardage, position, texture }) {

    return (
        <group position={position} rotation={[0, 0.2, 0]}>
            {/* Sign Light */}
            <pointLight position={[0, 3, 2]} intensity={3} distance={10} color="#f1c40f" />

            {/* Post */}
            <mesh position={[0, 1.5, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 3]} />
                <meshStandardMaterial color="#333" roughness={0.9} />
            </mesh>

            {/* Sign Board */}
            <mesh position={[0, 2.5, 0]} rotation={[0, 0, 0.1]}>
                <boxGeometry args={[2.5, 1.5, 0.1]} />
                <meshStandardMaterial map={texture} color="#8e44ad" /> {/* Purple/Industrial tint */}
            </mesh>

            {/* Text */}
            <Text
                position={[0, 2.5, 0.06]}
                fontSize={0.8}
                color="#f1c40f"
                rotation={[0, 0, 0.1]}
                anchorX="center"
                anchorY="middle"
            >
                {yardage}
            </Text>
            <Text
                position={[0, 2.0, 0.06]}
                fontSize={0.3}
                color="#f1c40f"
                rotation={[0, 0, 0.1]}
            >
                YARDS
            </Text>
        </group>
    )
}

function Excavator({ position, rotation, catPaintTex, tracksTex }) {
    const bodyRef = useRef();

    useFrame((state) => {
        if (bodyRef.current) {
            // Swivel back and forth
            // range: +/- 0.5 radians
            bodyRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.8;
        }
    });

    return (
        <group position={position} rotation={rotation}>
            {/* Work Light illuminating the crane */}
            <pointLight position={[-5, 8, 5]} intensity={5} distance={30} color="#ffecd2" castShadow />

            {/* --- TRACKS --- */}
            <mesh position={[0, 1, 2]} castShadow receiveShadow>
                <boxGeometry args={[8, 2, 2.5]} />
                <meshStandardMaterial map={tracksTex} color="#888" roughness={0.7} />
            </mesh>
            <mesh position={[0, 1, -2]} castShadow receiveShadow>
                <boxGeometry args={[8, 2, 2.5]} />
                <meshStandardMaterial map={tracksTex} color="#888" roughness={0.7} />
            </mesh>
            {/* Axle/Base */}
            <mesh position={[0, 2, 0]}>
                <cylinderGeometry args={[2.5, 2.5, 2]} />
                <meshStandardMaterial color="#333" />
            </mesh>

            {/* --- BODY (ANIMATED) --- */}
            <group ref={bodyRef} position={[0, 3, 0]}>
                {/* Main Cabin House */}
                <mesh position={[-1.5, 2, 0]} castShadow>
                    <boxGeometry args={[7, 4, 5]} />
                    <meshStandardMaterial map={catPaintTex} roughness={0.5} metalness={0.2} />
                </mesh>
                {/* Operator Cab (Glass Box) */}
                <mesh position={[2.5, 2.5, 1.5]}>
                    <boxGeometry args={[2, 2.5, 1.5]} />
                    <meshStandardMaterial color="#111" metalness={0.9} roughness={0.1} opacity={0.8} transparent />
                </mesh>

                {/* --- ARM SYSTEM --- */}
                {/* Boom (Main Arm) - Angled Up */}
                <group position={[3, 1.5, 0]} rotation={[0, 0, Math.PI / 3.5]}>
                    <mesh position={[0, 5, 0]} castShadow>
                        <boxGeometry args={[1, 12, 1]} />
                        <meshStandardMaterial map={catPaintTex} roughness={0.5} />
                    </mesh>
                    {/* Hydraulic Piston Main */}
                    <mesh position={[-0.8, 3, 0]} rotation={[0, 0, -0.05]}>
                        <cylinderGeometry args={[0.2, 0.2, 6]} />
                        <meshStandardMaterial color="#95a5a6" metalness={0.8} roughness={0.2} />
                    </mesh>

                    {/* Stick (Forearm) - Angled Down/Out */}
                    <group position={[0, 11, 0]} rotation={[0, 0, -Math.PI / 2]}>
                        <mesh position={[0, 5, 0]} castShadow>
                            <boxGeometry args={[0.8, 10, 0.8]} />
                            <meshStandardMaterial map={catPaintTex} roughness={0.5} />
                        </mesh>

                        {/* Hydraulic Piston Stick */}
                        <mesh position={[-0.6, 2.5, 0]} rotation={[0, 0, 0.1]}>
                            <cylinderGeometry args={[0.15, 0.15, 5]} />
                            <meshStandardMaterial color="#95a5a6" metalness={0.8} roughness={0.2} />
                        </mesh>

                        {/* --- MAGNET --- */}
                        {/* Dangling Cable */}
                        <mesh position={[0, 10, 0]}>
                            <cylinderGeometry args={[0.04, 0.04, 4]} />
                            <meshStandardMaterial color="#111" />
                        </mesh>
                        {/* The Magnet Unit */}
                        <group position={[0, 12.5, 0]}>
                            <mesh castShadow>
                                <cylinderGeometry args={[1.8, 1.8, 0.8]} />
                                <meshStandardMaterial map={catPaintTex} color="#bdc3c7" metalness={0.8} />
                            </mesh>
                            {/* Magnetic Face */}
                            <mesh position={[0, -0.41, 0]} rotation={[Math.PI / 2, 0, 0]}>
                                <ringGeometry args={[0.5, 1.7, 32]} />
                                <meshStandardMaterial color="#111" />
                            </mesh>
                        </group>
                    </group>
                </group>
            </group>
        </group>
    );
}
