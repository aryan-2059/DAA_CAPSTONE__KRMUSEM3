"""0/1 Knapsack by Dynamic Programming (Phase 2). Adapted from Lab 2."""


def knapsack_01(weights, profits, capacity):
    """Return (best_profit, chosen_indices, dp_table).

    dp[i][w] = best profit using the first i items with capacity w.
        dp[i][w] = dp[i-1][w]                              if wt_i > w
                 = max(dp[i-1][w], dp[i-1][w-wt_i] + p_i)  otherwise
    Time O(n*W), space O(n*W). Weights must be non-negative integers:
    the DP indexes columns by weight, so 4.5 kg would not be a valid column.
    """
    n = len(weights)
    assert all(isinstance(w, int) and w >= 0 for w in weights), "integer weights only"
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        wt, pr = weights[i - 1], profits[i - 1]
        for w in range(capacity + 1):
            dp[i][w] = dp[i - 1][w]
            if wt <= w and dp[i - 1][w - wt] + pr > dp[i][w]:
                dp[i][w] = dp[i - 1][w - wt] + pr

    # Backtrack: if the cell differs from the one above, item i-1 was taken.
    chosen, w = [], capacity
    for i in range(n, 0, -1):
        if dp[i][w] != dp[i - 1][w]:
            chosen.append(i - 1)
            w -= weights[i - 1]
    chosen.reverse()
    return dp[n][capacity], chosen, dp
