"""Dynamic input handler for reading parcels typed by the user and validate them."""

FORMAT_HELP = """\
How to enter a parcel (ONE parcel per line, 5 values separated by spaces):

    <id> <weight_kg> <profit> <deadline_hours> <destination_node>

    id                  any unique label without spaces, e.g. P1
    weight_kg           whole number, at least 1
    profit              whole number, at least 1
    deadline_hours      whole number, at least 1 (hours from departure)
    destination_node    node number from the city table above

Example:   P1 4 60 6 4
           (parcel P1, 4 kg, profit 60, due in 6 hours, deliver to node 4)

Commands:  list  = show parcels entered so far
           undo  = remove the last parcel
           help  = show this format again
           done  = finish and plan the route
"""


def parse_parcel_line(line, taken_ids, n_nodes):
    """Validate one typed line. Returns (parcel_dict, None) or (None, error_text)."""
    parts = line.replace(",", " ").split()
    if len(parts) != 5:
        return None, f"Expected 5 values but got {len(parts)}. Type 'help' to see the format."
    pid, w, p, d, dest = parts
    if pid in taken_ids:
        return None, f"ID '{pid}' is already used. Choose a different id."
    try:
        weight, profit, deadline, destination = int(w), int(p), int(d), int(dest)
    except ValueError:
        return None, "weight, profit, deadline and destination must be whole numbers (no decimals)."
    if weight < 1:
        return None, "weight must be at least 1 kg."
    if profit < 1:
        return None, "profit must be at least 1."
    if deadline < 1:
        return None, "deadline must be at least 1 hour."
    if not 0 <= destination < n_nodes:
        return None, f"destination must be a node number from 0 to {n_nodes - 1}."
    return {"id": pid, "weight": weight, "profit": profit,
            "deadline": deadline, "destination": destination}, None


def print_city_table(data):
    n = data["graph"]["n"]
    names = data.get("node_names", [str(i) for i in range(n)])
    print("\nCity nodes (use the NUMBER as the destination):")
    for i in range(n):
        tag = "   <- depot (courier starts here)" if i == data["depot"] else ""
        print(f"  {i:>2} : {names[i]}{tag}")
    print()


def ask_capacity(default):
    while True:
        raw = input(f"Box capacity in kg (press Enter for {default}): ").strip()
        if raw == "":
            return default
        if raw.isdigit() and int(raw) >= 1:
            return int(raw)
        print("  Please enter a whole number of at least 1.")


def collect_parcels(data):
    n = data["graph"]["n"]
    print_city_table(data)
    print(FORMAT_HELP)
    parcels = []
    while True:
        line = input(f"parcel #{len(parcels) + 1}> ").strip()
        cmd = line.lower()
        if cmd == "":
            continue
        if cmd == "done":
            if parcels:
                return parcels
            print("  Enter at least one parcel first.")
        elif cmd == "help":
            print(FORMAT_HELP)
        elif cmd == "list":
            if not parcels:
                print("  (no parcels yet)")
            for p in parcels:
                print(f"  {p['id']:<6} wt={p['weight']:<3} profit={p['profit']:<4} "
                      f"deadline={p['deadline']}h  -> node {p['destination']}")
        elif cmd == "undo":
            if parcels:
                print(f"  Removed {parcels.pop()['id']}.")
            else:
                print("  Nothing to undo.")
        else:
            parcel, err = parse_parcel_line(line, {p["id"] for p in parcels}, n)
            if err:
                print("  Error:", err)
            else:
                parcels.append(parcel)
                print(f"  Added {parcel['id']}.")


def build_user_dataset(base):
    capacity = ask_capacity(base["capacity"])
    parcels = collect_parcels(base)
    return dict(base, name="User-entered parcels", capacity=capacity, parcels=parcels)