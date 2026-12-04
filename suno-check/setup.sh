#!/usr/bin/env bash
# Installiert die Prüfwerkzeuge in eine eigene Python-Umgebung.
# macOS (Apple Silicon/Intel) und Linux. Ziel: ~/suno-check (nicht in iCloud, die Umgebung ist ~2 GB groß).
set -euo pipefail
DEST="${1:-$HOME/suno-check}"
SRC="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$DEST"
cp "$SRC"/*.py "$SRC"/requirements.txt "$SRC"/README.md "$DEST"/
PY="$(command -v python3.12 || command -v python3.11 || command -v python3)"
"$PY" -m venv "$DEST/venv"
"$DEST/venv/bin/pip" install -q --upgrade pip
if [[ "$(uname)" == "Linux" ]]; then
  "$DEST/venv/bin/pip" install -q torch torchaudio --index-url https://download.pytorch.org/whl/cpu
fi
"$DEST/venv/bin/pip" install -q -r "$DEST/requirements.txt"
command -v ffmpeg >/dev/null || echo "Hinweis: ffmpeg fehlt (macOS: brew install ffmpeg). Für WAV-Dateien nicht nötig."
# Modelle einmal vorladen (Demucs htdemucs, Whisper small)
"$DEST/venv/bin/python" -c "from demucs.pretrained import get_model; get_model('htdemucs')"
"$DEST/venv/bin/python" -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8')"
echo "Fertig: $DEST  (Aufruf: $DEST/venv/bin/python $DEST/measure.py song.wav)"
