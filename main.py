"""Mini-Courier Planner - run:  python main.py [data/sample_small.json]"""
import sys
from planner import load_dataset, run_pipeline
from graph import brute_force_tsp, tour_length
from sorting import merge_sort, parcel_priority_key
from input_handler import build_user_dataset

SAMPLE = "data/sample_small.json"


def run_report(data):
    # data = load_dataset(path)
    names = data.get("node_names", [str(i) for i in range(data["graph"]["n"])])
    sel, drop, table, route, times = run_pipeline(data)
    cap = data["capacity"]
    print(f"=== Mini-Courier Planner | {data['name']} ===")
    print(f"Box capacity: {cap} kg | Depot: {names[data['depot']]} | Speed: {data['speed_kmph']} km/h\n")

    print("[Phase 2] Parcels sorted by deadline (merge sort)")
    for p in merge_sort(data["parcels"], parcel_priority_key):
        print(f"  {p['id']:<4} deadline={p['deadline']:>2}h  wt={p['weight']}  profit={p['profit']:>3}  -> node {p['destination']}")

    print("\n[Phase 2] Selected for this trip (urgent first, then 0/1 DP)")
    for p in sel:
        print(f"  {p['id']:<4} wt={p['weight']}  profit={p['profit']}  dest={names[p['destination']]}")
    print(f"  Load: {sum(p['weight'] for p in sel)}/{cap} kg | Profit: {sum(p['profit'] for p in sel)}")
    print("  Left behind:", ", ".join(p["id"] for p in drop) or "none")
    if not sel:
        print("  Nothing could be loaded (every parcel is heavier than the box).") 

    if route["unreachable"]:
        print("\n[WARNING] Unreachable parcels removed:", ", ".join(route["unreachable"]))
    print("\n[Phase 3] Delivery tour (nearest-neighbour TSP over Dijkstra distances)")
    print("  Tour:", " -> ".join(str(n) for n in route["tour"]))
    print("  Full road route:", " -> ".join(str(n) for n in route["full_route"]))
    print(f"  Total route length: {route['length']} km")
    late = False
    print("  Stop  ArrivalHrs  Parcels(deadline)  Status")
    for s in route["stops"]:
        ps = [p for p in sel if p["destination"] == s]
        arr = route["arrivals"][s]
        ok = all(arr <= p["deadline"] for p in ps)
        late |= not ok
        info = ", ".join(f"{p['id']}({p['deadline']}h)" for p in ps)
        print(f"  {s:<5} {arr:>9.2f}  {info:<18} {'OK' if ok else 'LATE'}")
    print("  All deadlines met" if not late else "  WARNING: some deadlines missed")

    if 0 < len(route["stops"]) <= 8:
        _, opt = brute_force_tsp(route["dist"], data["depot"], route["stops"])
        gap = 100 * (route["length"] - opt) / opt if opt else 0.0
        print(f"\n[Check] Exact optimal tour = {opt} km | NN = {route['length']} km "
                f"| gap = {gap:.1f}%")
    print(f"\n[Timing] sort+knapsack = {times['sort+knapsack']*1e6:.0f} us, "
          f"dijkstra+tsp = {times['dijkstra+tsp']*1e6:.0f} us")


MENU = """
==============================
   MINI-COURIER PLANNER
==============================
  1. Static data   (built-in sample: 12-node city, 10 parcels)
  2. User input    (type your own parcels)
  3. Exit
"""


def menu_loop():
    while True:
        print(MENU)
        try:
            choice = input("Enter your choice (1/2/3): ").strip()
            if choice == "1":
                run_report(load_dataset(SAMPLE))
            elif choice == "2":
                run_report(build_user_dataset(load_dataset(SAMPLE)))
            elif choice == "3":
                print("Goodbye!")
                return
            else:
                print("Invalid choice. Please type 1, 2 or 3.")
        except (EOFError, KeyboardInterrupt):
            print("\nInput closed. Goodbye!")
            return


if __name__ == "__main__":
    if len(sys.argv) > 1:
        run_report(load_dataset(sys.argv[1]))
    else:
        menu_loop()
