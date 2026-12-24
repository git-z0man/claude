#!/usr/bin/env python3
"""Regel-Check eines audio-create-Payloads gegen die Projektanweisung (Suno v6).

Aufruf: python lint.py payload.json      (oder JSON über stdin)
Payload-Felder wie beim Suno-Konnektor: lyrics, style, negative_style, title, model,
vocal_gender, duration, duration_strict, max_mode, controls{variety, weirdness, style_influence}.
Ausgabe: Liste von Fehlern (blockieren) und Hinweisen. Exit-Code 1 bei Fehlern.
"""
import json
import re
import sys

STRUCTURE = re.compile(r"^\[(intro|verse|pre-chorus|chorus|post-chorus|hook|bridge|final chorus|outro|end|"
                       r"drop|build|breakdown|interlude|instrumental|break|refrain|fade out|male|female|both)",
                       re.I)
PLACEBO = re.compile(r"\[[^\]]*:\s*\d+\s*%\]|\[(is_)?max_mode|\[quality", re.I)
NEGATION = re.compile(r"\b(no|without|not|non|avoid)\s+\w+", re.I)
CLICHES = ["fire", "alive", "sky", "stars", "forever", "higher"]
# Kamen bis Dezember 2026 in fast jedem Song gemeinsam vor.
STOCK = {
    "Uhrzeit": re.compile(r"\b(quarter|half) (past|to)\b|\b\w+ a\.?m\b|\bo'clock\b|\b\w+ in the morning\b|"
                          r"\b(viertel|halb|kurz) (vor|nach|\w+)\b|\b\w+ uhr\b", re.I),
    "Kleidungsstück": re.compile(r"\b(jacket|coat|scarf|jumper|sweater|dress|shirt|denim|jeans|hoodie|boots|heels|shoes|sandals|"
                                 r"clothes|jacke|mantel|schal|hemd|kleid|schuhe|pulli)\b", re.I),
    "Telefon/Mailbox": re.compile(r"\b(voicemail|missed calls?|mailbox|phone|handy)\b", re.I),
}


def lint(p):
    err, warn = [], []
    lyrics = p.get("lyrics") or ""
    style = p.get("style") or ""
    neg = p.get("negative_style") or ""

    # --- Lyrics ---
    if not p.get("instrumental"):
        if not lyrics.strip():
            err.append("Lyrics fehlen")
        blocks = [b.strip() for b in re.split(r"\n\s*\n", lyrics) if b.strip()]
        for b in blocks:
            first = b.splitlines()[0].strip()
            if not first.startswith("["):
                err.append(f"Sektion ohne Struktur-Tag: „{first[:40]}“")
        for n, line in enumerate(lyrics.splitlines(), 1):
            s = line.strip()
            if re.search(r"\S.*\[[^\]]+\]", s) and not s.startswith("["):
                err.append(f"Z.{n}: Meta-Tag mitten im Text: „{s[:50]}“")
            for tag in re.findall(r"\[([^\]]+)\]", s):
                parts = [x.strip() for x in tag.split("|")]
                if len(parts) > 5:
                    err.append(f"Z.{n}: Pipe-Stack mit {len(parts)} Elementen (max. 5)")
                for x in parts:
                    if len(x.split()) > 4:
                        warn.append(f"Z.{n}: Element „{x}“ länger als 4 Wörter")
            if PLACEBO.search(s):
                err.append(f"Z.{n}: Regler-Tag ist Placebo und wird evtl. gesungen: „{s}“")
            if re.search(r"\b\d{2,3}\s?bpm\b|\bin [a-g](#|b| sharp| flat)? (major|minor)\b", s, re.I):
                warn.append(f"Z.{n}: BPM/Key gehören ins Style-Feld, nicht in die Lyrics")
        # Sektionen, deren gesungene Zeilen nur aus runden Klammern bestehen
        for b in blocks:
            sung = [l.strip() for l in b.splitlines()[1:] if l.strip() and not l.strip().startswith("[")]
            if sung and all(l.startswith("(") and l.endswith(")") for l in sung):
                warn.append(f"Sektion {b.splitlines()[0].strip()} hat nur Klammer-Zeilen: wird oft nicht gesungen")
            caps = [w for l in sung for w in re.findall(r"\b[A-ZÄÖÜ]{2,}\b", l)]
            if len(caps) > 3:
                warn.append(f"Sektion {b.splitlines()[0].strip()}: {len(caps)} Wörter in CAPS (max. 3)")
        if not re.search(r"\[(end|fade out)\]|\[outro[^\]]*(stop|fade|hit|end)", lyrics, re.I):
            warn.append("Kein bewusst gesetztes Ende ([Outro: …] + [Fade Out]/[End])")
        if len(lyrics) > 5000:
            err.append(f"Lyrics {len(lyrics)} Zeichen (Limit 5000)")
        low = lyrics.lower()
        hits = [c for c in CLICHES if re.search(rf"\b{c}\b", low)]
        if hits:
            warn.append("Klischee-Wörter: " + ", ".join(hits))
        sung = re.sub(r"\[[^\]]*\]", "", lyrics)
        stock = [f"{k} („{m.group(0)}“)" for k, r in STOCK.items() if (m := r.search(sung))]
        if len(stock) > 1:  # eine allein ist in Ordnung, die Kombination war das Muster
            warn.append("Häufige Requisiten kombiniert: " + ", ".join(stock) + ". Eine davon reicht meist")
        duet = re.search(r"\[(male|female|both)\]", lyrics, re.I)
        if duet and p.get("vocal_gender"):
            err.append("Duett-Tags gesetzt: vocal_gender muss leer bleiben")

    # --- Style ---
    if not style.strip():
        err.append("Style fehlt")
    if len(style) > 1000:
        err.append(f"Style {len(style)} Zeichen (Limit 1000)")
    elif len(style) > 800:
        warn.append(f"Style {len(style)} Zeichen (Ziel 400–800)")
    for m in NEGATION.finditer(style):
        err.append(f"Verneinung im Style („{m.group(0)}“) wird als Einfügen gelesen: ins Exclude verschieben")
    if not re.search(r"\b\d{2,3}\s?bpm\b", style, re.I):
        warn.append("Kein BPM-Wert im Style")
    if not re.search(r"\bin [a-g](#|b| sharp| flat)?\s?(major|minor)\b", style, re.I):
        warn.append("Keine Tonart im Style („in A minor“)")
    if re.search(r"short radio edit", style, re.I):
        warn.append("„short radio edit“ führte oft zu Abbrüchen; besser „full-length radio song“")
    if re.search(r"\b(no|without)\s", neg, re.I):
        err.append("Exclude Styles ohne „no/without“ schreiben, nur schlichte Begriffe")

    # --- Einstellungen ---
    if p.get("model") not in ("v6.1", "v6.1-wild", "v6", "v6-wild", "v6-mini"):
        err.append(f"Modell „{p.get('model')}“ ungültig (v6.1, v6.1-wild, v6, v6-wild, v6-mini)")
    if p.get("max_mode") is not True:
        warn.append("max_mode nicht true (Projektstandard: an)")
    if (p.get("controls") or {}).get("variety") != 2:
        warn.append("controls.variety nicht 2 (Projektstandard: High)")
    if p.get("duration") is not None and p.get("duration_strict") is not False:
        err.append("duration gesetzt: duration_strict muss false sein")
    if not p.get("title"):
        warn.append("Titel fehlt")
    for k in ("weirdness", "style_influence", "audio_influence"):
        v = (p.get("controls") or {}).get(k)
        if v is not None and not 0 <= v <= 1:
            err.append(f"controls.{k}={v}: als Bruch 0–1 angeben")
    if (p.get("controls") or {}).get("audio_influence") is not None and not p.get("voice_id"):
        err.append("audio_influence nur zusammen mit voice_id")
    return err, warn


if __name__ == "__main__":
    raw = open(sys.argv[1], encoding="utf-8").read() if len(sys.argv) > 1 else sys.stdin.read()
    errors, warnings = lint(json.loads(raw))
    print(json.dumps({"ok": not errors, "fehler": errors, "hinweise": warnings}, ensure_ascii=False, indent=1))
    sys.exit(1 if errors else 0)
