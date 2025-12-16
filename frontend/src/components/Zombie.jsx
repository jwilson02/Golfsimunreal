import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';

const Zombie = () => {
    const group = useRef();
    const leftLeg = useRef();
    const rightLeg = useRef();
    const leftArm = useRef();
    const rightArm = useRef();

    const [direction] = useState(1); // 1 = Right
    const SPEED = 2.0; // Slower zombie shuffle
    const START_X = -35;
    const END_X = 35;
    const Z_POS = -5;

    useFrame((state, delta) => {
        if (!group.current) return;

        // Move
        group.current.position.x += SPEED * delta * direction;

        // Reset loop
        if (group.current.position.x > END_X) {
            group.current.position.x = START_X;
        }

        // Animation Time
        const t = state.clock.elapsedTime * 4; // Speed of animation cycle
        const bob = Math.abs(Math.sin(t)) * 0.1;

        // Body Bob
        group.current.position.y = bob;

        // Stiff Leg Swing (Opposite phases)
        if (leftLeg.current && rightLeg.current) {
            leftLeg.current.rotation.x = Math.sin(t) * 0.3;
            rightLeg.current.rotation.x = Math.sin(t + Math.PI) * 0.3;
        }

        // Outstretched Arms (Stiff shoulder sway, mostly fixed up)
        if (leftArm.current && rightArm.current) {
            // Arms pointed forward (around -90 deg X usually, but depends on rotation)
            // Adjusting for side-view orientation (Facing +X)
            // Arms should reach towards +X
            // Box is Z-oriented? Let's check rotation below.

            // Slight moan/breathing sway
            const armSway = Math.sin(t * 0.5) * 0.1;
            leftArm.current.rotation.z = Math.PI / 2 + armSway; // Reaching forward
            rightArm.current.rotation.z = Math.PI / 2 + armSway;
        }
    });

    return (
        // Rotate Y=PI/2 to face Right (+X)
        <group ref={group} position={[START_X, 0, Z_POS]} rotation={[0, Math.PI / 2, 0]}>

            {/* --- TORSO --- */}
            <mesh position={[0, 1.5, 0]}>
                <boxGeometry args={[0.6, 1.2, 0.4]} /> {/* Thinner width, standard height */}
                <meshStandardMaterial color="#304e6c" /> {/* Ripped Blue Shirt */}
            </mesh>

            {/* --- HEAD & FACE --- */}
            <group position={[0, 2.4, 0]}>
                {/* Head Shape */}
                <mesh>
                    <boxGeometry args={[0.5, 0.6, 0.5]} />
                    <meshStandardMaterial color="#6ab04c" /> {/* Rotten Green */}
                </mesh>
                {/* Eye Left */}
                <mesh position={[0.15, 0.1, 0.26]}>
                    <boxGeometry args={[0.1, 0.1, 0.05]} />
                    <meshStandardMaterial color="black" />
                </mesh>
                {/* Eye Right */}
                <mesh position={[-0.15, 0.1, 0.26]}>
                    <boxGeometry args={[0.1, 0.1, 0.05]} />
                    <meshStandardMaterial color="black" />
                </mesh>
                {/* Mouth */}
                <mesh position={[0, -0.15, 0.26]}>
                    <boxGeometry args={[0.3, 0.1, 0.05]} />
                    <meshStandardMaterial color="#2d3436" />
                </mesh>
            </group>

            {/* --- ARMS (Reaching Forward +Z relative to body, which is +X world) --- */}
            {/* Left Arm */}
            <group ref={leftArm} position={[0.4, 2.0, 0]}>
                {/* Pivot is at shoulder. Mesh is offset. */}
                {/* Using rotation Z to lift arm up. */}
                <mesh position={[0, 0.6, 0]} rotation={[0, 0, 0]}>
                    {/* Note: If rotating parent Z by 90deg, 'up' becomes 'left'. 
                We want arms sticking out FACE direction (Z in local space).
            */}
                    <boxGeometry args={[0.2, 1.2, 0.2]} />
                    <meshStandardMaterial color="#6ab04c" />
                </mesh>
            </group>
            {/* Retrying Arm Logic: Simple Box placement is easier than pivoting for now if just simple sway */}
            {/* Let's just place them explicitly sticking out */}
            <mesh position={[0.35, 1.8, 0.6]} rotation={[1.6, 0, 0]}>
                <boxGeometry args={[0.2, 1.2, 0.2]} />
                <meshStandardMaterial color="#6ab04c" />
            </mesh>
            <mesh position={[-0.35, 1.8, 0.6]} rotation={[1.6, 0.2, 0]}>
                <boxGeometry args={[0.2, 1.2, 0.2]} />
                <meshStandardMaterial color="#6ab04c" />
            </mesh>


            {/* --- LEGS --- */}
            {/* Left Leg */}
            <group ref={leftLeg} position={[0.2, 0.9, 0]}>
                <mesh position={[0, -0.45, 0]}>
                    <boxGeometry args={[0.25, 0.9, 0.3]} />
                    <meshStandardMaterial color="#2c3e50" /> {/* Dark Pants */}
                </mesh>
            </group>

            {/* Right Leg */}
            <group ref={rightLeg} position={[-0.2, 0.9, 0]}>
                <mesh position={[0, -0.45, 0]}>
                    <boxGeometry args={[0.25, 0.9, 0.3]} />
                    <meshStandardMaterial color="#2c3e50" />
                </mesh>
            </group>

        </group>
    );
};

export default Zombie;
