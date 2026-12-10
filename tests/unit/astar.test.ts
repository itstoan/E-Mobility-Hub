import { describe, expect, it } from 'vitest';
import {
  findNearestGraphNode,
  findShortestPathAStar,
  findShortestPathFromPosition,
  haversineMeters,
} from '../../src/utils/astar';
import {
  HUB_MAP_LOCATIONS,
  VNU_HCM_CAMPUS_GRAPH,
} from '../../src/data/mock/campusMapData';

describe('A* shortest-path algorithm (VNU-HCM campus graph)', () => {
  it('returns zero distance when start and goal nodes are identical', () => {
    const result = findShortestPathAStar(
      VNU_HCM_CAMPUS_GRAPH,
      'N-HUB-A',
      'N-HUB-A',
    );
    expect(result).not.toBeNull();
    expect(result?.nodeIds).toEqual(['N-HUB-A']);
    expect(result?.totalDistanceMeters).toBe(0);
  });

  it('finds a valid shortest path between Hub A and Hub C', () => {
    const result = findShortestPathAStar(
      VNU_HCM_CAMPUS_GRAPH,
      'N-HUB-A',
      'N-HUB-C',
    );
    expect(result).not.toBeNull();
    expect(result!.nodeIds[0]).toBe('N-HUB-A');
    expect(result!.nodeIds[result!.nodeIds.length - 1]).toBe('N-HUB-C');
    expect(result!.nodeIds.length).toBeGreaterThanOrEqual(3);

    const straightLine = haversineMeters(
      HUB_MAP_LOCATIONS['HUB-A'],
      HUB_MAP_LOCATIONS['HUB-C'],
    );
    expect(result!.totalDistanceMeters).toBeGreaterThanOrEqual(straightLine);
  });

  it('computes a path from an arbitrary coordinate on campus to a target Hub', () => {
    const arbitraryPoint = { lat: 10.8762, lng: 106.8018 };
    const nearest = findNearestGraphNode(VNU_HCM_CAMPUS_GRAPH, arbitraryPoint);
    expect(nearest).not.toBeNull();

    const result = findShortestPathFromPosition(
      VNU_HCM_CAMPUS_GRAPH,
      arbitraryPoint,
      'N-HUB-B',
    );
    expect(result).not.toBeNull();
    expect(result!.entryNodeId).toBe(nearest!.node.id);
    expect(result!.nodeIds[result!.nodeIds.length - 1]).toBe('N-HUB-B');
    expect(result!.totalDistanceMeters).toBeCloseTo(
      result!.walkInDistanceMeters + result!.roadDistanceMeters,
      5,
    );
  });

  it('returns null when goal node does not exist', () => {
    const result = findShortestPathAStar(
      VNU_HCM_CAMPUS_GRAPH,
      'N-HUB-A',
      'NON-EXISTENT',
    );
    expect(result).toBeNull();
  });
});
