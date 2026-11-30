import type { LocationId } from '../../config/config';

export type ShotPresetName = 'wide' | 'medium' | 'close';

export interface CameraPreset {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

/**
 * Every location in the Bramblebrook World Kit provides at least 3 carefully
 * framed vertical (9:16) camera presets: wide, medium, and close.
 */
export const LOCATION_CAMERAS: Record<LocationId, Record<ShotPresetName, CameraPreset>> = {
  town_square: {
    wide: { position: [10.8, 9.2, 16.0], lookAt: [0, 3.6, -3.5], fov: 48 },
    medium: { position: [0.6, 2.5, 8.6], lookAt: [0, 2.0, -1.0], fov: 44 },
    close: { position: [0.0, 1.75, 4.4], lookAt: [0, 1.55, 1.5], fov: 40 },
  },
  main_street: {
    wide: { position: [0.0, 3.4, 15.8], lookAt: [0, 2.3, -6.0], fov: 52 },
    medium: { position: [2.8, 2.2, 7.2], lookAt: [-1.5, 1.8, -1.5], fov: 44 },
    close: { position: [0.4, 1.7, 4.2], lookAt: [0, 1.55, 1.2], fov: 38 },
  },
  house: {
    wide: { position: [4.8, 3.5, 6.4], lookAt: [-0.8, 1.7, -2.0], fov: 52 },
    medium: { position: [1.8, 2.2, 4.4], lookAt: [-0.2, 1.4, -1.2], fov: 45 },
    close: { position: [0.0, 1.65, 2.8], lookAt: [0, 1.45, 0.0], fov: 40 },
  },
  school_hall: {
    wide: { position: [5.4, 3.8, 6.8], lookAt: [-0.4, 2.0, -3.2], fov: 50 },
    medium: { position: [1.2, 2.3, 4.2], lookAt: [0, 1.8, -3.5], fov: 44 },
    close: { position: [0.0, 1.7, 2.9], lookAt: [0, 1.5, -0.2], fov: 40 },
  },
  park: {
    wide: { position: [8.6, 6.4, 11.4], lookAt: [-0.4, 1.5, -2.0], fov: 48 },
    medium: { position: [2.6, 2.2, 6.8], lookAt: [-0.5, 1.4, -1.0], fov: 44 },
    close: { position: [0.2, 1.65, 3.8], lookAt: [0, 1.5, 0.8], fov: 40 },
  },
  spooky_alley: {
    wide: { position: [0.0, 2.8, 11.4], lookAt: [0, 2.4, -4.8], fov: 48 },
    medium: { position: [1.8, 2.0, 6.4], lookAt: [0, 1.7, -2.0], fov: 44 },
    close: { position: [0.0, 1.65, 3.8], lookAt: [0, 1.5, 0.8], fov: 40 },
  },
  town_entrance: {
    wide: { position: [0.0, 3.4, 15.2], lookAt: [0, 2.8, -3.5], fov: 48 },
    medium: { position: [2.4, 2.2, 8.2], lookAt: [0, 2.0, -1.5], fov: 44 },
    close: { position: [0.0, 1.7, 4.4], lookAt: [0, 1.5, 1.2], fov: 40 },
  },
  control_room: {
    wide: { position: [0.0, 3.6, 12.8], lookAt: [0, 2.7, -4.5], fov: 52 },
    medium: { position: [2.6, 2.4, 6.0], lookAt: [0, 2.2, -2.5], fov: 45 },
    close: { position: [0.0, 1.85, 3.6], lookAt: [0, 1.75, 0.2], fov: 40 },
  },
  lantern_bridge: {
    wide: { position: [0.2, 3.4, 11.4], lookAt: [0, 2.4, -2.5], fov: 50 },
    medium: { position: [1.4, 2.2, 6.4], lookAt: [0, 1.85, 0.0], fov: 44 },
    close: { position: [0.2, 1.8, 4.0], lookAt: [0, 1.65, 0.5], fov: 40 },
  },
  treehouse_meadow: {
    wide: { position: [1.8, 3.8, 12.2], lookAt: [0.2, 2.6, -3.5], fov: 50 },
    medium: { position: [1.6, 2.2, 6.8], lookAt: [0, 1.8, -1.5], fov: 44 },
    close: { position: [0.2, 1.8, 4.0], lookAt: [0, 1.6, 0.5], fov: 40 },
  },
  bramblebrook_jail: {
    wide: { position: [0.0, 2.5, 6.8], lookAt: [0, 2.1, -2.2], fov: 50 },
    medium: { position: [0.4, 2.0, 5.2], lookAt: [0, 1.75, -1.2], fov: 46 },
    close: { position: [0.0, 1.85, 3.6], lookAt: [0, 1.68, -0.2], fov: 42 },
  },
  sunflower_cafe: {
    wide: { position: [0.6, 3.2, 11.6], lookAt: [0, 2.2, -2.8], fov: 50 },
    medium: { position: [1.6, 2.2, 6.8], lookAt: [0, 1.75, -1.0], fov: 44 },
    close: { position: [0.2, 1.8, 4.0], lookAt: [0, 1.65, 0.5], fov: 40 },
  },
};
