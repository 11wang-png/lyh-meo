import * as THREE from 'three';

export enum AppMode {
  TREE = 'TREE',
  SCATTERED = 'SCATTERED',
  PHOTO_ZOOM = 'PHOTO_ZOOM'
}

export enum HandGesture {
  NONE = 'NONE',
  OPEN_HAND = 'OPEN_HAND', // Scatter
  FIST = 'FIST', // Tree / Close
  PINCH = 'PINCH', // Grab/Zoom
  POINTING = 'POINTING'
}

export interface HandData {
  gesture: HandGesture;
  position: { x: number; y: number; z: number }; // Normalized -1 to 1
  rotation: number; // Approximate roll of hand
  isPresent: boolean;
}

export interface PhotoData {
  id: string;
  url: string;
  texture?: THREE.Texture;
}

export interface ParticleData {
  position: THREE.Vector3; // Current
  targetTree: THREE.Vector3; // Tree formation
  targetScatter: THREE.Vector3; // Scatter formation
  rotation: THREE.Euler;
  scale: number;
  color: THREE.Color;
  type: 'sphere' | 'box' | 'cone';
}