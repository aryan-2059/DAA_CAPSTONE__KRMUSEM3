import json, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image, ImageDraw, ImageFont
from planner import load_dataset, run_pipeline

C = dict(a="#1f5fa8", b="#d95f02", c="#1b9e77", d="#7b3294", g="#555555")
plt.rcParams.update({"font.size": 11, "axes.spines.top": False, "axes.spines.right": False,
                     "axes.grid": True, "grid.alpha": .25, "figure.dpi": 150})
R = json.load(open("outputs/benchmark.json"))

# 1. stage runtimes
S = R["stages"]; n = [r["n"] for r in S]
fig, ax = plt.subplots(figsize=(7, 4.2))
for key, lab, col in [("sort", "Merge sort", C["a"]), ("knapsack", "0/1 Knapsack DP", C["b"]),
                      ("dijkstra_matrix", "Dijkstra x k (distance matrix)", C["c"]), ("tsp", "Nearest-neighbour TSP", C["d"])]:
    ax.plot(n, [r[key] * 1000 for r in S], "o-", label=lab, color=col)
ax.set_xscale("log"); ax.set_yscale("log"); ax.set_xlabel("Number of parcels n (graph has max(20,n) nodes, capacity = 4n)")
ax.set_ylabel("Median runtime (ms, log scale)"); ax.set_title("Runtime of each pipeline stage"); ax.legend(frameon=False, fontsize=9)
fig.tight_layout(); fig.savefig("figures/fig_stages.png"); plt.close()

# 2. sorting
S2 = R["sorting"]; n2 = [r["n"] for r in S2]
fig, ax = plt.subplots(figsize=(7, 4.2))
for key, lab, col, st in [("bubble", "Bubble sort", C["b"], "o-"), ("insertion", "Insertion sort", C["d"], "s-"),
                          ("merge", "Merge sort (ours)", C["a"], "^-"), ("builtin", "Python sorted() (reference)", C["g"], "x--")]:
    ax.plot(n2, [r[key] * 1000 for r in S2], st, label=lab, color=col)
ax.set_xscale("log"); ax.set_yscale("log"); ax.set_xlabel("Number of parcels n"); ax.set_ylabel("Median runtime (ms, log scale)")
ax.set_title("Sorting parcels: O(n^2) vs O(n log n)"); ax.legend(frameon=False, fontsize=9)
fig.tight_layout(); fig.savefig("figures/fig_sorting.png"); plt.close()

# 3. dijkstra
S3 = R["dijkstra"]
fig, ax = plt.subplots(figsize=(7, 4.2))
ax.plot([r["V"] for r in S3], [r["array"] * 1000 for r in S3], "o-", color=C["b"], label="Array Dijkstra  O(V^2+E)")
ax.plot([r["V"] for r in S3], [r["heap"] * 1000 for r in S3], "s-", color=C["a"], label="Heap Dijkstra  O((V+E) log V)")
ax.set_xscale("log"); ax.set_yscale("log"); ax.set_xlabel("Vertices V (E = 3V)"); ax.set_ylabel("Median runtime, one source (ms)")
ax.set_title("Dijkstra implementations"); ax.legend(frameon=False)
fig.tight_layout(); fig.savefig("figures/fig_dijkstra.png"); plt.close()

# 4. city + route
data = load_dataset("data/sample_small.json"); sel, drop, table, route, _ = run_pipeline(data)
pos = {0: (0, 0), 1: (1.4, 1.2), 2: (-2.2, 1.6), 3: (1.0, -0.4), 4: (2.6, -1.6), 5: (3.4, -3.2), 6: (-1.0, -4.2),
       7: (-3.0, -.6), 8: (1.4, -3.0), 9: (-3.6, 3.4), 10: (-1.4, 3.8), 11: (4.8, -1.2)}
names = data["node_names"]
used = set(zip(route["full_route"], route["full_route"][1:])) | set(zip(route["full_route"][1:], route["full_route"]))
fig, ax = plt.subplots(figsize=(7.6, 5.6)); ax.axis("off")
for u, v, w in data["graph"]["edges"]:
    hit = (u, v) in used
    ax.plot(*zip(pos[u], pos[v]), color=C["b"] if hit else "#bbbbbb", lw=3.2 if hit else 1.2, zorder=1)
    mx, my = (pos[u][0] + pos[v][0]) / 2, (pos[u][1] + pos[v][1]) / 2
    ax.text(mx, my, str(w), fontsize=8, ha="center", va="center", bbox=dict(fc="white", ec="none", pad=.6), zorder=2)
stops = set(route["stops"])
for k, (x, y) in pos.items():
    col = C["g"] if k == 0 else (C["a"] if k in stops else "#e6e6e6")
    ax.scatter(x, y, s=520, color=col, zorder=3, ec="black", lw=.8)
    ax.text(x, y, str(k), ha="center", va="center", color="white" if k in stops or k == 0 else "black", fontweight="bold", zorder=4)
    ax.text(x, y - .52, names[k], ha="center", fontsize=7.5, zorder=4)
order = {s: i for i, s in enumerate(route["tour"][1:-1], 1)}
for s, i in order.items():
    ax.text(pos[s][0] + .33, pos[s][1] + .33, f"#{i}", color=C["b"], fontweight="bold", fontsize=10)
ax.set_title(f"City graph and delivery route (total {route['length']} km)\ngrey = depot, blue = delivery stop, orange = road driven, #n = visit order", fontsize=10)
fig.tight_layout(); fig.savefig("figures/fig_city_route.png"); plt.close()

# 5. DP table heatmap (items left after mandatory parcels)
from planner import select_parcels
_, _, tbl, rem, opt = select_parcels(data["parcels"], data["capacity"], data["urgent_hours"])
fig, ax = plt.subplots(figsize=(8, 4.2))
ax.imshow(tbl, cmap="Blues", aspect="auto"); ax.grid(False)
for i, row in enumerate(tbl):
    for j, v in enumerate(row):
        ax.text(j, i, v, ha="center", va="center", fontsize=7, color="white" if v > max(map(max, tbl)) * .6 else "black")
ax.set_xticks(range(rem + 1)); ax.set_yticks(range(len(opt) + 1))
ax.set_yticklabels(["(none)"] + [f"{p['id']} w{p['weight']} p{p['profit']}" for p in opt], fontsize=8)
ax.set_xlabel(f"Remaining capacity w (0..{rem} kg)"); ax.set_title("DP table dp[i][w] - best profit using first i optional parcels")
fig.tight_layout(); fig.savefig("figures/fig_dp_table.png"); plt.close()

# 6. terminal "screenshots"
def shot(txt, out, title):
    lines = open(txt).read().rstrip().split("\n")
    f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 15)
    w = max(int(f.getlength(l)) for l in lines) + 40; h = 22 * len(lines) + 70
    im = Image.new("RGB", (w, h), "#1e1e2e"); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, 34], fill="#2b2b3d")
    for i, c in enumerate(["#ff5f56", "#ffbd2e", "#27c93f"]): d.ellipse([12 + i * 22, 11, 24 + i * 22, 23], fill=c)
    d.text((90, 8), title, font=f, fill="#aaaaaa")
    for i, l in enumerate(lines): d.text((20, 46 + i * 22), l, font=f, fill="#e6e6e6")
    im.save(out)
shot("outputs/run_small.txt", "figures/shot_run.png", "$ python main.py")
shot("outputs/test_results.txt", "figures/shot_tests.png", "$ python -m unittest discover -s tests -v")
print("done")
