// @ts-nocheck
import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { eventBus } from '../../core/event_bus.ts';
import { identityCore } from '../../core/identity/IdentityCore.ts';

/**
 * PIXI V0 [SINGULARITY] Space Sphere (The Neural Iris) — Neon Dotted Edition
 */

const NeuralIris = () => {
  const meshRef = useRef<THREE.Group>(null!);
  const [magnitude, setMagnitude] = useState(0);
  const [persona, setPersona] = useState(identityCore.manager.getIdentity().system_name);

  useEffect(() => {
    const unsubAudio = eventBus.on('interface:audio:pulse', (data: any) => {
      setMagnitude(data.magnitude);
    });
    const unsubPersona = eventBus.on('persona:changed', (e: any) => {
      setPersona(e.payload.to);
    });
    return () => {
      unsubAudio();
      unsubPersona();
    };
  }, []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (meshRef.current) {
      meshRef.current.rotation.y = time * 0.2;
      meshRef.current.rotation.z = time * 0.1;

      const targetScale = 1 + magnitude * 5;
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    }
  });

  const color = persona === 'PIXI' ? '#FF4081' : '#00E5FF';

  return (
    <group ref={meshRef}>
      <points>
        <sphereGeometry args={[1, 128, 128]} />
        <pointsMaterial 
          color={color} 
          size={0.012} 
          sizeAttenuation={true} 
          transparent 
          opacity={0.9} 
          blending={THREE.AdditiveBlending}
        />
      </points>
      {/* Outer Halo / Glow Layer */}
      <points rotation={[0, Math.PI / 4, 0]}>
        <sphereGeometry args={[1.05, 64, 64]} />
        <pointsMaterial 
          color={color} 
          size={0.008} 
          sizeAttenuation={true} 
          transparent 
          opacity={0.3} 
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
};

export const SpaceSphere: React.FC = () => {
  return (
    <div className="space-sphere-container" style={{ width: '100%', height: '100%', background: 'transparent' }}>
      <Canvas camera={{ position: [0, 0, 3] }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={2} />
        <NeuralIris />
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.5, 0.005, 16, 100]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.1} />
        </mesh>
      </Canvas>
    </div>
  );
};

export default SpaceSphere;

