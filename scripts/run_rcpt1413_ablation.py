"""
RCPT-1413 Falsification Test (4-seed MiniWoB++ CSS Pseudo-Link Ablation):
Compares:
  A) Baseline (semantic tags only: a, button, input — blind to <span class="alink">)
  B) Treatment (ISO-05 compact DOM attribute fusion: tagName, class, cursor:pointer, text + ISO-06 pre-click check)

Saves raw JSON evidence to evidence/rcpt1413_pseudolink_ablation.json.
Zero mocks, real headless Chromium via Playwright.
"""
import json
import platform
import re
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

MINIWOB_DIR = Path(r"C:\Users\veklom\.gemini\antigravity\scratch\miniwob-plusplus\miniwob\html\miniwob")
SEEDS = [101, 202, 303, 404]


def run_mode(page, filename: str, seed: int, fused: bool) -> dict:
    url = (MINIWOB_DIR / filename).as_uri()
    page.goto(url, wait_until="load")
    # Seed Math.random deterministically for paired A/B comparison across modes
    page.evaluate(f"""() => {{
      let s = {seed};
      Math.random = () => {{
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }};
    }}""")
    page.click("#sync-task-cover", timeout=5000)

    goal = page.inner_text("#query").strip()
    m = re.search(r'"([^"]+)"', goal)
    target = m.group(1) if m else ""

    t_obs0 = time.perf_counter()
    if fused:
        items = page.evaluate("""() => {
          const out = [];
          const nodes = document.querySelectorAll('#area *');
          for (const el of nodes) {
            const st = window.getComputedStyle(el);
            const tag = el.tagName.toLowerCase();
            const cls = (typeof el.className === 'string' ? el.className : '');
            const isInteractive = tag === 'a' || tag === 'button' || tag === 'input' || cls.includes('alink') || st.cursor === 'pointer';
            if (!isInteractive) continue;
            const txt = (el.textContent || '').trim();
            if (!txt) continue;
            out.push({ tag, cls, cursor: st.cursor, txt });
          }
          return out;
        }""")
    else:
        items = page.evaluate("""() => {
          const out = [];
          const nodes = document.querySelectorAll('#area a, #area button, #area input');
          for (const el of nodes) {
            const txt = (el.textContent || '').trim();
            out.push({ tag: el.tagName.toLowerCase(), cls: '', cursor: '', txt });
          }
          return out;
        }""")
    obs_ms = (time.perf_counter() - t_obs0) * 1000.0
    payload_bytes = len(json.dumps(items).encode("utf-8"))

    match = next((it for it in items if target and it["txt"].lower() == target.lower()), None)
    if not match:
        return {
            "task": filename,
            "seed": seed,
            "mode": "iso05_iso06_fused" if fused else "semantic_only_baseline",
            "goal": goal,
            "target": target,
            "found": False,
            "reward": 0.0,
            "solved": False,
            "obs_ms": round(obs_ms, 3),
            "payload_bytes": payload_bytes,
            "candidate_count": len(items),
        }

    # ISO-06 pre-click kinetic proofreading verification
    if fused:
        verified = page.evaluate("""(m) => {
          const nodes = document.querySelectorAll('#area *');
          for (const el of nodes) {
            const tag = el.tagName.toLowerCase();
            const cls = (typeof el.className === 'string' ? el.className : '');
            const txt = (el.textContent || '').trim();
            if (tag === m.tag && cls === m.cls && txt === m.txt) {
              el.click();
              return true;
            }
          }
          return false;
        }""", match)
    else:
        verified = page.evaluate("""(m) => {
          const nodes = document.querySelectorAll('#area a, #area button, #area input');
          for (const el of nodes) {
            if ((el.textContent || '').trim() === m.txt) {
              el.click();
              return true;
            }
          }
          return false;
        }""", match)

    reward = float(page.evaluate("() => Number(window.WOB_REWARD_GLOBAL || 0)"))
    return {
        "task": filename,
        "seed": seed,
        "mode": "iso05_iso06_fused" if fused else "semantic_only_baseline",
        "goal": goal,
        "target": target,
        "found": bool(verified),
        "reward": round(reward, 4),
        "solved": reward > 0,
        "obs_ms": round(obs_ms, 3),
        "payload_bytes": payload_bytes,
        "candidate_count": len(items),
    }


def main() -> None:
    out_dir = Path("evidence")
    out_dir.mkdir(parents=True, exist_ok=True)
    runs = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        for task in ["click-link.html", "click-button.html", "click-test-2.html"]:
            for seed in SEEDS:
                runs.append(run_mode(page, task, seed, fused=False))
                runs.append(run_mode(page, task, seed, fused=True))
        browser.close()

    base = [r for r in runs if r["mode"] == "semantic_only_baseline"]
    fused = [r for r in runs if r["mode"] == "iso05_iso06_fused"]
    payload = {
        "receipt": "RCPT-1413-ABLATION",
        "timestamp_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "environment": {
            "python": platform.python_version(),
            "os": f"{platform.system()} {platform.release()} ({platform.machine()})",
            "seeds": SEEDS,
        },
        "summary": {
            "baseline_solved": f"{sum(r['solved'] for r in base)}/{len(base)}",
            "baseline_avg_obs_ms": round(sum(r["obs_ms"] for r in base) / len(base), 3),
            "fused_solved": f"{sum(r['solved'] for r in fused)}/{len(fused)}",
            "fused_avg_obs_ms": round(sum(r["obs_ms"] for r in fused) / len(fused), 3),
            "decision_rule": "KEEP if fused L_obs <= 15.0 ms AND fused pass rate >= 80%",
        },
        "runs": runs,
    }
    out_path = out_dir / "rcpt1413_pseudolink_ablation.json"
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps(payload["summary"], indent=2))


if __name__ == "__main__":
    main()
