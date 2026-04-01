/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapData, Node } from './MapData';

export function findPath(map: MapData, startId: string, endId: string): string[] | null {
  const distances: Record<string, number> = {};
  const previous: Record<string, string | null> = {};
  const nodes = new Set(map.nodes.map(n => n.id));

  for (const nodeId of nodes) {
    distances[nodeId] = Infinity;
    previous[nodeId] = null;
  }

  distances[startId] = 0;

  while (nodes.size > 0) {
    let closestNodeId: string | null = null;
    for (const nodeId of nodes) {
      if (closestNodeId === null || distances[nodeId] < distances[closestNodeId]) {
        closestNodeId = nodeId;
      }
    }

    if (closestNodeId === null || distances[closestNodeId] === Infinity) break;
    if (closestNodeId === endId) break;

    nodes.delete(closestNodeId);

    const neighbors = map.edges.filter(e => e.from === closestNodeId || e.to === closestNodeId);
    for (const edge of neighbors) {
      const neighborId = edge.from === closestNodeId ? edge.to : edge.from;
      if (!nodes.has(neighborId)) continue;

      const alt = distances[closestNodeId] + edge.distance;
      if (alt < distances[neighborId]) {
        distances[neighborId] = alt;
        previous[neighborId] = closestNodeId;
      }
    }
  }

  if (distances[endId] === Infinity) return null;

  const path: string[] = [];
  let curr: string | null = endId;
  while (curr !== null) {
    path.unshift(curr);
    curr = previous[curr];
  }

  return path;
}

export function getNodeById(map: MapData, id: string): Node | undefined {
  return map.nodes.find(n => n.id === id);
}
