"""Integration layer: ties sorting -> knapsack -> Dijkstra -> TSP together."""
import json
import time

from sorting import merge_sort, parcel_priority_key
from knapsack import knapsack_01
from graph import (build_adj, distance_matrix, nearest_neighbour_tour,
                   tour_length, expand_route, arrival_times, dijkstra_heap, INF)


def load_dataset(path):
    with open(path) as f:
        return json.load(f)


def select_parcels(parcels, capacity, urgent_hours):
    """Design decision (documented in the report):
      1. Sort by deadline (merge sort).
      2. Parcels with deadline <= urgent_hours are MANDATORY: loaded first, in
         priority order, while they fit. (Otherwise DP could drop an urgent
         low-profit parcel - realistic couriers cannot.)
      3. 0/1 knapsack DP fills the remaining capacity with maximum profit.
    Returns (selected, dropped, dp_table, remaining_capacity_for_dp, items_for_dp).
    """
    ordered = merge_sort(parcels, key=parcel_priority_key)
    mandatory, optional, used = [], [], 0
    for p in ordered:
        if p["deadline"] <= urgent_hours and used + p["weight"] <= capacity:
            mandatory.append(p)
            used += p["weight"]
        else:
            optional.append(p)
    rem = capacity - used
    best, idx, table = knapsack_01([p["weight"] for p in optional],
                                   [p["profit"] for p in optional], rem)
    chosen = [optional[i] for i in idx]
    selected = mandatory + chosen
    dropped = [p for p in optional if p not in chosen]
    return selected, dropped, table, rem, optional


def plan_route(data, selected, return_to_depot=True):
    adj = build_adj(data["graph"]["n"], data["graph"]["edges"])
    depot = data["depot"]
    stops = sorted({p["destination"] for p in selected} - {depot})
    dist, parents = distance_matrix(adj, [depot, *stops])
    tour = nearest_neighbour_tour(dist, depot, stops, return_to_depot)
    return {
        "adj": adj, "stops": stops, "dist": dist, "parents": parents,
        "tour": tour, "length": tour_length(dist, tour),
        "full_route": expand_route(parents, tour),
        "arrivals": arrival_times(dist, tour, data["speed_kmph"]),
    }


def run_pipeline(data, return_to_depot=True, timer=time.perf_counter):
    """Run every stage and record its wall-clock time (seconds).
    Parcels whose destination cannot be reached from the depot are filtered out
    first (one extra Dijkstra) and reported in route["unreachable"]; without this
    check the tour length silently becomes infinity."""
    times = {}
    adj = build_adj(data["graph"]["n"], data["graph"]["edges"])
    d0, _ = dijkstra_heap(adj, data["depot"])
    unreachable = [p["id"] for p in data["parcels"] if d0[p["destination"]] == INF]
    work = dict(data, parcels=[p for p in data["parcels"] if d0[p["destination"]] != INF])
    t0 = timer()
    selected, dropped, table, rem, opt = select_parcels(
        work["parcels"], work["capacity"], work["urgent_hours"])
    times["sort+knapsack"] = timer() - t0
    t0 = timer()
    route = plan_route(work, selected, return_to_depot)
    times["dijkstra+tsp"] = timer() - t0
    route["unreachable"] = unreachable
    return selected, dropped, table, route, times
