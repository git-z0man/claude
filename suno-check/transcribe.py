#!/usr/bin/env python3
"""Gesang abtrennen (Demucs) und transkribieren (faster-whisper), optional mit Soll-Text vergleichen.

Aufruf: python transcribe.py song.wav [--lyrics lyrics.txt] [--lang de] [--model small] [--no-demucs]
Ausgabe: JSON mit Transkript und je Soll-Zeile der beste Treffer (0..1).
Whisper verhört sich bei Gesang oft: Werte unter ~0.4 heißen "Zeile fehlt oder unverständlich",
nicht "falsch gesungen".
"""
import argparse
import difflib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import librosa
from faster_whisper import WhisperModel


def lyric_lines(text):
    out = []
    for line in text.splitlines():
        line = re.sub(r"\[[^\]]*\]", "", line)          # Meta-Tags
        line = re.sub(r"\(([^)]*)\)", r"\1", line)     # runde Klammern werden gesungen
        line = line.strip()
        if line and line not in out:
            out.append(line)
    return out


def norm(s):
    return re.sub(r"[^\w\s]", "", s.lower()).split()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("--lyrics")
    ap.add_argument("--lang")
    ap.add_argument("--model", default="small")
    ap.add_argument("--no-demucs", action="store_true")
    a = ap.parse_args()

    src = a.audio
    if not a.no_demucs:
        tmp = tempfile.mkdtemp()
        subprocess.run([sys.executable, "-m", "demucs", "--two-stems", "vocals", "-n", "htdemucs",
                        "-o", tmp, a.audio], check=True, capture_output=True)
        src = str(next(Path(tmp).rglob("vocals.wav")))

    audio, _ = librosa.load(src, sr=16000, mono=True)  # als Array: umgeht PyAV-Versionsprobleme
    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    segs, info = model.transcribe(audio, language=a.lang, vad_filter=True)
    lines = [s.text.strip() for s in segs]
    result = {"sprache": info.language, "sprache_sicherheit": round(info.language_probability, 2),
              "transkript": lines}

    if a.lyrics:
        heard = [norm(l) for l in lines]
        scores = []
        for line in lyric_lines(Path(a.lyrics).read_text(encoding="utf-8")):
            want = norm(line)
            best = max((difflib.SequenceMatcher(None, want, h).ratio() for h in heard), default=0.0)
            # Teiltreffer über zwei aufeinanderfolgende Whisper-Zeilen
            for i in range(len(heard) - 1):
                best = max(best, difflib.SequenceMatcher(None, want, heard[i] + heard[i + 1]).ratio())
            scores.append({"zeile": line, "treffer": round(best, 2)})
        result["zeilen"] = scores
        result["unklar"] = [s["zeile"] for s in scores if s["treffer"] < 0.4]
        result["abdeckung"] = round(sum(s["treffer"] >= 0.4 for s in scores) / max(1, len(scores)), 2)

    print(json.dumps(result, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
