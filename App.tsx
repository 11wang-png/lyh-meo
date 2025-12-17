import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { Environment, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { v4 as uuidv4 } from 'uuid';

import HandTracker from './components/HandTracker';
import MagicTreeScene from './components/MagicTreeScene';
import { AppMode, HandData, HandGesture, PhotoData } from './types';
import { DEFAULT_PHOTOS } from './constants';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.TREE);
  const [handData, setHandData] = useState<HandData>({
    gesture: HandGesture.NONE,
    position: { x: 0, y: 0, z: 0 },
    rotation: 0,
    isPresent: false
  });
  
  const [photos, setPhotos] = useState<PhotoData[]>([]);

  // Initialize photos (Empty start)
  useEffect(() => {
    // No default photos
  }, []);

  // Handle Logic State Transitions based on Gestures
  useEffect(() => {
    if (!handData.isPresent) return;

    if (handData.gesture === HandGesture.FIST && mode !== AppMode.TREE) {
      setMode(AppMode.TREE);
    } 
    else if (handData.gesture === HandGesture.OPEN_HAND && mode === AppMode.TREE) {
      setMode(AppMode.SCATTERED);
    }
    else if (handData.gesture === HandGesture.PINCH && mode === AppMode.SCATTERED) {
      setMode(AppMode.PHOTO_ZOOM);
    }
    else if (handData.gesture === HandGesture.OPEN_HAND && mode === AppMode.PHOTO_ZOOM) {
      // Release zoom
      setMode(AppMode.SCATTERED);
    }
  }, [handData.gesture, handData.isPresent, mode]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      setPhotos(prev => [...prev, { id: uuidv4(), url }]);
    }
  };

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#02050a] via-[#0f0f15] to-[#1a0b0b] overflow-hidden">
      
      {/* 3D Scene */}
      <Canvas 
        camera={{ position: [0, 2, 28], fov: 40 }}
        dpr={[1, 2]}
        gl={{ 
          toneMapping: THREE.ReinhardToneMapping, 
          toneMappingExposure: 1.8,
          antialias: true 
        }}
      >
        <color attach="background" args={['#020202']} />
        
        {/* Cinematic Golden Lighting */}
        <ambientLight intensity={0.1} />
        {/* Main warm light */}
        <spotLight 
          position={[10, 20, 10]} 
          angle={0.3} 
          penumbra={0.5} 
          intensity={200} 
          color="#ffd700" 
          castShadow 
        />
        {/* Fill light */}
        <pointLight position={[-10, 0, -10]} intensity={50} color="#a61212" />
        {/* Backlight for rim effect */}
        <spotLight position={[0, 10, -20]} intensity={100} color="#ffaa00" />
        
        <Environment preset="sunset" background={false} blur={0.8} />

        <MagicTreeScene 
          handData={handData} 
          mode={mode} 
          userPhotos={photos}
        />

        {/* Post Processing for Cinematic Glow */}
        <EffectComposer disableNormalPass>
          <Bloom 
            luminanceThreshold={0.2} // Lower threshold to make gold glow
            mipmapBlur 
            intensity={1.2} 
            radius={0.5} 
            color="#fff8cc" // Warm bloom
          />
          <Noise opacity={0.02} />
          <Vignette eskil={false} offset={0.1} darkness={0.6} />
        </EffectComposer>

        <OrbitControls enableZoom={true} enablePan={false} maxPolarAngle={Math.PI / 1.5} />
      </Canvas>

      {/* Hand Tracking Logic */}
      <HandTracker onHandUpdate={setHandData} />

      {/* UI Overlay */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none p-6 flex flex-col justify-between z-10">
        
        {/* Header */}
        <header className="flex justify-between items-start pointer-events-auto">
          <div>
            <h1 className="text-5xl md:text-6xl font-serif text-transparent bg-clip-text bg-gradient-to-b from-[#fff5d6] via-[#d4af37] to-[#8a6e15] tracking-widest drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] filter">
              MERRY CHRISTMAS
            </h1>
            <p className="text-yellow-100/60 text-sm mt-2 font-light tracking-[0.3em] uppercase ml-1">
              Gesture Controlled Magic
            </p>
          </div>

          <div className="flex flex-col items-end gap-3">
            <label className="cursor-pointer group relative overflow-hidden">
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              <div className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-900/40 to-black/40 border border-yellow-500/40 rounded-full hover:border-yellow-400 hover:bg-yellow-900/60 transition-all duration-300 backdrop-blur-md shadow-[0_0_15px_rgba(212,175,55,0.2)] group-hover:shadow-[0_0_25px_rgba(212,175,55,0.4)]">
                <i className="fas fa-magic text-yellow-400 text-sm group-hover:rotate-12 transition-transform"></i>
                <span className="text-xs text-yellow-100 font-serif tracking-wider">ADD MEMORY</span>
              </div>
            </label>
            <div className="text-[10px] text-yellow-500/50 text-right font-mono tracking-widest">
              {photos.length} MEMORIES
            </div>
          </div>
        </header>

        {/* Instructions / Status */}
        <footer className="flex justify-between items-end pb-4">
          <div className="space-y-6">
            <div className="flex flex-col gap-3">
               <StatusItem 
                  active={handData.gesture === HandGesture.FIST} 
                  icon="fa-hand-fist" 
                  label="GATHER" 
                  desc="Make a fist to form the tree"
               />
               <StatusItem 
                  active={handData.gesture === HandGesture.OPEN_HAND} 
                  icon="fa-hand-sparkles" 
                  label="SCATTER" 
                  desc="Open hand to release magic"
               />
               <StatusItem 
                  active={handData.gesture === HandGesture.PINCH} 
                  icon="fa-hand-holding-heart" 
                  label="FOCUS" 
                  desc="Pinch to hold a memory"
               />
            </div>
          </div>
          
          <div className="text-right">
             <div className="text-3xl md:text-5xl font-serif font-bold text-white/5 tracking-widest">
                {mode === AppMode.TREE ? 'TREE FORM' : mode === AppMode.SCATTERED ? 'STARDUST' : 'MEMORY'}
             </div>
             <div className="flex items-center justify-end gap-2 mt-2">
                <div className={`w-2 h-2 rounded-full ${handData.isPresent ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-red-500'}`}></div>
                <div className="text-[10px] text-white/30 uppercase tracking-widest font-mono">
                  {handData.isPresent ? 'Sensor Active' : 'Sensor Idle'}
                </div>
             </div>
          </div>
        </footer>

      </div>
    </div>
  );
};

const StatusItem = ({ active, icon, label, desc }: any) => (
  <div className={`flex items-center gap-4 transition-all duration-700 ${active ? 'opacity-100 translate-x-4' : 'opacity-30 grayscale'}`}>
    <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 backdrop-blur-sm ${active ? 'bg-yellow-900/30 border-yellow-400 text-yellow-300 shadow-[0_0_15px_rgba(212,175,55,0.3)]' : 'border-white/10 text-white/20 bg-black/20'}`}>
      <i className={`fas ${icon} text-lg`}></i>
    </div>
    <div>
      <div className={`text-sm font-bold font-serif tracking-wider ${active ? 'text-yellow-400' : 'text-white/40'}`}>{label}</div>
      <div className="text-[10px] text-white/30 tracking-wide font-light">{desc}</div>
    </div>
  </div>
);

export default App;