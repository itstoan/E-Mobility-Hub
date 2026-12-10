export interface LatLng {
  lat: number;
  lng: number;
}

export interface GraphNode extends LatLng {
  id: string;
  label: string;
  hubId?: string;
}

export interface GraphEdge {
  from: string;
  to: string;
}

export interface CampusGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface AStarPathResult {
  nodeIds: string[];
  coordinates: LatLng[];
  totalDistanceMeters: number;
}

export interface AStarFromPositionResult extends AStarPathResult {
  entryNodeId: string;
  walkInDistanceMeters: number;
  roadDistanceMeters: number;
}

const EARTH_RADIUS_METERS = 6_371_000;

/**
 * Great-circle (Haversine) distance in meters between two geographic points.
 * Used as both edge weight g(n) and admissible heuristic h(n) for A*.
 */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function buildAdjacencyList(
  graph: CampusGraph,
  nodeMap: Map<string, GraphNode>,
): Map<string, Array<{ to: string; weight: number }>> {
  const adjacency = new Map<string, Array<{ to: string; weight: number }>>();
  for (const node of graph.nodes) {
    adjacency.set(node.id, []);
  }

  for (const edge of graph.edges) {
    const fromNode = nodeMap.get(edge.from);
    const toNode = nodeMap.get(edge.to);
    if (!fromNode || !toNode) continue;

    const weight = haversineMeters(fromNode, toNode);
    adjacency.get(edge.from)?.push({ to: edge.to, weight });
    adjacency.get(edge.to)?.push({ to: edge.from, weight });
  }

  return adjacency;
}

/**
 * A* shortest-path search over an undirected weighted campus road graph.
 * Edge weights and heuristic h(n) both use Haversine distance in meters.
 */
export function findShortestPathAStar(
  graph: CampusGraph,
  startNodeId: string,
  goalNodeId: string,
): AStarPathResult | null {
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const startNode = nodeMap.get(startNodeId);
  const goalNode = nodeMap.get(goalNodeId);
  if (!startNode || !goalNode) return null;

  if (startNodeId === goalNodeId) {
    return {
      nodeIds: [startNodeId],
      coordinates: [{ lat: startNode.lat, lng: startNode.lng }],
      totalDistanceMeters: 0,
    };
  }

  const adjacency = buildAdjacencyList(graph, nodeMap);

  const openSet = new Set<string>([startNodeId]);
  const closedSet = new Set<string>();
  const cameFrom = new Map<string, string>();

  const gScore = new Map<string, number>([[startNodeId, 0]]);
  const fScore = new Map<string, number>([
    [startNodeId, haversineMeters(startNode, goalNode)],
  ]);

  while (openSet.size > 0) {
    let currentId: string | null = null;
    let lowestF = Number.POSITIVE_INFINITY;

    for (const candidate of openSet) {
      const score = fScore.get(candidate) ?? Number.POSITIVE_INFINITY;
      if (score < lowestF) {
        lowestF = score;
        currentId = candidate;
      }
    }

    if (!currentId) break;

    if (currentId === goalNodeId) {
      const nodeIds: string[] = [currentId];
      let cursor = currentId;
      while (cameFrom.has(cursor)) {
        cursor = cameFrom.get(cursor)!;
        nodeIds.unshift(cursor);
      }

      const coordinates = nodeIds.map((id) => {
        const node = nodeMap.get(id)!;
        return { lat: node.lat, lng: node.lng };
      });

      return {
        nodeIds,
        coordinates,
        totalDistanceMeters: gScore.get(goalNodeId) ?? 0,
      };
    }

    openSet.delete(currentId);
    closedSet.add(currentId);

    const neighbors = adjacency.get(currentId) ?? [];
    const currentG = gScore.get(currentId) ?? Number.POSITIVE_INFINITY;

    for (const neighbor of neighbors) {
      if (closedSet.has(neighbor.to)) continue;

      const tentativeG = currentG + neighbor.weight;
      const existingG = gScore.get(neighbor.to) ?? Number.POSITIVE_INFINITY;

      if (tentativeG < existingG) {
        cameFrom.set(neighbor.to, currentId);
        gScore.set(neighbor.to, tentativeG);
        const neighborNode = nodeMap.get(neighbor.to)!;
        fScore.set(
          neighbor.to,
          tentativeG + haversineMeters(neighborNode, goalNode),
        );
        openSet.add(neighbor.to);
      }
    }
  }

  return null;
}

export function findNearestGraphNode(
  graph: CampusGraph,
  position: LatLng,
): { node: GraphNode; distanceMeters: number } | null {
  if (graph.nodes.length === 0) return null;

  let nearest = graph.nodes[0];
  let bestDist = haversineMeters(position, nearest);

  for (let i = 1; i < graph.nodes.length; i++) {
    const candidate = graph.nodes[i];
    const dist = haversineMeters(position, candidate);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = candidate;
    }
  }

  return { node: nearest, distanceMeters: bestDist };
}

/**
 * Computes the shortest A* path from any arbitrary (lat, lng) starting point
 * to a target graph node (such as a Mobility Hub) by connecting the arbitrary
 * starting point to the nearest road-network node.
 */
export function findShortestPathFromPosition(
  graph: CampusGraph,
  startPosition: LatLng,
  goalNodeId: string,
): AStarFromPositionResult | null {
  const nearest = findNearestGraphNode(graph, startPosition);
  if (!nearest) return null;

  const roadPath = findShortestPathAStar(graph, nearest.node.id, goalNodeId);
  if (!roadPath) return null;

  const walkInDistanceMeters = nearest.distanceMeters;
  const shouldPrependStart = walkInDistanceMeters > 5;
  const coordinates = shouldPrependStart
    ? [startPosition, ...roadPath.coordinates]
    : roadPath.coordinates;

  return {
    entryNodeId: nearest.node.id,
    nodeIds: roadPath.nodeIds,
    coordinates,
    walkInDistanceMeters,
    roadDistanceMeters: roadPath.totalDistanceMeters,
    totalDistanceMeters: walkInDistanceMeters + roadPath.totalDistanceMeters,
  };
}
