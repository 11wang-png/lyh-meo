import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { InstancedMesh, Object3D, Vector3, Color, MathUtils } from 'three';
import { Image as DreiImage, Sparkles, Float } from '@react-three/drei';
import * as THREE from 'three';
import { AppMode, HandData, HandGesture, PhotoData } from '../types';
import { PARTICLE_COUNT, TREE_HEIGHT, TREE_RADIUS_BOTTOM, SCATTER_RADIUS, COLORS, LERP_SPEED } from '../constants';

interface MagicTreeSceneProps {
  handData: HandData;
  mode: AppMode;
  userPhotos: PhotoData[];
}

const tempObject = new Object3D();

// Types for internal particle management
interface ExtendedParticleData {
  position: THREE.Vector3;
  targetTree: THREE.Vector3;
  targetScatter: THREE.Vector3;
  rotation: THREE.Euler;
  scale: number;
  color: THREE.Color;
  type: 'box' | 'sphere' | 'cylinder';
  meshIndex: number;
  currentPos: THREE.Vector3;
}

const MagicTreeScene: React.FC<MagicTreeSceneProps> = ({ handData, mode, userPhotos }) => {
  const boxMeshRef = useRef<InstancedMesh>(null);
  const sphereMeshRef = useRef<InstancedMesh>(null);
  const cylMeshRef = useRef<InstancedMesh>(null);
  
  const groupRef = useRef<THREE.Group>(null);

  // Generate Particle Data & Sort by type for instancing
  const { particles, counts } = useMemo(() => {
    const rawParticles: ExtendedParticleData[] = [];
    const counts = { box: 0, sphere: 0, cylinder: 0 };

    // Extra green variation for lush look
    const LUSH_GREEN = new Color('#1a6b35');

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // 1. Tree Formation (Cone: Bottom Wide, Top Narrow)
      const yTree = Math.random() * TREE_HEIGHT - (TREE_HEIGHT / 2);
      const hNorm = (yTree + (TREE_HEIGHT / 2)) / TREE_HEIGHT;
      const rTree = (1 - hNorm) * TREE_RADIUS_BOTTOM + Math.random() * 0.5;
      
      const theta = Math.random() * Math.PI * 2;
      const xTree = rTree * Math.cos(theta);
      const zTree = rTree * Math.sin(theta);

      // 2. Scatter Formation (Sphere/Cloud)
      const phi = Math.acos(-1 + (2 * i) / PARTICLE_COUNT);
      const thetaScatter = Math.sqrt(PARTICLE_COUNT * Math.PI) * phi;
      const rScatter = SCATTER_RADIUS * (0.6 + Math.random() * 0.6);
      const xScatter = rScatter * Math.cos(thetaScatter) * Math.sin(phi);
      const yScatter = rScatter * Math.sin(thetaScatter) * Math.sin(phi);
      const zScatter = rScatter * Math.cos(phi);

      // 3. Properties & Type Selection
      // REVISED LOGIC: Increase Greenery (Box)
      const rand = Math.random();
      let type: 'box' | 'sphere' | 'cylinder' = 'box';
      let color = COLORS.MATTE_GREEN;
      let scale = Math.random() * 0.3 + 0.1;

      // > 0.75 = 25% Ornaments (Spheres)
      // 0.65 - 0.75 = 10% Gold Bars (Cylinders)
      // < 0.65 = 65% Foliage (Boxes) -> Increased Green
      if (rand > 0.75) {
        // Ornaments
        type = 'sphere';
        // Mostly Gold, some Red
        color = Math.random() > 0.3 ? COLORS.GOLD : COLORS.RED;
        scale = Math.random() * 0.4 + 0.2;
      } else if (rand > 0.65) {
        // Gold Bars
        type = 'cylinder';
        color = COLORS.GOLD;
        scale = Math.random() * 0.4 + 0.2;
      } else {
         // Tree Foliage
         type = 'box';
         // Mix of greens for texture
         const gRand = Math.random();
         if (gRand > 0.6) color = COLORS.MATTE_GREEN;
         else if (gRand > 0.3) color = new THREE.Color('#0a3d1b'); // Dark Green
         else color = LUSH_GREEN; // Lighter/Lush Green
      }

      rawParticles.push({
        position: new Vector3(xTree, yTree, zTree),
        targetTree: new Vector3(xTree, yTree, zTree),
        targetScatter: new Vector3(xScatter, yScatter, zScatter),
        rotation: new THREE.Euler(Math.random()*Math.PI, Math.random()*Math.PI, 0),
        scale,
        color,
        type,
        meshIndex: 0, 
        currentPos: new Vector3(xScatter, yScatter, zScatter)
      });
    }

    // Sort by type
    rawParticles.sort((a, b) => a.type.localeCompare(b.type));

    // Assign indices
    rawParticles.forEach(p => {
      p.meshIndex = counts[p.type]++;
    });

    return { particles: rawParticles, counts };
  }, []);

  // Animation Loop
  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Global Group Rotation
    if (mode === AppMode.SCATTERED && handData.isPresent) {
        const targetRotY = handData.position.x * Math.PI * 0.5;
        const targetRotX = handData.position.y * (Math.PI / 4);
        
        groupRef.current.rotation.y = MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.05);
        groupRef.current.rotation.x = MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.05);
    } else if (mode === AppMode.TREE) {
        groupRef.current.rotation.y += delta * 0.1;
        groupRef.current.rotation.x = MathUtils.lerp(groupRef.current.rotation.x, 0, 0.05);
    }

    // Update Particles
    particles.forEach((p) => {
      const target = (mode === AppMode.SCATTERED || mode === AppMode.PHOTO_ZOOM) 
        ? p.targetScatter 
        : p.targetTree;

      p.currentPos.lerp(target, LERP_SPEED);

      const time = state.clock.elapsedTime;
      const noiseY = Math.sin(time + p.position.x * 0.5) * 0.02;
      
      tempObject.position.copy(p.currentPos);
      tempObject.position.y += noiseY;
      
      if (p.type === 'box') {
         tempObject.rotation.x = time * 0.5 + p.position.x;
         tempObject.rotation.y = time * 0.3 + p.position.z;
      } else {
         tempObject.rotation.copy(p.rotation);
      }

      tempObject.scale.setScalar(p.scale);

      if (p.type === 'cylinder') {
         tempObject.scale.set(p.scale * 0.5, p.scale * 2, p.scale * 0.5);
      }

      tempObject.updateMatrix();

      if (p.type === 'box' && boxMeshRef.current) {
        boxMeshRef.current.setMatrixAt(p.meshIndex, tempObject.matrix);
      } else if (p.type === 'sphere' && sphereMeshRef.current) {
        sphereMeshRef.current.setMatrixAt(p.meshIndex, tempObject.matrix);
      } else if (p.type === 'cylinder' && cylMeshRef.current) {
        cylMeshRef.current.setMatrixAt(p.meshIndex, tempObject.matrix);
      }
    });

    if (boxMeshRef.current) boxMeshRef.current.instanceMatrix.needsUpdate = true;
    if (sphereMeshRef.current) sphereMeshRef.current.instanceMatrix.needsUpdate = true;
    if (cylMeshRef.current) cylMeshRef.current.instanceMatrix.needsUpdate = true;
  });

  // Set Colors
  useEffect(() => {
    particles.forEach(p => {
        if (p.type === 'box' && boxMeshRef.current) boxMeshRef.current.setColorAt(p.meshIndex, p.color);
        if (p.type === 'sphere' && sphereMeshRef.current) sphereMeshRef.current.setColorAt(p.meshIndex, p.color);
        if (p.type === 'cylinder' && cylMeshRef.current) cylMeshRef.current.setColorAt(p.meshIndex, p.color);
    });
    if (boxMeshRef.current) boxMeshRef.current.instanceColor!.needsUpdate = true;
    if (sphereMeshRef.current) sphereMeshRef.current.instanceColor!.needsUpdate = true;
    if (cylMeshRef.current) cylMeshRef.current.instanceColor!.needsUpdate = true;
  }, [particles]);

  return (
    <group ref={groupRef}>
      {/* 1. Star at the Top */}
      <TreeStar mode={mode} />

      {/* 2. Cubes (Tree Foliage) */}
      <instancedMesh ref={boxMeshRef} args={[undefined, undefined, counts.box]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial 
            roughness={0.6} 
            metalness={0.2} 
        />
      </instancedMesh>

      {/* 3. Spheres (Ornaments) */}
      <instancedMesh ref={sphereMeshRef} args={[undefined, undefined, counts.sphere]}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial 
            roughness={0.1} 
            metalness={1.0} 
            emissive="#443300"
            emissiveIntensity={0.2}
            envMapIntensity={2}
        />
      </instancedMesh>

      {/* 4. Cylinders (Gold Bars) */}
      <instancedMesh ref={cylMeshRef} args={[undefined, undefined, counts.cylinder]}>
        <cylinderGeometry args={[1, 1, 1, 16]} />
        <meshStandardMaterial 
            roughness={0.2} 
            metalness={0.9} 
            emissive="#664400"
            emissiveIntensity={0.3}
        />
      </instancedMesh>

      {/* Photos */}
      <PhotoCloud photos={userPhotos} mode={mode} handData={handData} />

      {/* Atmospherics */}
      <Sparkles 
        count={300} 
        scale={SCATTER_RADIUS * 1.8} 
        size={6} 
        speed={0.2} 
        opacity={0.8} 
        color="#ffdd88" 
      />
      <pointLight position={[0, 0, 0]} intensity={2} color="#ffaa00" distance={15} decay={2} />
    </group>
  );
};

// --- Subcomponents ---

const TreeStar = ({ mode }: { mode: AppMode }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if(!meshRef.current) return;
    
    // Target position
    // TREE_HEIGHT is 16. Top is at y = 8.
    // In SCATTER mode, let's keep it somewhat central but high, or disperse it.
    // Let's keep it at the top to be the "North Star"
    const targetY = mode === AppMode.TREE ? (TREE_HEIGHT / 2) + 1 : 6;
    const target = new Vector3(0, targetY, 0);

    meshRef.current.position.lerp(target, 0.05);
    
    // Spin animation
    meshRef.current.rotation.y += 0.02;
    // Gentle bob
    meshRef.current.position.y += Math.sin(state.clock.elapsedTime * 2) * 0.005;
    
    // Pulse
    const s = 1.5 + Math.sin(state.clock.elapsedTime * 3) * 0.1;
    meshRef.current.scale.setScalar(s);
  });

  return (
    <mesh ref={meshRef}>
      <octahedronGeometry args={[1, 0]} /> 
      <meshStandardMaterial 
        color="#FFD700" 
        emissive="#FFD700" 
        emissiveIntensity={3} // Very bright
        toneMapped={false} // Make it glow in Bloom
      />
      {/* Light coming from the star */}
      <pointLight intensity={20} color="#FFD700" distance={10} decay={2} />
    </mesh>
  );
};

const PhotoCloud: React.FC<{ 
    photos: PhotoData[]; 
    mode: AppMode; 
    handData: HandData; 
}> = ({ photos, mode, handData }) => {
    
    const photoPositions = useMemo(() => {
        return photos.map((_, i) => {
            // Scatter
            const phi = Math.acos(-1 + (2 * i) / photos.length);
            const theta = Math.sqrt(photos.length * Math.PI) * phi;
            const rScatter = SCATTER_RADIUS * 0.85; 
            const sx = rScatter * Math.cos(theta) * Math.sin(phi);
            const sy = rScatter * Math.sin(theta) * Math.sin(phi);
            const sz = rScatter * Math.cos(phi);

            // Tree
            const hNorm = i / Math.max(photos.length, 1);
            const yTree = (hNorm * TREE_HEIGHT) - (TREE_HEIGHT / 2);
            const rTree = (1 - hNorm) * (TREE_RADIUS_BOTTOM + 2); 
            const thetaTree = i * 2.4;
            const tx = rTree * Math.cos(thetaTree);
            const tz = rTree * Math.sin(thetaTree);

            return {
                scatter: new Vector3(sx, sy, sz),
                tree: new Vector3(tx, yTree, tz)
            };
        });
    }, [photos]);

    const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);

    useEffect(() => {
        if (mode === AppMode.SCATTERED && handData.gesture === HandGesture.PINCH) {
            if (activePhotoIndex === null && photos.length > 0) {
                setActivePhotoIndex(Math.floor(Math.random() * photos.length));
            }
        } else if (mode === AppMode.TREE) {
            setActivePhotoIndex(null);
        }
    }, [handData.gesture, mode, activePhotoIndex, photos.length]);

    return (
        <group>
            {photos.map((photo, i) => (
                <PhotoItem 
                    key={photo.id}
                    url={photo.url}
                    targetPos={mode === AppMode.TREE ? photoPositions[i].tree : photoPositions[i].scatter}
                    isZoomed={mode === AppMode.PHOTO_ZOOM && activePhotoIndex === i}
                    mode={mode}
                    index={i}
                />
            ))}
        </group>
    );
};

const PhotoItem = ({ url, targetPos, isZoomed, mode, index }: any) => {
    const meshRef = useRef<THREE.Mesh>(null);
    const vec = new Vector3();

    useFrame((state, delta) => {
        if (!meshRef.current) return;

        let target = targetPos;
        let targetScale = 2.5; 

        if (isZoomed) {
            target = vec.set(0, 0, 20); 
            targetScale = 8;
            meshRef.current.lookAt(state.camera.position);
        } else {
             if (mode === AppMode.TREE) {
                 meshRef.current.lookAt(new Vector3(targetPos.x * 2, targetPos.y, targetPos.z * 2));
             } else {
                 meshRef.current.lookAt(state.camera.position);
             }
        }

        meshRef.current.position.lerp(target, 0.05);
        
        const currentScale = meshRef.current.scale.x;
        const newScale = MathUtils.lerp(currentScale, targetScale, 0.08);
        meshRef.current.scale.setScalar(newScale);

        if (mode === AppMode.SCATTERED && !isZoomed) {
            meshRef.current.position.y += Math.sin(state.clock.elapsedTime + index * 0.5) * 0.015;
            meshRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.5 + index) * 0.1;
        }
    });

    return (
        <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
            <DreiImage 
                ref={meshRef}
                url={url}
                transparent
                side={THREE.DoubleSide}
            />
            {meshRef.current && (
                 <mesh position={meshRef.current.position} rotation={meshRef.current.rotation} scale={[meshRef.current.scale.x * 1.05, meshRef.current.scale.y * 1.05, 0.05]}>
                    <boxGeometry />
                    <meshStandardMaterial color={COLORS.GOLD} metalness={1} roughness={0.2} />
                 </mesh>
            )}
        </Float>
    );
};

export default MagicTreeScene;