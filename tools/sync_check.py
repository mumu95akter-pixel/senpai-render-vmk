"""
sync_check.py  -  prove that the picture matches the voiceover BEFORE the full render.

Checks slot_map.json against timeline.json (no gaps, no overlaps, every beat covered, hook
cut speed, slot length, duplicates, scores), and, if you give it a video, pulls one frame
from the middle of every slot into sync_report.html so you can SEE word vs picture.

Usage:
  python tools/sync_check.py public/data/timeline.json public/data/slot_map.json
  python tools/sync_check.py public/data/timeline.json public/data/slot_map.json out/stills
      (out/stills = a folder with one Remotion still per slot, named <slot>.jpg, rendered at the
       slot's middle frame; no video render needed)
  python tools/sync_check.py public/data/timeline.json public/data/slot_map.json out/final.mp4
Exit code 1 = at least one FAIL. Fix and run again until it prints "ALL CHECKS PASSED".

slot_map.json = a list of slots, in time order:
  {"slot": "scene_01_s01", "beat": "scene_01_b01", "start_frame": 0, "end_frame": 54,
   "words": "Jaden Smith is twenty-eight years old.", "must_see": "Jaden Smith face close-up",
   "asset": "public/images/jaden_2025.jpg", "asset_type": "photo", "in_sec": 0,
   "overlay": "28", "score": 2}
"""
import html, json, subprocess, sys
from collections import Counter
from pathlib import Path

HOOK_SECONDS = 15.0     # the hook window
HOOK_MAX_SLOT = 2.5     # max seconds per picture inside the hook
MAX_SLOT = 5.0          # max seconds per picture anywhere else
MIN_SLOT = 0.4          # shorter than this is a flash, not a cut


def video_seconds(p):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout
    return float(out.strip())


def write_grid(folder, rows, img_dir):
    page = ["<html><meta charset=utf-8><style>body{font:14px sans-serif;background:#111;color:#eee}"
            ".g{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.c{background:#222;padding:6px}"
            "img{width:100%}.w{color:#ffd76a}.m{color:#8fd}.bad{outline:3px solid red}</style>"
            "<h2>Does every picture match its words?</h2><div class=g>"]
    for s, name, mid in rows:
        cls = "c bad" if s.get("score", 0) < 2 else "c"
        page.append(f"<div class='{cls}'><img src='{img_dir}/{name}'><b>{s['slot']}</b> "
                    f"{int(mid//60)}:{mid%60:04.1f}<div class=w>\"{html.escape(s['words'])}\"</div>"
                    f"<div class=m>must see: {html.escape(s['must_see'])}</div>"
                    f"<div>{html.escape(s.get('overlay') or '')}</div></div>")
    page.append("</div></html>")
    rep = Path(folder) / "sync_report.html"
    rep.write_text("\n".join(page), encoding="utf-8")
    print(f"Frame grid: {rep}  ({len(rows)} frames). Open it and look at every card.")


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    tl = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    slots = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
    video = Path(sys.argv[3]) if len(sys.argv) > 3 else None
    stills = None
    if video and video.is_dir():
        stills, video = video, None
    fps = tl["fps"]
    fails, warns = [], []
    beats = {b["id"]: b for s in tl["scenes"] for b in s["beats"]}
    slots = sorted(slots, key=lambda s: s["start_frame"])

    # 1. the slots tile the whole timeline exactly
    if slots[0]["start_frame"] != 0:
        fails.append(f"first slot starts at frame {slots[0]['start_frame']}, must be 0")
    for a, b in zip(slots, slots[1:]):
        if b["start_frame"] > a["end_frame"]:
            fails.append(f"GAP {a['end_frame']}-{b['start_frame']} between {a['slot']} and {b['slot']} (black/frozen frames)")
        if b["start_frame"] < a["end_frame"]:
            fails.append(f"OVERLAP {a['slot']} / {b['slot']} at frame {b['start_frame']}")
    if slots[-1]["end_frame"] != tl["total_frames"]:
        fails.append(f"last slot ends at {slots[-1]['end_frame']}, voiceover ends at {tl['total_frames']}")

    # 2. every slot sits inside its own beat (picture changes WITH the words)
    covered = Counter()
    for s in slots:
        b = beats.get(s.get("beat"))
        if not b:
            fails.append(f"{s['slot']}: unknown beat '{s.get('beat')}'"); continue
        covered[b["id"]] += 1
        if s["start_frame"] < b["start_frame"] - 1 or s["end_frame"] > b["end_frame"] + 1:
            fails.append(f"{s['slot']}: frames {s['start_frame']}-{s['end_frame']} spill outside beat "
                         f"{b['id']} ({b['start_frame']}-{b['end_frame']}) -> picture is out of sync with \"{b['text'][:50]}\"")
        sec = (s["end_frame"] - s["start_frame"]) / fps
        start_sec = s["start_frame"] / fps
        limit = HOOK_MAX_SLOT if start_sec < HOOK_SECONDS else MAX_SLOT
        if sec > limit + 0.05:
            fails.append(f"{s['slot']}: {sec:.1f}s on one picture (max {limit}s {'in the hook' if limit == HOOK_MAX_SLOT else ''})")
        if sec < MIN_SLOT:
            warns.append(f"{s['slot']}: only {sec:.2f}s, too short to read")
        if not s.get("must_see") or not s.get("asset"):
            fails.append(f"{s['slot']}: missing must_see or asset")
        if s.get("score", 0) == 0:
            fails.append(f"{s['slot']}: score 0 (picture does not match the words)")
    for bid in beats:
        if not covered[bid]:
            fails.append(f"beat {bid} has no slot: \"{beats[bid]['text'][:60]}\"")

    # 3. quality numbers
    scores = [s.get("score", 0) for s in slots]
    pct2 = 100 * scores.count(2) / len(scores)
    if pct2 < 80:
        fails.append(f"only {pct2:.0f}% of slots score 2 (need 80%+)")
    dup = [a for a, n in Counter(s["asset"] + "@" + str(s.get("in_sec", "")) for s in slots).items() if n > 1]
    for d in dup:
        warns.append(f"same asset+in point used more than once: {d}")
    hook = [s for s in slots if s["start_frame"] / fps < HOOK_SECONDS]
    if len(hook) < 6:
        fails.append(f"hook (first {HOOK_SECONDS:.0f}s) has only {len(hook)} pictures, need 6+")
    if not any(s.get("overlay") for s in hook):
        fails.append("hook has no on-screen text overlay")

    # 4. rendered file length and frames
    rows = []
    if video:
        vs = video_seconds(video)
        if vs > tl["total_seconds"] + 0.1:
            fails.append(f"video is {vs:.2f}s, voiceover timeline is {tl['total_seconds']:.2f}s (too long)")
        elif vs < tl["total_seconds"] - 0.1:
            warns.append(f"video is {vs:.2f}s but voiceover is {tl['total_seconds']:.2f}s. OK for a preview "
                         "of the first minutes; on the FULL render this is a FAIL")
        shots = video.parent / "sync_frames"
        shots.mkdir(exist_ok=True)
        for s in slots:
            mid = (s["start_frame"] + s["end_frame"]) / 2 / fps
            if mid > vs:
                continue  # partial preview render
            img = shots / f"{s['slot']}.jpg"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{mid:.3f}", "-i", str(video),
                            "-frames:v", "1", "-vf", "scale=480:-2", "-q:v", "4", str(img)])
            rows.append((s, img.name, mid))
        write_grid(video.parent, rows, "sync_frames")

    if stills:
        rows = []
        for s in slots:
            img = stills / f"{s['slot']}.jpg"
            if not img.exists():
                fails.append(f"{s['slot']}: no still {img.name} (render it with remotion still at frame "
                             f"{(s['start_frame'] + s['end_frame']) // 2})")
            rows.append((s, img.name, (s["start_frame"] + s["end_frame"]) / 2 / fps))
        write_grid(stills.parent, rows, stills.name)

    for w in warns: print("WARN", w)
    for f in fails: print("FAIL", f)
    print(f"{len(slots)} slots, {pct2:.0f}% score 2, hook pictures: {len(hook)}")
    if fails:
        print(f"{len(fails)} FAILS. Fix slot_map.json / the composition and run again.")
        sys.exit(1)
    print("ALL CHECKS PASSED")


if __name__ == "__main__":
    main()
