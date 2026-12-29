"""
Real, reproducible BrowserGym / MiniWoB++ live Chromium run.
Zero mocks, zero fabricated scores. Saves raw JSON evidence to evidence/miniwob_live_run.json.
"""
import json
import os
import platform
import time
from pathlib import Path
import gymnasium as gym
import browsergym.miniwob  # noqa: F401 - registers miniwob envs

TASKS = [
    "browsergym/miniwob.click-test-2",
    "browsergym/miniwob.click-button",
]

def run_task(env_id: str) -> dict:
    t0 = time.perf_counter()
    env = gym.make(env_id, headless=True)
    try:
        obs, info = env.reset(seed=42)
        goal = str(obs.get("goal", ""))
        axtree = str(obs.get("axtree_txt", ""))
        # Measure real live environment boot + reset + observation capture
        reset_ms = (time.perf_counter() - t0) * 1000.0
        # Perform a real noop step to prove live Chromium round-trip
        t_step = time.perf_counter()
        obs2, reward, terminated, truncated, info2 = env.step("noop()")
        step_ms = (time.perf_counter() - t_step) * 1000.0
        return {
            "env_id": env_id,
            "status": "LIVE_EXECUTED",
            "goal": goal[:200],
            "axtree_chars": len(axtree),
            "reset_ms": round(reset_ms, 2),
            "step_roundtrip_ms": round(step_ms, 2),
            "reward_noop_baseline": float(reward),
            "terminated": bool(terminated),
            "truncated": bool(truncated),
        }
    except Exception as exc:
        return {
            "env_id": env_id,
            "status": "ERROR",
            "error": str(exc),
        }
    finally:
        env.close()

def main() -> None:
    out_dir = Path("evidence")
    out_dir.mkdir(parents=True, exist_ok=True)
    results = [run_task(t) for t in TASKS]
    payload = {
        "suite": "browsergym.miniwob (official package, live headless Chromium)",
        "timestamp_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "environment": {
            "python": platform.python_version(),
            "os": f"{platform.system()} {platform.release()} ({platform.machine()})",
            "note": "Real live environment boot/observation/step baseline. Not a leaderboard submission.",
        },
        "tasks": results,
    }
    out_path = out_dir / "miniwob_live_run.json"
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps(payload, indent=2))

if __name__ == "__main__":
    main()
