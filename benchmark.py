"""Phase 4 - real runtime measurements (time.perf_counter, median of repeats)."""
import json, random, statistics, time
from sorting import merge_sort, bubble_sort, insertion_sort, parcel_priority_key
from knapsack import knapsack_01
from graph import build_adj, dijkstra_heap, dijkstra_array, distance_matrix, nearest_neighbour_tour
from planner import select_parcels


def med(fn, reps):
    ts = []
    for _ in range(reps):
        t = time.perf_counter(); fn(); ts.append(time.perf_counter() - t)
    return statistics.median(ts)


def make_parcels(n, V, rng):
    return [{"id": f"P{i}", "weight": rng.randint(1, 15), "profit": rng.randint(10, 100),
             "deadline": rng.randint(1, 48), "destination": rng.randint(1, V - 1)} for i in range(n)]


def make_graph(V, rng):
    edges = [(i, rng.randrange(i), rng.randint(1, 20)) for i in range(1, V)]
    edges += [tuple([*rng.sample(range(V), 2), rng.randint(1, 20)]) for _ in range(2 * V)]
    return edges


def main():
    rng = random.Random(42)
    res = {"stages": [], "sorting": [], "dijkstra": []}

    for n in [10, 25, 50, 100, 200, 400]:
        V, W = max(20, n), 4 * n                       # capacity grows with the fleet load
        parcels, edges = make_parcels(n, V, rng), make_graph(V, rng)
        adj = build_adj(V, edges); reps = 7 if n <= 100 else 3
        t_sort = med(lambda: merge_sort(parcels, parcel_priority_key), reps)
        sel, _, _, _, _ = select_parcels(parcels, W, 3)
        t_knap = med(lambda: knapsack_01([p["weight"] for p in parcels], [p["profit"] for p in parcels], W), reps)
        stops = sorted({p["destination"] for p in sel})
        t_mat = med(lambda: distance_matrix(adj, [0, *stops]), reps)
        dist, _ = distance_matrix(adj, [0, *stops])
        t_tsp = med(lambda: nearest_neighbour_tour(dist, 0, stops), reps)
        res["stages"].append(dict(n=n, V=V, W=W, k=len(stops), sort=t_sort, knapsack=t_knap, dijkstra_matrix=t_mat, tsp=t_tsp))
        print("stages", res["stages"][-1])

    for n in [100, 200, 400, 800, 1600, 3200]:
        data = [{"id": f"P{i}", "weight": 1, "profit": 1, "deadline": rng.randint(1, 10**6), "destination": 0} for i in range(n)]
        key = parcel_priority_key; reps = 3
        row = dict(n=n, merge=med(lambda: merge_sort(data, key), reps),
                   builtin=med(lambda: sorted(data, key=key), reps),
                   insertion=med(lambda: insertion_sort(data, key), 1 if n >= 1600 else reps),
                   bubble=med(lambda: bubble_sort(data, key), 1 if n >= 1600 else reps))
        res["sorting"].append(row); print("sorting", row)

    for V in [50, 100, 200, 400, 800, 1600]:
        adj = build_adj(V, make_graph(V, rng))
        row = dict(V=V, E=sum(len(a) for a in adj) // 2,
                   heap=med(lambda: dijkstra_heap(adj, 0), 7), array=med(lambda: dijkstra_array(adj, 0), 3))
        res["dijkstra"].append(row); print("dijkstra", row)

    json.dump(res, open("outputs/benchmark.json", "w"), indent=1)


if __name__ == "__main__":
    main()
