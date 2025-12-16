import React, { useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export default function MouseController({ onShot }) {
    const { camera, gl } = useThree();

    // Add pointer events to canvas element
    React.useEffect(() => {
        const canvas = gl.domElement;

        const handlePointerDown = (e) => {
            // Only Left Click (0) triggers shot
            if (e.button !== 0) return;

            // Raycast to find ground point
            const raycaster = new THREE.Raycaster();
            const mouse = new THREE.Vector2(
                (e.clientX / window.innerWidth) * 2 - 1,
                -(e.clientY / window.innerHeight) * 2 + 1
            );
            raycaster.setFromCamera(mouse, camera);

            // Assume ground plane at y=0
            const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
            const target = new THREE.Vector3();
            raycaster.ray.intersectPlane(plane, target);

            if (target) {
                // Calculate Physics to hit target
                const start = new THREE.Vector3(0, 0, 0);
                const dist = start.distanceTo(target);

                // Calculate HLA (Horizontal Launch Angle)
                // -Z is forward. +X is Right.
                // atan2(x, -z) gives angle from Forward towards Right.
                // Positive Result means Target is Right.
                // App logic: Positive HLA is LEFT.
                // So HLA = -1 * degrees(atan2)

                const dx = target.x;
                const dz = target.z; // usually negative

                // Angle relative to -Z axis
                // atan2(dx, -dz): 
                // if x=10, z=-10 (Right-Forward): atan2(10, 10) = 45 deg.
                // We want HLA to be -45 (Right).
                // So -1 * radToDeg works.

                const thetaRad = Math.atan2(dx, -dz);
                const hlaDeg = -THREE.MathUtils.radToDeg(thetaRad);

                // Calculate Speed for 45 degree launch (Optimal)
                // Range = v^2 / g
                // v = sqrt(Range * g)
                const g = 9.8;
                const vMs = Math.sqrt(dist * g);
                const vMph = vMs * 2.23694; // Convert m/s to mph

                console.log(`🎯 Aiming at: [${target.x.toFixed(2)}, ${target.z.toFixed(2)}]`);
                console.log(`🚀 Firing: Speed=${vMph.toFixed(1)}mph, HLA=${hlaDeg.toFixed(1)}°`);

                onShot({
                    BallData: {
                        Speed: vMph,
                        VLA: 45, // Fixed 45 degree loft for arc
                        HLA: hlaDeg,
                        SpinAxis: 0,
                        TotalSpin: 2000
                    },
                    ShotData: {
                        CARRY: dist // Just for reference
                    }
                });
            }
        };

        canvas.addEventListener('pointerdown', handlePointerDown);
        return () => {
            canvas.removeEventListener('pointerdown', handlePointerDown);
        };
    }, [camera, gl, onShot]);

    return null; // Invisible controller
}
