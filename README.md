# Mini-Courier Planner (DAA Capstone)

Integrated Python prototype: **merge sort -> 0/1 knapsack DP -> Dijkstra -> nearest-neighbour TSP**.

## Run

``` bash
python main.py                              # full demo on data/sample_small.json
python -m unittest discover -s tests -v     # correctness tests
python benchmark.py                         # real runtimes -> outputs/benchmark.json
pip install matplotlib pillow && python visuals.py   # charts and screenshots
```

Only the charts need extra packages; the algorithms use the standard library.

## Files

| File | Role |
| --- | --- |
| sorting.py | merge sort (used); bubble / insertion (baselines) |
| knapsack.py | 0/1 knapsack DP with table + backtracking |
| graph.py | adjacency list, Dijkstra (heap + array), distance matrix, NN-TSP, brute-force checker |
| planner.py | pipeline: select parcels -> distance matrix -> tour -> arrival times |
| main.py | command-line demo |
| data/sample_small.json | 12-node city, 10 parcels |
| outputs/ | run output, test log, benchmark data |
| figures/ | charts, diagrams, screenshots used in the report |
