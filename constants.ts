import * as THREE from 'three';

// Colors
export const COLORS = {
  MATTE_GREEN: new THREE.Color('#0f5928'),
  GOLD: new THREE.Color('#FFD700'),
  RED: new THREE.Color('#C41E3A'),
  WHITE: new THREE.Color('#ffffff'),
  DARK_GREEN: new THREE.Color('#0a3d1b'),
};

// Scene Config
export const PARTICLE_COUNT = 800; // Increased density for better look
export const TREE_HEIGHT = 16;
export const TREE_RADIUS_BOTTOM = 6;
export const SCATTER_RADIUS = 20;

// Animation Speeds
export const LERP_SPEED = 0.04;
export const ROTATION_SPEED = 0.2;

// Default Photos (Empty as requested)
export const DEFAULT_PHOTOS: string[] = [];