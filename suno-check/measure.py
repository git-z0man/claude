#!/usr/bin/env python3
"""Technische Messung eines Songs: Lautheit, True Peak, Clipping, Dynamik, Ende.

Aufruf: python measure.py song.wav [weitere.wav ...]   -> eine JSON-Zeile pro Datei
"""
import json
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import resample_poly


def measure(path):
    x, sr = sf.read(path, always_2d=True)
    meter = pyln.Meter(sr)
    lufs = meter.integrated_loudness(x)
    true_peak = 20 * np.log10(np.max(np.abs(resample_poly(x, 4, 1, axis=0))) + 1e-12)
    clip_samples = int(np.sum(np.abs(x) >= 0.999))

    # Kurzzeit-Lautheit in 3-s-Fenstern, 1 s Schritt -> Dynamik (LRA-Näherung)
    win = 3 * sr
    short = []
    for i in range(0, max(1, len(x) - win), sr):
        seg = x[i:i + win]
        short.append(meter.integrated_loudness(seg) if np.any(seg) else -70.0)
    short = np.array(short)
    short = short[short > -60]
    lra = float(np.percentile(short, 95) - np.percentile(short, 10)) if len(short) else 0.0

    # Pegel 1,5 s bis 0,5 s vor Schluss: bei Fade/Ausklang deutlich leiser als der Song
    tail = x[len(x) - int(1.5 * sr):len(x) - int(0.5 * sr)]
    tail_db = 20 * np.log10(np.sqrt(np.mean(tail ** 2)) + 1e-12)
    full_db = 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    mono = x.mean(axis=1)
    side = (x[:, 0] - x[:, 1]) / 2 if x.shape[1] > 1 else mono * 0
    width = float(np.sqrt(np.mean(side ** 2)) / (np.sqrt(np.mean(mono ** 2)) + 1e-12))

    flags = []
    if clip_samples > 0 or true_peak > -0.1:
        flags.append("clipping")
    # Ende fast so laut wie der Song -> harter Schnitt oder Abbruch (bei Sudden-Stop-Ende gewollt)
    if tail_db > full_db - 6:
        flags.append("harter_schluss")
    if lufs > -8:
        flags.append("ueberkomprimiert")
    if lufs < -20:
        flags.append("sehr_leise")

    return {
        "datei": path.split("/")[-1],
        "dauer_s": round(len(x) / sr, 1),
        "lufs": round(lufs, 1),
        "true_peak_dbtp": round(float(true_peak), 2),
        "clip_samples": clip_samples,
        "lra_lu": round(lra, 1),
        "stereo_breite": round(width, 2),
        "ende_minus_gesamt_db": round(float(tail_db - full_db), 1),
        "flags": flags,
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for p in sys.argv[1:]:
        print(json.dumps(measure(p), ensure_ascii=False))
