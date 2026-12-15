"""Checks for scripts/guides/data/cod-chaotic.json: Japanese anywhere a reader sees (macro_ja aside), the length
limits, every step's strict and en, refs on disk, and the A/B/C rule (a seat has one point or three, never 2 or 4).
usage (repo root): python -I scripts/guides/builders/cod-chaotic/cod/tools/check.py"""
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
F = "scripts/guides/data/cod-chaotic.json"
g = json.load(open(F, encoding="utf-8"))
bad = []
JA = re.compile(r"[぀-ヿ㐀-䶿一-鿿ｦ-ﾟ]")


def walk(v, path):
    if isinstance(v, dict):
        for k, x in v.items():
            if k == "macro_ja":
                continue
            walk(x, f"{path}.{k}")
    elif isinstance(v, list):
        for i, x in enumerate(v):
            walk(x, f"{path}[{i}]")
    elif isinstance(v, str) and JA.search(v) and not v.startswith("https://"):
        bad.append(f"japanese at {path}: {v[:60]}")


walk(g, "")


def lim(s, n, where):
    if s is not None and len(s) > n:
        bad.append(f"{where}: {len(s)} > {n}: {s[:50]}")


gd = g["guide"]
lim(gd["note"], 1000, "guide.note")
lim(gd["en"]["note"], 1000, "guide.en.note")
lim(gd["name"], 80, "guide.name")


def seats(scene, where):
    for seat, pts in (scene.get("roles") or {}).items():
        n = 1 if isinstance(pts[0], (int, float)) else len(pts)
        if n not in (1, 3):
            bad.append(f"{where} {seat}: {n} points")


for i, s in enumerate(g["steps"]):
    w = f"step {i}"
    if "strict" not in s or "en" not in s:
        bad.append(f"{w}: strict/en missing")
    lim(s["name"], 80, f"{w} name")
    lim(s["en"]["name"], 80, f"{w} en.name")
    lim(s["note"], 1000, f"{w} note")
    lim(s["en"]["note"], 1000, f"{w} en.note")
    for k, v in (s.get("says") or {}).items():
        lim(v, 200, f"{w} says.{k}")
    for k, v in (s["en"].get("says") or {}).items():
        lim(v, 200, f"{w} en.says.{k}")
    if set(s.get("says") or {}) != set(s["en"].get("says") or {}):
        bad.append(f"{w}: says / en.says seats differ")
    for j, r in enumerate(s.get("refs", [])):
        lim(r["say"], 160, f"{w} ref {j}")
        if not os.path.exists(os.path.join(os.path.dirname(F), r["src"])):
            bad.append(f"{w} ref {j}: {r['src']} missing")
    for j, r in enumerate(s["en"].get("refs", [])):
        lim(r, 160, f"{w} en ref {j}")
    if len(s.get("refs", [])) != len(s["en"].get("refs", [])):
        bad.append(f"{w}: refs / en.refs differ")
    if s["scene"]:
        seats(s["scene"], w)

for i, p in enumerate(g["cheatsheet"]["panels"]):
    w = f"panel {i}"
    lim(p["title"], 60, f"{w} title")
    lim(p["title_en"], 60, f"{w} title_en")
    for l in p.get("lines", []) + p.get("lines_en", []):
        lim(l, 40, f"{w} line")
    seats(p["scene"], w)

for r in g["rewards"]:
    lim(r["name"], 80, f"reward {r['name']}")

print("\n".join(bad) if bad else "all checks pass")
print("steps", len(g["steps"]), "scenes", sum(1 for s in g["steps"] if s["scene"]),
      "refs", sum(len(s.get("refs", [])) for s in g["steps"]), "panels", len(g["cheatsheet"]["panels"]))
