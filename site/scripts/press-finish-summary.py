import json, sys
# Prints one line per run of press-finish-checks.ts: python3 site/scripts/press-finish-summary.py out.jsonl
for line in open(sys.argv[1]):
    if not line.startswith("{"):
        continue
    d = json.loads(line)
    x, w = d["done"], d["wide"]
    r = lambda v: None if v is None else round(v, 1)
    gap = [(q["text"][:12], r(q["top"] - x["paper"]["bottom"]), r(q["height"]), r(q["left"]), r(q["right"])) for q in x["buttons"]]
    print(d["app"], d["size"], d["look"], d["motion"][:3],
          "| body", r(x["body"]["left"]), r(x["body"]["right"]), "paper", r(x["paper"]["left"]), r(x["paper"]["right"]),
          "wide", r(w["body"]["left"]), r(w["body"]["right"]), r(w["paper"]["left"]), r(w["paper"]["right"]),
          "| lead", r(x["leadAboveInk"]), "paperTop-slotTop", r(x["paper"]["top"] - x["slot"]["top"]), "lipB-paperTop", r(x["lip"]["bottom"] - x["paper"]["top"]),
          "| blank", r(x["blankBelowInk"]), "btn", gap, "jump", d["paperTopJump"], "tongueGone", d["tongueGoneMs"])
