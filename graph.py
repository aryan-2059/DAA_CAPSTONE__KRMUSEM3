"""Graph algorithms (Phase 3): Dijkstra + nearest-neighbour TSP."""
import heapq
import itertools

INF = float("inf")


def build_adj(n, edges):
    """Undirected weighted graph as adjacency list. Nodes are 0..n-1."""
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        assert w >= 0, "Dijkstra needs non-negative weights"
        adj[u].append((v, w))
        adj[v].append((u, w))
    return adj


def dijkstra_heap(adj, src):
    """Binary-heap Dijkstra. O((V+E) log V). Returns (dist, parent)."""
    n = len(adj)
    dist, parent = [INF] * n, [None] * n
    dist[src] = 0
    pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:          # stale entry (lazy deletion)
            continue
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v], parent[v] = nd, u
                heapq.heappush(pq, (nd, v))
    return dist, parent


def dijkstra_array(adj, src):
    """Classic O(V^2 + E) Dijkstra (linear scan for the minimum).
    This is the version in the Lab 3 complexity table; kept for comparison."""
    n = len(adj)
    dist, parent, done = [INF] * n, [None] * n, [False] * n
    dist[src] = 0
    for _ in range(n):
        u, best = -1, INF
        for i in range(n):
            if not done[i] and dist[i] < best:
                u, best = i, dist[i]
        if u == -1:
            break
        done[u] = True
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v], parent[v] = dist[u] + w, u
    return dist, parent


def path_to(parent, target):
    """Rebuild src -> target path from the parent array."""
    path = []
    while target is not None:
        path.append(target)
        target = parent[target]
    return path[::-1]


def distance_matrix(adj, points, dijkstra=dijkstra_heap):
    """Run Dijkstra once from EACH key point (depot + destinations) and keep
    only the key-point columns. Result: a complete graph on k points.
    Cost: k * Dijkstra. Also returns parents so full road paths can be rebuilt."""
    dist, parents = {}, {}
    for s in points:
        d, p = dijkstra(adj, s)
        parents[s] = p
        for t in points:
            dist[(s, t)] = d[t]
    return dist, parents


def nearest_neighbour_tour(dist, depot, stops, return_to_depot=True):
    """Greedy TSP heuristic: always go to the closest unvisited stop.
    O(k^2). No optimality guarantee (can be ~O(log k) times worse)."""
    unvisited, tour, cur = set(stops), [depot], depot
    while unvisited:
        # tie-break on node id so results are reproducible
        nxt = min(unvisited, key=lambda x: (dist[(cur, x)], x))
        tour.append(nxt)
        unvisited.remove(nxt)
        cur = nxt
    if return_to_depot:
        tour.append(depot)
    return tour


def tour_length(dist, tour):
    return sum(dist[(a, b)] for a, b in zip(tour, tour[1:]))


def brute_force_tsp(dist, depot, stops, return_to_depot=True):
    """Exact TSP, O(k!) - only to measure NN's approximation gap on tiny inputs."""
    best, best_t = INF, None
    for perm in itertools.permutations(stops):
        t = [depot, *perm] + ([depot] if return_to_depot else [])
        L = tour_length(dist, t)
        if L < best:
            best, best_t = L, t
    return best_t, best


def expand_route(parents, tour):
    """Turn the key-point tour into the full node-by-node road route."""
    full = [tour[0]]
    for a, b in zip(tour, tour[1:]):
        full.extend(path_to(parents[a], b)[1:])
    return full


def arrival_times(dist, tour, speed_kmph):
    """Hours since departure at each stop of the tour."""
    t, out = 0.0, {tour[0]: 0.0}
    for a, b in zip(tour, tour[1:]):
        t += dist[(a, b)] / speed_kmph
        out.setdefault(b, t)      # first arrival (depot return does not overwrite)
    return out
