// Builds Mini-Courier-Planner-Capstone-Report.docx from real outputs (benchmark.json, report_data.json, edge_cases.json, source files).
const fs = require("fs");
const { execSync } = require("child_process");
const D = require("docx");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, Footer, PageNumber, AlignmentType,
  HeadingLevel, WidthType, ShadingType, BorderStyle, LevelFormat, PageBreak } = D;

const bench = JSON.parse(fs.readFileSync("outputs/benchmark.json"));
const rd = JSON.parse(fs.readFileSync("outputs/report_data.json"));
const edge = JSON.parse(fs.readFileSync("outputs/edge_cases.json"));
const pyver = execSync("python3 --version").toString().trim();
const W = 9026; // A4 content width (DXA) with 1" margins
const FONT = "Calibri";

// ---------- helpers ----------
function runs(text, base = {}) {
  return text.split("**").map((t, i) => new TextRun({ text: t, bold: i % 2 === 1 || base.bold, font: base.font, size: base.size, italics: base.italics, color: base.color }));
}
const P = (t, o = {}) => new Paragraph({ children: runs(t, o), spacing: { after: o.after ?? 120, line: 288 }, alignment: o.align, keepNext: o.keepNext });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)], pageBreakBefore: true });
const H1n = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const bullets = (arr, ref = "bul") => arr.map((t) => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(t), spacing: { after: 60, line: 276 } }));
const numbered = (arr, ref) => arr.map((t) => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(t), spacing: { after: 60, line: 276 } }));
const bd = { style: BorderStyle.SINGLE, size: 4, color: "BBBBBB" };
const borders = { top: bd, bottom: bd, left: bd, right: bd };
function table(headers, rows, widths, o = {}) {
  const sz = o.size ?? 19;
  const total = widths.reduce((a, b) => a + b, 0);
  const cell = (t, w, head, i) => new TableCell({
    width: { size: w, type: WidthType.DXA }, borders,
    shading: head ? { fill: "1F3A5F", type: ShadingType.CLEAR, color: "auto" } : (o.zebra && i % 2 ? { fill: "F3F6FA", type: ShadingType.CLEAR, color: "auto" } : undefined),
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: String(t).split("\n").map((line) => new Paragraph({ children: runs(line, { size: sz, bold: head, color: head ? "FFFFFF" : undefined, font: o.mono ? "Courier New" : undefined }), spacing: { after: 0 }, alignment: o.center && !head ? AlignmentType.CENTER : undefined })),
  });
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], true)) }),
      ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], false, ri)) }))],
  });
}
const gap = () => new Paragraph({ children: [], spacing: { after: 120 } });
function code(text) {
  return text.replace(/\t/g, "    ").replace(/\s+$/, "").split("\n").map((l) => new Paragraph({
    children: [new TextRun({ text: l === "" ? " " : l, font: "Courier New", size: 16 })],
    spacing: { after: 0, line: 240 }, shading: { fill: "F4F4F4", type: ShadingType.CLEAR, color: "auto" }, indent: { left: 80, right: 80 },
  })).concat([gap()]);
}
function png(path) { const b = fs.readFileSync(path); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), data: b }; }
function fig(path, wpx, caption) {
  const im = png(path); const hpx = Math.round((wpx * im.h) / im.w);
  return [new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 80, after: 60 },
    children: [new ImageRun({ type: "png", data: im.data, transformation: { width: wpx, height: hpx }, altText: { title: caption, description: caption, name: caption } })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: caption, italics: true, size: 18, color: "555555" })] })];
}
function fn(file, name) { // extract a top-level function (with its docstring/comments) from a source file
  const src = fs.readFileSync(file, "utf8"); const i = src.indexOf("def " + name + "(");
  const rest = src.slice(i); const m = rest.slice(1).search(/\n(?=\S)/); return m < 0 ? rest : rest.slice(0, m + 1);
}
const callout = (title, body) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ cantSplit: true, children: [new TableCell({
  width: { size: W, type: WidthType.DXA }, borders: { top: bd, bottom: bd, right: bd, left: { style: BorderStyle.SINGLE, size: 24, color: "D95F02" } },
  shading: { fill: "FFF6EC", type: ShadingType.CLEAR, color: "auto" }, margins: { top: 100, bottom: 100, left: 160, right: 140 },
  children: [new Paragraph({ children: runs("**" + title + "**"), spacing: { after: 60 } }), ...body.map((b) => new Paragraph({ children: runs(b), spacing: { after: 60, line: 276 } }))] })] })] });
const ms = (s) => (s * 1000 < 0.1 ? (s * 1000).toFixed(3) : s * 1000 < 10 ? (s * 1000).toFixed(2) : (s * 1000).toFixed(1));

// ---------- content ----------
const c = [];

// Cover
c.push(new Paragraph({ spacing: { before: 1200, after: 120 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "K.R. Mangalam University, Gurugram", size: 26, color: "555555" })] }));
c.push(new Paragraph({ spacing: { after: 600 }, children: [] }));
c.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: "Mini-Courier Planner", bold: true, size: 64, color: "1F3A5F" })] }));
c.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 700 }, children: [new TextRun({ text: "An integrated Sorting + Dynamic Programming + Graph + Approximation prototype", size: 26, italics: true })] }));
c.push(table(["Field", "Details"], [
  ["Course", "Design & Analysis of Algorithms (ETCCDA302)"], ["Assessment", "Capstone Assignment (100 marks, scaled to 10), CO1 - CO4"],
  ["Programme", "B.Tech CSE (AI/ML), 3rd Semester"], ["Faculty", "Dr. Shweta Agarwal"],
  ["Submitted by", "Aryan   |   Roll No.: [add your roll number]   |   Section: [add]"], ["Language / Tools", pyver + ", matplotlib (charts only), standard library for all algorithms"],
  ["Submission", "File upload / GitHub repository (source code, datasets, charts, execution steps)"],
], [2400, 6626], { size: 21 }));
c.push(gap());
c.push(P("**Abstract.** The prototype takes a list of parcels and a road network and produces (1) a deadline-ordered parcel list, (2) the most profitable set of parcels that fits in one delivery box, and (3) an ordered delivery route with total length and arrival times. It integrates four ideas from the lab sessions: Divide-and-Conquer (merge sort), Dynamic Programming (0/1 knapsack), Graph algorithms (Dijkstra) and Approximation (nearest-neighbour TSP). Every runtime figure in this report was measured on the submitted code, and every algorithm is checked against an independent method (Python's sorted(), brute force, Floyd-Warshall).", { after: 200 }));

// Contents (static)
c.push(H1n("Contents"));
c.push(...bullets(["Phase 1 - Courier Problem Design and Planning (20)", "Phase 2 - Package Prioritization and Box Filling (20)", "Phase 3 - Route Maker and Graph Processing (20)", "Phase 4 - Performance Testing and Optimization (20)", "Phase 5 - Final Report, Demonstration and Viva Preparation (20)", "Appendix A - Complete source code"]));

// ===== PHASE 1 =====
c.push(H1("Phase 1 - Courier Problem Design and Planning"));
c.push(H2("1.1 Problem statement"));
c.push(P("A courier leaves a hub (the depot) with one box of limited capacity. Many parcels are waiting, each with a weight, a value to the business (profit), a delivery deadline and a destination. The courier cannot carry everything, so the planner must answer three questions in order:"));
c.push(...numbered(["**Which parcels go first?** Order the waiting parcels by urgency.", "**Which parcels go in the box?** Choose the subset that maximises total profit without exceeding the box capacity (parcels cannot be cut in pieces).", "**In what order should the courier visit the destinations?** Find a short tour that starts at the depot, visits every destination of the loaded parcels and returns."], "n1"));
c.push(H2("1.2 Assumptions (every one is a design decision)"));
c.push(table(["#", "Assumption", "Why it is reasonable / what changes if it is dropped"], [
  ["A1", "One depot (node 0); every parcel starts there", "A courier hub is the normal setting. Different pickup points turn the problem into Pickup-and-Delivery, which is harder than TSP."],
  ["A2", "The courier returns to the depot (a tour)", "Vehicle and driver must come back. Passing return_to_depot=False in the code gives an open path instead."],
  ["A3", "Roads are undirected and distances are non-negative integers (km)", "Dijkstra needs non-negative weights. One-way roads would need a directed graph; the code change is only in build_adj."],
  ["A4", "Parcel weights are integer kg", "The DP table has one column per kg, so a weight of 4.5 kg is not a valid column. Multiply by 10 and use 45 for finer units."],
  ["A5", "Constant speed of 30 km/h; no loading time or traffic", "Needed only to convert km into hours for the deadline check."],
  ["A6", "Single vehicle, single trip", "Parcels left behind wait for the next trip (multi-trip planning is listed as future work)."],
], [500, 3300, 5226], { zebra: true }));
c.push(gap());
c.push(H2("1.3 Data design"));
c.push(P("**Parcel record** (one JSON object per parcel):"));
c.push(table(["Attribute", "Type / unit", "Meaning and where it is used"], [
  ["id", "string", "Unique label such as P7. Also the final tie-breaker so that results are reproducible."],
  ["weight", "integer, kg", "Knapsack weight (what the box capacity limits)."],
  ["profit", "integer", "Knapsack value: revenue or priority score of delivering the parcel."],
  ["deadline", "integer, hours from departure", "Merge-sort key; also the rule that makes very urgent parcels mandatory; checked again against arrival times."],
  ["destination", "integer, node id", "Graph node where the parcel is delivered; becomes a stop on the route."],
], [1700, 2400, 4926], { zebra: true }));
c.push(gap());
c.push(P("**Configuration** (same file): depot (node id), capacity (kg), speed_kmph, urgent_hours (parcels with deadline at or below this value are treated as mandatory)."));
c.push(P("**Graph format.** The road network is stored as an undirected weighted edge list [u, v, km] in the JSON file and converted into an **adjacency list** in memory. Reason (from Lab 3): a city graph is sparse (here E is about 3V), so an adjacency list needs V + 2E units of space while a matrix needs V squared. The sample city has 12 nodes and 20 roads; the large test graphs have up to 1,600 nodes."));
c.push(H2("1.4 Algorithm selection and the alternatives rejected"));
c.push(table(["Step", "Chosen", "Rejected alternatives and the reason"], [
  ["Prioritise parcels", "Merge sort, O(n log n), stable", "Bubble / insertion sort (Lab 1) are O(n^2): measured 130x and 60x slower at n = 3200 (Phase 4). Quick sort has an O(n^2) worst case and is not stable."],
  ["Fill the box", "0/1 Knapsack DP, O(nW)", "Fractional (greedy) knapsack assumes parcels can be split. Plain greedy by profit-per-kg gives a worse answer on our own data (Section 2.3). Brute force is O(2^n)."],
  ["Distance between two places", "Dijkstra with a binary heap, O((V+E) log V)", "Bellman-Ford is O(VE) and exists to handle negative edges, which roads never have. Floyd-Warshall is O(V^3) and computes all V^2 pairs when we need only k+1 sources."],
  ["Order of visits", "Nearest-neighbour TSP, O(k^2)", "Brute force is O(k!) (used only as a checker for k <= 8). Prim's MST (Lab 3) builds a tree that connects everything cheaply, but a courier needs a closed tour, not a tree."],
], [1800, 2500, 4726], { zebra: true }));
c.push(gap());
c.push(H2("1.5 How the algorithms work together"));
c.push(...fig("figures/fig_architecture.png", 470, "Figure 1. System design: data flows from the JSON input to the final route."));
c.push(P("The link between knapsack and route planning is the set of **destination nodes**: the parcels chosen by the DP define which graph nodes the courier must visit. Dijkstra is then run from the depot and from each of those k destinations. Keeping only the columns for these k + 1 points gives a **complete graph** (every point to every other point) even though the real road network is sparse. Nearest-neighbour TSP needs exactly such a complete distance table, which is why Dijkstra (single-source) must be run k + 1 times rather than once."));
c.push(callout("Design decision: how deadlines enter the DP", [
  "The knapsack sees only weight and profit. If left alone it would happily leave behind a 2-hour parcel with low profit. A real courier cannot do that.",
  "**Rule used:** parcels with deadline at or below urgent_hours (3 h in the sample) are loaded first, in priority order, while they fit. The DP then fills the remaining capacity with the most profitable optional parcels.",
  "**Trade-off:** this is a heuristic on top of an exact DP, so the final set is optimal for the remaining capacity but not necessarily optimal overall. An alternative is to fold urgency into the profit value (for example profit multiplied by an urgency weight). Both are defensible; this one guarantees urgent parcels are never dropped.",
]));
c.push(gap());
c.push(H2("1.6 What was reused from the lab sessions"));
c.push(table(["Lab code", "Used here as", "Change made"], [
  ["Lab 1: bubble() and insertion() sorts", "Baselines in the Phase 4 sorting comparison", "Counters removed, a key function added so parcels can be sorted by tuples."],
  ["Lab 2: knapsack_comparison (0/1 DP)", "knapsack_01 in knapsack.py", "Returns the full DP table for display; works on separate weight / profit lists; item ids removed from the DP."],
  ["Lab 3: adjacency list builder", "build_adj in graph.py", "Weights added, undirected edges, 0-based node ids."],
  ["Lab 3: Dijkstra appears only as a complexity formula (V^2 + E)", "dijkstra_array (that exact version) and dijkstra_heap (the one the planner uses)", "**Newly implemented.** Not in the earlier labs."],
  ["Lab 3: Prim, Bellman-Ford; Lab 2: Greedy, LCS", "Not used", "Not needed by the courier problem (reasons in Section 1.4)."],
  ["Merge sort and nearest-neighbour TSP", "sorting.py, graph.py", "**Newly implemented.** Not in the earlier labs."],
], [3000, 3000, 3026], { zebra: true }));

// ===== PHASE 2 =====
c.push(H1("Phase 2 - Package Prioritization and Box Filling"));
c.push(H2("2.1 Sorting parcels with merge sort"));
c.push(P("**Idea (Divide and Conquer).** Split the list in two halves, sort each half recursively, then merge the two sorted halves by repeatedly taking the smaller front element. The recurrence is T(n) = 2T(n/2) + O(n), which solves to **O(n log n)** in every case (best, average and worst). It needs O(n) extra space and is **stable**: parcels with equal keys keep their original order."));
c.push(P("**Sort key.** (deadline, negative profit, id): earliest deadline first; if two parcels share a deadline the more profitable one goes first; the id makes the order fully deterministic."));
c.push(...code(fn("sorting.py", "merge_sort")));
c.push(H2("2.2 Filling the box with 0/1 knapsack (Dynamic Programming)"));
c.push(P("**Problem.** Given n parcels with weights w_i and profits p_i and a capacity W, choose a subset with total weight at most W and maximum total profit. Each parcel is taken whole or not at all (0/1)."));
c.push(P("**Subproblem.** dp[i][w] = best profit using only the first i parcels with w kg of space. For parcel i there are two choices, skip it or take it:"));
c.push(...code("dp[i][w] = dp[i-1][w]                                   if w_i > w   (does not fit)\ndp[i][w] = max( dp[i-1][w],  dp[i-1][w - w_i] + p_i )   otherwise   (skip / take)\ndp[0][w] = 0 and dp[i][0] = 0"));
c.push(P("**Why DP and not greedy?** The table reuses the answers of overlapping subproblems instead of recomputing them (Lab 2 theme). **Complexity:** O(nW) time and space. This is *pseudo-polynomial*: W is the numeric value of the capacity, not the length of its encoding, so doubling the capacity doubles the work even though the input barely grows. **Reconstruction:** walk from dp[n][W] upwards; if dp[i][w] differs from dp[i-1][w] then parcel i was taken, so subtract its weight and continue."));
c.push(...code(fn("knapsack.py", "knapsack_01")));
c.push(H2("2.3 Worked example on the sample dataset"));
c.push(P("**Step 1 - sort by deadline (merge sort output):**"));
const sorted = [["P3", 2, 3, 30, 1], ["P10", 3, 5, 55, 3], ["P6", 4, 2, 40, 7], ["P4", 5, 5, 75, 5], ["P1", 6, 4, 60, 4], ["P8", 6, 3, 45, 8], ["P9", 7, 4, 35, 10], ["P2", 8, 7, 90, 6], ["P5", 9, 6, 50, 9], ["P7", 10, 8, 100, 11]];
c.push(table(["Order", "Parcel", "Deadline (h)", "Weight (kg)", "Profit", "Destination node"], sorted.map((r, i) => [String(i + 1), r[0], String(r[1]), String(r[2]), String(r[3]), String(r[4])]), [900, 1300, 1700, 1700, 1300, 2126], { zebra: true, center: true }));
c.push(gap());
c.push(P("P1 and P8 tie at a 6 h deadline: P1 comes first because its profit (60) is higher than P8's (45) - the tie-break rule at work."));
c.push(P("**Step 2 - mandatory parcels (deadline at most 3 h):** P3 (3 kg) and P10 (5 kg) are loaded. Used: 8 kg of 20. **Remaining capacity for the DP: 12 kg**, with 8 optional parcels (P6, P4, P1, P8, P9, P2, P5, P7)."));
c.push(P("**Step 3 - DP table.** Each row adds one more optional parcel; each column is the capacity available. The bottom-right cell is the answer."));
c.push(...fig("figures/fig_dp_table.png", 540, "Figure 2. DP table for the 8 optional parcels and 12 kg. dp[8][12] = 180."));
c.push(P("**Step 4 - backtracking.** Start at dp[8][12] = 180. It equals the cell above it for P7, P5, P2 and P9 (so none of those were taken). At P8: dp[4][12] = 180 differs from dp[3][12] = 175, so **P8 is taken** (3 kg), leaving 9 kg. At P1: dp[3][9] = 135 differs from dp[2][9] = 115, so **P1 is taken** (4 kg), leaving 5 kg. At P4: dp[2][5] = 75 differs from dp[1][5] = 40, so **P4 is taken** (5 kg), leaving 0. P6 is not taken."));
c.push(callout("Why a greedy shortcut would have lost", [
  "Greedy by profit-per-kg takes P6 first (20 per kg). After P6, any ordering of the next best parcels (P1, P4, P8 all have 15 per kg) fills the box with at most 175 (P6 + P1 + P4 = 11 kg), because the last 1 kg cannot hold anything.",
  "The DP finds **180** (P4 + P1 + P8 = exactly 12 kg) by skipping the 'best-looking' parcel P6. This is a small, concrete case where the locally best choice is not globally best."]));
c.push(gap());
c.push(P("**Final load:** P3, P10, P4, P1, P8 = 20 / 20 kg, total profit 30 + 55 + 75 + 60 + 45 = **265**. Left for the next trip: P6, P9, P2, P5, P7."));
c.push(H2("2.4 The integration function"));
c.push(...code(fn("planner.py", "select_parcels")));
c.push(H2("2.5 Complexity summary for Phase 2"));
c.push(table(["Step", "Time", "Space", "Notes"], [
  ["Merge sort of n parcels", "O(n log n)", "O(n)", "Stable; independent of the initial order."],
  ["Mandatory pass", "O(n)", "O(1)", "One scan of the sorted list."],
  ["0/1 knapsack DP", "O(n W')", "O(n W')", "W' = capacity left after mandatory parcels."],
], [3000, 1700, 1700, 2626], { zebra: true }));

// ===== PHASE 3 =====
c.push(H1("Phase 3 - Route Maker and Graph Processing"));
c.push(H2("3.1 The customer graph"));
c.push(P("Nodes are places (depot, delivery areas); edges are roads with a length in km. The sample is a 12-node mini-city with place names. The orange edges in Figure 3 are the roads the courier actually drives."));
c.push(...fig("figures/fig_city_route.png", 500, "Figure 3. Sample city graph with the planned route. Numbers on edges are km; #n shows the visit order."));
c.push(H2("3.2 Dijkstra's algorithm"));
c.push(P("**Idea (greedy).** Keep a tentative distance to every node (infinity at the start, 0 at the source). Repeatedly take the unfinished node with the smallest tentative distance - its distance is now final - and *relax* its edges: if going through it gives a shorter route to a neighbour, update the neighbour. **Why it is correct:** with non-negative edges, any other route to the chosen node would have to pass through a node that is at least as far away, so it cannot be shorter. **Why negative edges break it:** a later negative edge could shorten a distance that was already declared final - that is the case Bellman-Ford (Lab 3) handles."));
c.push(P("**Implementation detail.** A binary heap (Python's heapq) always yields the closest unfinished node in O(log V). Python's heapq has no decrease-key, so a node may be pushed several times; stale entries are skipped when popped (lazy deletion). Complexity: **O((V + E) log V)**. The array version from the Lab 3 complexity table scans all nodes to find the minimum and costs O(V^2 + E); both are included and timed in Phase 4."));
c.push(...code(fn("graph.py", "dijkstra_heap")));
c.push(H2("3.3 From single-source paths to a complete graph"));
c.push(P("Run Dijkstra from the depot and from each destination, then keep only the distances between these k + 1 points. Because shortest-path distances obey the triangle inequality, the resulting complete graph is a **metric**, which is exactly the setting where nearest-neighbour has a proven performance bound. The cost is k + 1 Dijkstra runs. The parents recorded by Dijkstra let us rebuild the actual road path between any two points later."));
c.push(...code(fn("graph.py", "distance_matrix")));
c.push(P("Distance matrix for the five stops of the sample trip (km):"));
const pts = rd.points; const lab = (p) => (p === 0 ? "Depot (0)" : "Node " + p);
c.push(table(["From \\ To", ...pts.map(lab)], rd.matrix.map((row, i) => [lab(pts[i]), ...row.map(String)]), [1526, ...pts.map(() => 1250)], { zebra: true, center: true }));
c.push(gap());
c.push(H2("3.4 Nearest-neighbour TSP approximation"));
c.push(P("The Travelling Salesman Problem asks for the shortest closed tour visiting every point once. It is NP-hard, so exact search (O(k!) or Held-Karp's O(2^k k^2)) is impractical for many stops. **Nearest neighbour** is a simple heuristic: from the current stop, always drive to the closest unvisited stop, then return to the depot. It runs in **O(k^2)**. It has no optimality guarantee; for metric instances the tour can be longer than the optimum by a factor that grows like log k (Rosenkrantz, Stearns and Lewis, 1977). Better algorithms exist (2-opt local search, Christofides' 1.5-approximation) and are listed as future work."));
c.push(...code(fn("graph.py", "nearest_neighbour_tour")));
c.push(H2("3.5 Worked trace"));
c.push(P("Selected destinations: nodes 1, 3, 4, 5, 8. The courier starts at the depot (node 0):"));
c.push(table(["Step", "At", "Distances to unvisited stops (km)", "Chosen"], [
  ["1", "0", "1: 2,  3: 3,  4: 8,  5: 12,  8: 10", "**1** (2 km)"],
  ["2", "1", "3: 1,  4: 6,  5: 10,  8: 8", "**3** (1 km)"],
  ["3", "3", "4: 5,  5: 9,  8: 7", "**4** (5 km)"],
  ["4", "4", "5: 4,  8: 3", "**8** (3 km)"],
  ["5", "8", "5: 2", "**5** (2 km)"],
  ["6", "5", "return to depot (road 5 - 8 - 3 - 0)", "**0** (12 km)"],
], [800, 800, 5126, 2300], { zebra: true }));
c.push(gap());
c.push(P("**Tour:** 0 - 1 - 3 - 4 - 8 - 5 - 0. **Length:** 2 + 1 + 5 + 3 + 2 + 12 = **25 km**. **Full road route** (key-point tour expanded with Dijkstra's parents): 0 - 1 - 3 - 4 - 8 - 5 - 8 - 3 - 0. The courier passes 8 and 3 again on the way back."));
c.push(callout("Where the heuristic lost: 25 km vs the exact optimum of " + rd.opt + " km", [
  "Brute force over all 5! = 120 orders finds the best tour " + rd.opt_tour.join(" - ") + " = " + rd.opt + " km, a gap of " + (((rd.length - rd.opt) / rd.opt) * 100).toFixed(1) + "%.",
  "At step 4 the greedy courier chose node 8 (3 km away) instead of node 5 (4 km away) because 8 was nearer. That left node 5, the farthest point from the depot, as the last stop, and the return trip costs 12 km instead of 10 km. Nearest neighbour only sees the next step, never the return leg - the textbook weakness of a greedy rule."]));
c.push(gap());
c.push(P("**Arrival times** (speed 30 km/h) and deadline check:"));
const arrRows = [[1, "P3", 2], [3, "P10", 3], [4, "P1", 6], [8, "P8", 6], [5, "P4", 5]].map(([n, p, dl]) => [String(n), p, rd.arr[String(n)].toFixed(2), String(dl), rd.arr[String(n)] <= dl ? "On time" : "LATE"]);
c.push(table(["Stop (node)", "Parcel", "Arrival (h)", "Deadline (h)", "Status"], arrRows, [1700, 1500, 1900, 1900, 2026], { zebra: true, center: true }));
c.push(gap());
c.push(P("All five deadlines are met with large margins because the sample city is small. The deadline check happens *after* the route is built: the TSP step itself does not know about deadlines (see Limitations)."));
c.push(H2("3.6 Complexity summary for Phase 3"));
c.push(table(["Step", "Time", "Space"], [
  ["Dijkstra, one source (heap)", "O((V + E) log V)", "O(V)"],
  ["Distance matrix (k + 1 sources)", "O((k + 1)(V + E) log V)", "O(k^2) for the matrix"],
  ["Nearest-neighbour tour", "O(k^2)", "O(k)"],
  ["Route expansion", "O(path length)", "O(path length)"],
], [4200, 2800, 2026], { zebra: true }));

// ===== PHASE 4 =====
c.push(H1("Phase 4 - Performance Testing and Optimization"));
c.push(H2("4.1 Correctness evidence"));
c.push(P("Each algorithm is compared with an independent method on random inputs, so a pass means more than 'the output looked right'. Command: python -m unittest discover -s tests -v."));
c.push(table(["Test", "What it checks", "Inputs", "Result"], [
  ["Sorting", "merge, bubble and insertion equal Python's stable sorted(), including the order of equal keys", "200 random lists, length 0 to 40", "Pass"],
  ["Knapsack", "DP profit equals brute force over all subsets; chosen items fit and add up to that profit", "200 random instances (n <= 9, W <= 25, weight 0 allowed)", "Pass"],
  ["Dijkstra", "Heap and array versions equal Floyd-Warshall from every source", "60 random connected graphs, 2 to 25 nodes", "Pass"],
  ["TSP tour", "Starts and ends at the depot, visits every stop exactly once, never beats the brute-force optimum", "30 random instances, 6 stops", "Pass"],
], [1300, 4000, 2600, 1126], { zebra: true }));
c.push(gap());
c.push(...fig("figures/shot_tests.png", 470, "Figure 4. Unit test run (4 tests, all passing)."));
c.push(H2("4.2 Edge cases"));
c.push(P("These cases were run on the pipeline using the sample data with one change each:"));
c.push(table(["Case", "Parcels loaded", "Tour", "Length (km)"], edge.map((e) => [e.case, e.selected.length ? e.selected.join(", ") : "none", e.tour.join(" - "), e.length === null || !isFinite(e.length) ? "inf" : String(e.length) + (e.unreachable && e.unreachable.length ? "  (P1 reported unreachable and removed)" : "")]), [3000, 2600, 2226, 1200], { zebra: true, size: 18 }));
c.push(gap());
c.push(callout("A bug found by this test, and fixed", [
  "In the first version, a parcel whose destination was not connected to the depot produced a tour of length infinity without any warning. The planner now runs one extra Dijkstra from the depot, removes unreachable parcels before the knapsack step and lists them in the output (the last row above).",
  "A parcel addressed to the depot itself is accepted and costs 0 km of travel; two parcels for the same destination share one stop."]));
c.push(gap());
c.push(H2("4.3 How the runtimes were measured"));
c.push(P("Each timing is the **median** of 3 to 7 runs using time.perf_counter() on " + pyver + " (single thread, cloud Linux container), with random data from a fixed seed (42). Absolute milliseconds will differ on your laptop; the **ratios and growth rates** are what matter. For the pipeline test, n parcels are placed on a random connected graph with max(20, n) nodes and about 3 roads per node, and the box capacity is 4n kg so that roughly 40 percent of parcels are loaded."));
c.push(H2("4.4 Runtime of each pipeline stage"));
c.push(table(["Parcels n", "Nodes V", "Capacity W", "Stops k", "Merge sort (ms)", "Knapsack DP (ms)", "Dijkstra x (k+1) (ms)", "NN-TSP (ms)"],
  bench.stages.map((r) => [String(r.n), String(r.V), String(r.W), String(r.k), ms(r.sort), ms(r.knapsack), ms(r.dijkstra_matrix), ms(r.tsp)]), [900, 900, 1100, 900, 1200, 1400, 1526, 1100], { zebra: true, center: true, size: 18 }));
c.push(gap());
c.push(...fig("figures/fig_stages.png", 470, "Figure 5. Stage runtimes on log-log axes (steeper line = faster growth)."));
const s = bench.stages; const last = s[s.length - 1], prev = s[s.length - 2];
c.push(P("**Reading the table.** Going from n = " + prev.n + " to n = " + last.n + " (2x the parcels) multiplies the knapsack time by " + (last.knapsack / prev.knapsack).toFixed(1) + " and the Dijkstra matrix time by " + (last.dijkstra_matrix / prev.dijkstra_matrix).toFixed(1) + ", while sorting grows only " + (last.sort / prev.sort).toFixed(1) + " times. Both big stages grow roughly with the square of n here, for different reasons:"));
c.push(...bullets(["**Knapsack:** O(nW) with W = 4n in this experiment, so O(n^2). If the capacity stayed fixed, it would grow linearly in n.", "**Dijkstra matrix:** k is about 45 percent of n and each run costs O(V log V) with V = n, so the total is about O(n^2 log n).", "**Sorting** is almost free: at n = " + last.n + " it takes " + ms(last.sort) + " ms against " + ms(last.knapsack) + " ms for the DP.", "**Bottleneck:** the box-filling DP, followed by the distance matrix. The tour construction is cheap but its own O(k^2) growth shows (" + ms(last.tsp) + " ms at k = " + last.k + ")."]));
c.push(H2("4.5 Sorting algorithms compared (why merge sort)"));
c.push(table(["n", "Bubble (ms)", "Insertion (ms)", "Merge (ms)", "Python sorted() (ms)", "Bubble / Merge"], bench.sorting.map((r) => [String(r.n), ms(r.bubble), ms(r.insertion), ms(r.merge), ms(r.builtin), (r.bubble / r.merge).toFixed(1) + "x"]), [900, 1500, 1600, 1500, 2026, 1500], { zebra: true, center: true, size: 18 }));
c.push(gap());
c.push(...fig("figures/fig_sorting.png", 470, "Figure 6. Quadratic sorts versus merge sort on random deadlines."));
const sl = bench.sorting[bench.sorting.length - 1];
c.push(P("At n = " + sl.n + " bubble sort is " + (sl.bubble / sl.merge).toFixed(0) + " times and insertion sort " + (sl.insertion / sl.merge).toFixed(0) + " times slower than merge sort. When n doubles, the two quadratic sorts take about 4 times longer (n = 1600 to 3200: bubble " + (sl.bubble / bench.sorting[4].bubble).toFixed(1) + "x), while merge sort takes about 2.3 times longer, matching n log n. Bubble sort is roughly twice as slow as insertion sort: it makes about twice as many comparisons on average (n^2/2 against n^2/4), and a swap costs more than insertion sort's single shift."));
c.push(callout("Honest note on Python's built-in sort", [
  "Python's sorted() is about " + (sl.merge / sl.builtin).toFixed(0) + " times faster than our merge sort. It is written in C and uses Timsort, which exploits already-ordered runs. We implement merge sort ourselves because the assignment requires the algorithm to be implemented; in production code you would call sorted().",
  "For very small lists (roughly under 30 parcels) insertion sort can match merge sort because its overhead is lower; the gap above becomes visible only as n grows."]));
c.push(gap());
c.push(H2("4.6 Dijkstra: heap versus array"));
c.push(table(["V", "E", "Array O(V^2+E) (ms)", "Heap O((V+E) log V) (ms)", "Speed-up"], bench.dijkstra.map((r) => [String(r.V), String(r.E), ms(r.array), ms(r.heap), (r.array / r.heap).toFixed(1) + "x"]), [1000, 1000, 2400, 2800, 1826], { zebra: true, center: true, size: 18 }));
c.push(gap());
c.push(...fig("figures/fig_dijkstra.png", 470, "Figure 7. One-source Dijkstra: array version versus heap version on sparse graphs (E = 3V)."));
const dl = bench.dijkstra[bench.dijkstra.length - 1];
c.push(P("On sparse graphs the heap version is " + (dl.array / dl.heap).toFixed(0) + " times faster at V = " + dl.V + ", and the advantage grows with V. The array version would be competitive only on dense graphs (E close to V^2), where the heap's log factor is wasted. City road networks are sparse, so the heap version is the one the planner uses."));
c.push(H2("4.7 Optimization suggestions"));
c.push(table(["Idea", "What it improves", "Cost / catch"], [
  ["Stop Dijkstra early once all k + 1 key points are settled", "Skips exploring far-away nodes; no change in answers", "Small code change; saves most when stops are close to the depot."],
  ["One-dimensional DP array (keep only a row)", "Knapsack memory from O(nW) to O(W)", "The chosen items can no longer be rebuilt by backtracking; needs a bitset or Hirschberg-style trick."],
  ["Divide all weights by their gcd", "Shrinks W and so the DP table", "Only helps when weights share a factor."],
  ["2-opt improvement after nearest neighbour", "Typically shortens the tour; removes crossing or wasteful legs (here it would find 24 km)", "O(k^2) per pass; still a heuristic."],
  ["Held-Karp dynamic programming for TSP", "Exact optimal tour, O(2^k k^2)", "Practical only up to roughly 15 stops; compare with NN as a quality check."],
  ["Deadline-aware route (TSP with time windows)", "Guarantees deadlines in the route itself", "Much harder problem; needs heuristics such as insertion with feasibility checks."],
  ["Plan multiple trips for left-behind parcels", "Uses all parcels instead of one box", "Repeat the pipeline on the remaining parcels."],
], [3100, 3100, 2826], { zebra: true, size: 18 }));
c.push(gap());

// ===== PHASE 5 =====
c.push(H1("Phase 5 - Final Report and Demonstration"));
c.push(H2("5.1 How to run the project"));
c.push(...numbered(["Install Python 3.8 or newer. Only the charts need an extra package: pip install matplotlib pillow (the algorithms use the standard library alone).", "Run the planner on the sample dataset: python main.py (or python main.py data/sample_small.json).", "Run the correctness tests: python -m unittest discover -s tests -v.", "Run the benchmark (takes about a minute): python benchmark.py. This writes outputs/benchmark.json.", "Regenerate all charts and screenshots: python visuals.py."], "n2"));
c.push(table(["File", "Role"], [
  ["sorting.py", "merge_sort (used), bubble_sort and insertion_sort (baselines), priority key"],
  ["knapsack.py", "0/1 knapsack DP with table and backtracking"],
  ["graph.py", "adjacency list, Dijkstra (heap and array), distance matrix, nearest-neighbour TSP, brute-force TSP checker, route expansion, arrival times"],
  ["planner.py", "integration: select_parcels, plan_route, run_pipeline with timing and unreachable-parcel filter"],
  ["main.py", "command-line demo that prints the full report for one dataset"],
  ["benchmark.py, visuals.py", "runtime experiments and figure generation"],
  ["tests/test_all.py", "correctness checks against independent methods"],
  ["data/sample_small.json", "12-node city, 10 parcels (the dataset used throughout)"],
], [2800, 6226], { zebra: true, mono: false, size: 18 }));
c.push(gap());
c.push(H2("5.2 Output (screenshot of an actual run)"));
c.push(...fig("figures/shot_run.png", 480, "Figure 8. Output of python main.py on the sample dataset."));
c.push(H2("5.3 Result in plain words"));
c.push(P("Of the 10 waiting parcels, the courier takes P3, P10, P4, P1 and P8: two because they are urgent and three because together they use the last 12 kg with the highest profit (180). The box is exactly full at 20 kg and carries 265 profit. The five destinations are Connaught Place, Rajiv Chowk, Lajpat Nagar, Nehru Place and Saket. The courier drives 25 km and every parcel arrives before its deadline. An exact search shows the best possible tour is 24 km, so the quick heuristic is 4.2 percent from optimal on this example."));
c.push(H2("5.4 Limitations"));
c.push(...bullets(["**Deadlines are checked, not planned for.** The tour minimises distance only. With tight deadlines and far-apart stops a feasible tour might exist that nearest neighbour does not find.", "**Urgent parcels are mandatory by rule**, so the final set is not guaranteed optimal across all constraints (Section 1.5).", "**Integer weights only**, undirected static roads, no traffic or loading time, one vehicle.", "**Nearest neighbour is a heuristic.** The 4.2 percent gap here is one example, not a guarantee.", "**Timings come from one machine** (Section 4.3); only the growth trends should be generalised."]));
c.push(H2("5.5 Viva preparation"));
c.push(P("The assignment states that you may be asked to trace, modify, state complexity and fix errors. These are the questions this project most naturally invites; try to answer each one aloud before reading the hint."));
c.push(table(["Question", "Short answer / hint"], [
  ["Why is Dijkstra run k + 1 times and not once?", "Dijkstra gives distances from one source. NN-TSP needs the distance between every pair of stops, so one run per stop (plus the depot) fills the table."],
  ["Why not Prim's MST for the route?", "An MST is a tree that connects all nodes cheaply; it is not a closed tour. Its weight is a lower bound on the optimal tour, not a route."],
  ["Why can't Dijkstra handle negative edges, and what would you use instead?", "A final distance could later be undercut by a negative edge. Use Bellman-Ford (Lab 3), O(VE)."],
  ["Knapsack is O(nW). Is that polynomial?", "Pseudo-polynomial: W is a value, not an input length. The decision version is NP-complete."],
  ["Change the code so the courier does not return to the depot.", "Call run_pipeline(data, return_to_depot=False); the flag is already threaded through plan_route and the tour builder."],
  ["Capacity is 20.5 kg. What breaks?", "The DP needs integer columns. Multiply all weights and the capacity by 10."],
  ["Give an input where nearest neighbour is clearly bad.", "Our own sample: 25 km versus 24 km. Worst cases are built so the nearest point leads into a dead end far from the depot."],
  ["Why is merge sort stable and why does it matter here?", "The merge takes from the left half on equal keys. Stability keeps equal-key parcels in their original order; we also add the id to the key for determinism."],
  ["What is the time complexity of the whole pipeline?", "O(n log n) + O(nW) + O((k+1)(V+E) log V) + O(k^2). In the experiments the DP and the distance matrix dominate."],
  ["Which parcel would you drop if capacity fell to 15 kg?", "Re-trace: mandatory P3 + P10 use 8 kg, leaving 7 kg for the DP. Work out the new table; do not guess."],
], [3600, 5426], { zebra: true, size: 18 }));
c.push(gap());
c.push(H2("5.6 Conclusion"));
c.push(P("The prototype shows how three algorithmic paradigms cooperate on a single practical problem: Divide-and-Conquer orders the work, Dynamic Programming makes the loading decision exactly, and a Greedy graph algorithm feeds an Approximation heuristic that builds the route. The measurements confirm the theory (n log n against n squared for sorting, the heap against the array for Dijkstra, O(nW) for the knapsack) and show where the real cost sits in this system: in the box-filling DP and the distance matrix, not in sorting or tour construction."));
c.push(H2("5.7 References"));
c.push(...bullets(["Cormen, Leiserson, Rivest and Stein, Introduction to Algorithms (CLRS), chapters on merge sort, dynamic programming, shortest paths and approximation algorithms.", "E. W. Dijkstra, 'A note on two problems in connexion with graphs', Numerische Mathematik 1 (1959), pp. 269-271.", "D. J. Rosenkrantz, R. E. Stearns and P. M. Lewis, 'An analysis of several heuristics for the traveling salesman problem', SIAM Journal on Computing 6(3) (1977).", "N. Christofides, 'Worst-case analysis of a new heuristic for the travelling salesman problem', Carnegie Mellon University technical report (1976).", "A. Levitin, Introduction to the Design and Analysis of Algorithms.", "Python documentation: heapq (priority queue) and time.perf_counter."]));

// ===== APPENDIX =====
c.push(H1("Appendix A - Complete source code"));
for (const f of ["sorting.py", "knapsack.py", "graph.py", "planner.py", "main.py"]) {
  c.push(H3(f)); c.push(...code(fs.readFileSync(f, "utf8")));
}
c.push(H3("tests/test_all.py")); c.push(...code(fs.readFileSync("tests/test_all.py", "utf8")));

// ---------- document ----------
const doc = new Document({
  creator: "Aryan", title: "Mini-Courier Planner - DAA Capstone",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 34, bold: true, color: "1F3A5F" }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 27, bold: true, color: "1F5FA8" }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 23, bold: true, color: "333333" }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
    ...["n1", "n2"].map((r) => ({ reference: r, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 340 } } } }] })),
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1300, left: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Mini-Courier Planner  |  DAA Capstone  |  Page ", size: 18, color: "777777" }), new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "777777" })] })] }) },
    children: c,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync("Mini-Courier-Planner-Capstone-Report.docx", b); console.log("written", b.length); });
