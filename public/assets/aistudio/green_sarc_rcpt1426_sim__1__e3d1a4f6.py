"""
Green SARC (Theta(n^2) Scope/Breaker) + RCPT-1426 (64 KB Ring-3 Arena)
Combined Budget & Rollout Capacity Simulation

Measures:
  1. Token/Cost Budget Freed: Unconstrained State Snowball (Theta(n^2), c2=216) vs.
     Green SARC Adapter-Node Scoping + Action-Time Circuit Breaker (~11.4% runaway tail cut),
     applying Green SARC's Efficiency-Composition Rule: 1 / (1 - rho).
  2. Latency & Arena Overhead (10,000 depth-128 branches): Dynamic JSON/Heap allocation vs.
     RCPT-1426 64 KB Ring-3 fixed-offset monotonic arena (child_offset > parent_offset,
     <= 4 chained frames, fast zeroization reset).
  3. Net Extra Verified Reasoning Rollouts: Combined token + latency budget capacity under
     fixed per-epoch resource ceilings across 2 deterministic seeds.
"""

import json
import struct
import time
import numpy as np


# --- 1. Green SARC Token/Cost Budget Simulation ---

def simulate_green_sarc_rollouts(seed: int, n_trajectories: int = 2500, budget_tokens: int = 25_000_000):
    """
    Simulates multi-step reasoning trajectories calibrated to Green SARC §4 & §11.6:
      - Unconstrained State Snowball: c1*n + c2*n^2 with median c2 = 216 (SWE-rebench)
      - 11.4% runaway tail beyond 1.5x median depth (median=24 for local reasoning, tail=36..65)
      - Adapter-Node Scoping: caps per-hop increment, collapsing quadratic growth to linear
      - Action-Time Circuit Breaker: halts runaway loops at 1.5x median depth (36)
    """
    rng = np.random.default_rng(seed)

    is_tail = rng.random(n_trajectories) < 0.114
    depths = np.where(
        is_tail,
        rng.integers(36, 66, size=n_trajectories),
        rng.integers(10, 36, size=n_trajectories),
    )

    s0 = 200
    c1 = 268  # p = 268 -> p/2 = 134
    c2_arr = rng.normal(216.0, 35.0, size=n_trajectories).clip(134.0, 350.0)
    scope_cap_per_hop = 360  # Green SARC §4 Adapter-Node scope cap

    snowball_costs = c1 * depths + c2_arr * (depths ** 2)

    capped_depths = np.minimum(depths, 36)
    scoped_costs = capped_depths * s0 + capped_depths * scope_cap_per_hop

    cum_snowball = np.cumsum(snowball_costs)
    cum_scoped = np.cumsum(scoped_costs)

    rollouts_snowball = int(np.searchsorted(cum_snowball, budget_tokens, side="right"))
    rollouts_scoped = int(np.searchsorted(cum_scoped, budget_tokens, side="right"))

    mean_snowball = float(np.mean(snowball_costs))
    mean_scoped = float(np.mean(scoped_costs))
    rho_token = 1.0 - (mean_scoped / mean_snowball)
    composition_multiplier = 1.0 / (1.0 - rho_token)

    thm1_snowball_d40 = 40 * 200 + 60 * 40 * 39
    thm1_scoped_d40 = 40 * 200 + 40 * 360

    return {
        "seed": seed,
        "mean_snowball_tokens": round(mean_snowball, 1),
        "mean_green_sarc_tokens": round(mean_scoped, 1),
        "token_savings_rho": round(rho_token, 4),
        "composition_multiplier": round(composition_multiplier, 2),
        "breaker_trips_pct": round(float(np.mean(is_tail) * 100.0), 2),
        "budget_tokens": budget_tokens,
        "rollouts_unconstrained": rollouts_snowball,
        "rollouts_green_sarc": rollouts_scoped,
        "extra_rollouts_from_tokens": rollouts_scoped - rollouts_snowball,
        "thm1_depth40_ratio": round(thm1_snowball_d40 / thm1_scoped_d40, 2),
    }


# --- 2. RCPT-1426 64 KB Ring-3 Fixed-Offset Monotonic Arena Benchmark ---

ARENA_SIZE = 65536        # 64 KB Ring-3 arena
HEADER_FMT = "<IIII"      # frame_count, cursor_offset, content_hash, pinned_seed
HEADER_SIZE = struct.calcsize(HEADER_FMT)
NODE_FMT = "<IIId"        # node_id, parent_offset, child_offset, score
NODE_SIZE = struct.calcsize(NODE_FMT)


def benchmark_rcpt1426_arena(seed: int, n_branches: int = 10_000, depth: int = 128):
    """
    Compares 10,000 depth-128 branch traversals/writes:
      - Baseline: dynamic dict/JSON serialization + per-branch allocation
      - RCPT-1426: pre-allocated 64 KB Ring-3 fixed-offset arena with O(1) monotonic
        offset check (child_offset > parent_offset) and fast zeroization reset.
    """
    rng = np.random.default_rng(seed)
    arena = bytearray(ARENA_SIZE)
    scores = rng.uniform(0.0, 1.0, size=(n_branches, depth))

    t0 = time.perf_counter_ns()
    baseline_bytes = 0
    for b in range(n_branches):
        branch_nodes = []
        for d in range(depth):
            branch_nodes.append({
                "id": d,
                "parent": max(0, d - 1),
                "child": d + 1,
                "score": float(scores[b, d]),
            })
        payload = json.dumps(branch_nodes).encode("utf-8")
        baseline_bytes += len(payload)
    baseline_total_ms = (time.perf_counter_ns() - t0) / 1e6
    baseline_per_branch_us = (baseline_total_ms * 1000.0) / n_branches

    arena_latencies_us = []
    reset_latencies_us = []
    monotonic_violations = 0
    spills = 0

    for b in range(n_branches):
        tr0 = time.perf_counter_ns()
        used = HEADER_SIZE + depth * NODE_SIZE
        arena[:used] = b"\x00" * used
        struct.pack_into(HEADER_FMT, arena, 0, 1, HEADER_SIZE, 0xA5A5A5A5, seed & 0xFFFFFFFF)
        reset_latencies_us.append((time.perf_counter_ns() - tr0) / 1000.0)

        tb0 = time.perf_counter_ns()
        cursor = HEADER_SIZE
        parent_off = 0
        for d in range(depth):
            child_off = cursor
            if child_off <= parent_off:
                monotonic_violations += 1
                break
            if child_off + NODE_SIZE > ARENA_SIZE:
                spills += 1
                break
            struct.pack_into(NODE_FMT, arena, child_off, d, parent_off, child_off, float(scores[b, d]))
            parent_off = child_off
            cursor += NODE_SIZE
        arena_latencies_us.append((time.perf_counter_ns() - tb0) / 1000.0)

    arena_p50_us = float(np.percentile(arena_latencies_us, 50))
    arena_p99_us = float(np.percentile(arena_latencies_us, 99))
    reset_p50_us = float(np.percentile(reset_latencies_us, 50))

    wall_budget_ms = 100.0
    baseline_rollout_ms = 42.9 + (baseline_per_branch_us / 1000.0)
    combined_rollout_ms = 4.6 + (arena_p50_us / 1000.0) + (reset_p50_us / 1000.0)

    return {
        "seed": seed,
        "branches": n_branches,
        "depth": depth,
        "baseline_per_branch_us": round(baseline_per_branch_us, 2),
        "arena_p50_us": round(arena_p50_us, 2),
        "arena_p99_us": round(arena_p99_us, 2),
        "ring3_reset_p50_us": round(reset_p50_us, 2),
        "arena_speedup_x": round(baseline_per_branch_us / arena_p50_us, 2),
        "monotonic_violations": monotonic_violations,
        "arena_spills": spills,
        "bytes_per_branch_json": round(baseline_bytes / n_branches, 1),
        "bytes_per_branch_arena": HEADER_SIZE + depth * NODE_SIZE,
        "rollouts_per_100ms_baseline": int(wall_budget_ms // baseline_rollout_ms),
        "rollouts_per_100ms_combined": int(wall_budget_ms // combined_rollout_ms),
    }


if __name__ == "__main__":
    results = {}
    for idx, s in enumerate([2705751024, 3199958622], start=1):
        gs = simulate_green_sarc_rollouts(seed=s)
        ar = benchmark_rcpt1426_arena(seed=s)
        results[f"seed_{idx}"] = {
            "green_sarc": gs,
            "rcpt_1426_arena": ar,
            "net_capacity_gain": {
                "token_budget_rollout_gain_x": gs["composition_multiplier"],
                "extra_rollouts_per_25M_tokens": gs["extra_rollouts_from_tokens"],
                "verified_rollouts_per_100ms_baseline": ar["rollouts_per_100ms_baseline"],
                "verified_rollouts_per_100ms_combined": ar["rollouts_per_100ms_combined"],
            },
        }
    print(json.dumps(results, indent=2))
