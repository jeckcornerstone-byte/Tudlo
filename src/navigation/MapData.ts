/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Node {
  id: string;
  name: string;
  x: number; // Meters
  y: number; // Meters (Floor level or vertical)
  z: number; // Meters
  isMarker?: boolean;
  markerIndex?: number; // For MindAR target index
}

export interface Edge {
  from: string;
  to: string;
  distance: number;
}

export interface MapData {
  nodes: Node[];
  edges: Edge[];
}

export const DEFAULT_MAP: MapData = {
  nodes: [
    { id: 'entrance', name: 'Entrance', x: 0, y: 0, z: 0, isMarker: true, markerIndex: 0 },
    { id: 'hallway_1', name: 'Hallway Start', x: 0, y: 0, z: -5 },
    { id: 'hallway_2', name: 'Hallway Mid', x: 5, y: 0, z: -5 },
    { id: 'office_a', name: 'Office A', x: 5, y: 0, z: -10, isMarker: true, markerIndex: 1 },
    { id: 'restroom', name: 'Restroom', x: -5, y: 0, z: -5 },
    { id: 'cafeteria', name: 'Cafeteria', x: 10, y: 0, z: -5 },
  ],
  edges: [
    { from: 'entrance', to: 'hallway_1', distance: 5 },
    { from: 'hallway_1', to: 'hallway_2', distance: 5 },
    { from: 'hallway_1', to: 'restroom', distance: 5 },
    { from: 'hallway_2', to: 'office_a', distance: 5 },
    { from: 'hallway_2', to: 'cafeteria', distance: 5 },
  ],
};
