"""Correctness evidence for Phase 4.  Run: python -m unittest discover -s tests -v"""
import itertools, os, random, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from sorting import merge_sort, bubble_sort, insertion_sort
from knapsack import knapsack_01
from graph import (build_adj, dijkstra_heap, dijkstra_array, distance_matrix,
                   nearest_neighbour_tour, brute_force_tsp, tour_length, INF)


def floyd(n, edges):
    d = [[INF]*n for _ in range(n)]
    for i in range(n): d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w); d[v][u] = min(d[v][u], w)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]: d[i][j] = d[i][k] + d[k][j]
    return d


def rand_graph(n, rng):
    edges = [(i, rng.randrange(i), rng.randint(1, 20)) for i in range(1, n)]  # spanning tree => connected
    for _ in range(n):
        u, v = rng.sample(range(n), 2); edges.append((u, v, rng.randint(1, 20)))
    return edges


class TestSorting(unittest.TestCase):
    def test_matches_builtin_and_stable(self):
        rng = random.Random(1)
        for _ in range(200):
            a = [(rng.randint(0, 9), i) for i in range(rng.randint(0, 40))]
            exp = sorted(a, key=lambda x: x[0])           # Python sort is stable
            for f in (merge_sort, bubble_sort, insertion_sort):
                self.assertEqual(f(a, key=lambda x: x[0]), exp)


class TestKnapsack(unittest.TestCase):
    def test_equals_brute_force(self):
        rng = random.Random(2)
        for _ in range(200):
            n = rng.randint(0, 9); cap = rng.randint(0, 25)
            w = [rng.randint(0, 10) for _ in range(n)]; p = [rng.randint(1, 50) for _ in range(n)]
            best = max(sum(p[i] for i in c) for r in range(n+1)
                       for c in itertools.combinations(range(n), r) if sum(w[i] for i in c) <= cap)
            got, idx, _ = knapsack_01(w, p, cap)
            self.assertEqual(got, best)
            self.assertLessEqual(sum(w[i] for i in idx), cap)
            self.assertEqual(sum(p[i] for i in idx), best)


class TestGraph(unittest.TestCase):
    def test_dijkstra_vs_floyd_warshall(self):
        rng = random.Random(3)
        for _ in range(60):
            n = rng.randint(2, 25); edges = rand_graph(n, rng); adj = build_adj(n, edges)
            fw = floyd(n, edges)
            for s in range(n):
                for f in (dijkstra_heap, dijkstra_array):
                    self.assertEqual(f(adj, s)[0], fw[s])

    def test_tour_is_valid_and_not_better_than_optimal(self):
        rng = random.Random(4)
        for _ in range(30):
            n = 12; adj = build_adj(n, rand_graph(n, rng))
            stops = rng.sample(range(1, n), 6)
            dist, _ = distance_matrix(adj, [0, *stops])
            t = nearest_neighbour_tour(dist, 0, stops)
            self.assertEqual(t[0], 0); self.assertEqual(t[-1], 0)
            self.assertEqual(sorted(t[1:-1]), sorted(stops))
            self.assertGreaterEqual(tour_length(dist, t), brute_force_tsp(dist, 0, stops)[1])


if __name__ == "__main__":
    unittest.main()
