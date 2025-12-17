import { HandGesture } from '../types';

// Helper to calculate distance between two 3D points
const dist = (p1: any, p2: any) => {
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2) + Math.pow(p1.z - p2.z, 2)
  );
};

export const detectGesture = (landmarks: any[]): HandGesture => {
  if (!landmarks || landmarks.length === 0) return HandGesture.NONE;

  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];
  const wrist = landmarks[0];

  // 1. Detect PINCH (Thumb tip close to Index tip)
  const pinchDist = dist(thumbTip, indexTip);
  if (pinchDist < 0.05) {
    return HandGesture.PINCH;
  }

  // 2. Detect FIST (Fingertips close to wrist/palm center)
  // Check if tips are lower (y-axis inverted in some coords, but usually checking distance to wrist is safer)
  // Or simply check if fingers are folded.
  // A simple heuristic: Is the tip closer to the wrist than the PIP joint?
  const isFingerFolded = (tipIdx: number, pipIdx: number) => {
    return dist(landmarks[tipIdx], wrist) < dist(landmarks[pipIdx], wrist);
  };

  const indexFolded = isFingerFolded(8, 6);
  const middleFolded = isFingerFolded(12, 10);
  const ringFolded = isFingerFolded(16, 14);
  const pinkyFolded = isFingerFolded(20, 18);

  if (indexFolded && middleFolded && ringFolded && pinkyFolded) {
    return HandGesture.FIST;
  }

  // 3. Detect OPEN HAND (All fingers extended)
  if (!indexFolded && !middleFolded && !ringFolded && !pinkyFolded) {
    return HandGesture.OPEN_HAND;
  }

  return HandGesture.NONE;
};