"""Sorting module (Phase 2).

merge_sort  -> used by the planner (O(n log n), stable)
bubble_sort / insertion_sort -> carried over from Lab 1, kept ONLY so that
Phase 4 can show, with real timings, why they were rejected.
All three take a `key` function so parcels can be ordered by a tuple.
"""


def merge_sort(arr, key=lambda x: x):
    """Stable divide-and-conquer sort. Time O(n log n), extra space O(n)."""
    if len(arr) <= 1:
        return list(arr)
    mid = len(arr) // 2
    left = merge_sort(arr[:mid], key)      # divide
    right = merge_sort(arr[mid:], key)
    merged, i, j = [], 0, 0                # combine
    while i < len(left) and j < len(right):
        # '<=' keeps equal keys in original order -> stability
        if key(left[i]) <= key(right[j]):
            merged.append(left[i]); i += 1
        else:
            merged.append(right[j]); j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged


def bubble_sort(arr, key=lambda x: x):
    """Lab 1 bubble sort with early exit. Worst/avg O(n^2), best O(n)."""
    a = list(arr)
    for i in range(len(a) - 1):
        swapped = False
        for j in range(len(a) - 1 - i):
            if key(a[j]) > key(a[j + 1]):
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break
    return a


def insertion_sort(arr, key=lambda x: x):
    """Lab 1 insertion sort. Worst/avg O(n^2), best O(n)."""
    a = list(arr)
    for i in range(1, len(a)):
        cur = a[i]
        j = i - 1
        while j >= 0 and key(a[j]) > key(cur):
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = cur
    return a


def parcel_priority_key(p):
    """Earliest deadline first; ties -> higher profit first; then id (determinism)."""
    return (p["deadline"], -p["profit"], p["id"])
