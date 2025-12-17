import React, { useEffect, useRef } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HandData, HandGesture } from '../types';
import { detectGesture } from '../services/gestureRecognition';

interface HandTrackerProps {
  onHandUpdate: (data: HandData) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onHandUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>();

  useEffect(() => {
    const initHandLandmarker = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );
      
      landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });

      startWebcam();
    };

    initHandLandmarker();

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startWebcam = async () => {
    if (!videoRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      videoRef.current.addEventListener("loadeddata", predictWebcam);
    } catch (err) {
      console.error("Error accessing webcam:", err);
    }
  };

  const predictWebcam = () => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;

    if (video && landmarker) {
      if (video.currentTime > 0 && !video.paused && !video.ended) {
        const startTimeMs = performance.now();
        const results = landmarker.detectForVideo(video, startTimeMs);

        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0]; // First hand
          const gesture = detectGesture(landmarks);
          
          // Calculate average position (Palm center approx)
          const wrist = landmarks[0];
          const indexMcp = landmarks[5];
          const centerX = (wrist.x + indexMcp.x) / 2;
          const centerY = (wrist.y + indexMcp.y) / 2;
          
          // Calculate rough rotation (Roll) using Wrist and Index MCP
          // Use Z to approximate tilt if needed, but simple atan2 for 2D rotation
          const dx = indexMcp.x - wrist.x;
          const dy = indexMcp.y - wrist.y;
          const rotation = Math.atan2(dy, dx); 

          // Map coordinates: MediaPipe is (0,0) top-left to (1,1) bottom-right
          // We want -1 to 1 centered.
          // Note: Video is mirrored usually? We'll mirror X.
          const x = (1 - centerX) * 2 - 1; 
          const y = -(centerY * 2 - 1); // Invert Y for 3D world
          
          onHandUpdate({
            gesture,
            position: { x, y, z: 0 },
            rotation,
            isPresent: true
          });
        } else {
          onHandUpdate({
            gesture: HandGesture.NONE,
            position: { x: 0, y: 0, z: 0 },
            rotation: 0,
            isPresent: false
          });
        }
      }
    }
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <div className="fixed top-4 right-4 z-50 w-32 h-24 bg-black/50 border border-gold-500/30 rounded-lg overflow-hidden hidden md:block opacity-50 hover:opacity-100 transition-opacity">
       {/* Hidden video element for processing, visible for debugging if needed */}
       <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover transform -scale-x-100" // Mirror for user feel
      />
      <div className="absolute bottom-0 w-full text-center text-[10px] text-white bg-black/60">
        Camera Input
      </div>
    </div>
  );
};

export default HandTracker;