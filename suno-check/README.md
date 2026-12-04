# suno-check

Prüfwerkzeuge für Suno-Takes, Teil des Songwriter-Skills (Bausteine 3 und 6).
Konzept: Claude Doc „Songwriter-Skill: Bausteine und Bewertung“.

| Skript | Zweck | Dauer (4 CPU) |
|---|---|---|
| `lint.py payload.json` | Regel-Check des audio-create-Payloads gegen die Projektanweisung, vor dem Generieren | < 1 s |
| `measure.py song.wav` | LUFS, True Peak, Clipping, Dynamik, Stereo-Breite, harter Schluss | ca. 5 s |
| `transcribe.py song.wav --lyrics text.txt --lang de` | Demucs trennt den Gesang, faster-whisper transkribiert, Abgleich je Soll-Zeile | ca. 1,5 min |

Installation: `./setup.sh` (Standardziel `~/suno-check`, außerhalb von iCloud).

## Deutung

- `flags` in measure.py: `clipping`, `harter_schluss` (Pegel kurz vor Schluss fast so laut wie der Song; bei gewolltem Sudden-Stop-Ende in Ordnung, sonst Abbruch), `ueberkomprimiert` (> −8 LUFS), `sehr_leise` (< −20 LUFS).
- Suno-Master lagen im Test bei −14 bis −16,5 LUFS und ca. −3,4 dBTP ohne Clipping; Ausreißer sind also auffällig.
- transcribe.py: Whisper verhört sich bei Gesang oft (30–50 % Wortfehler laut Studien). `unklar` heißt „Zeile fehlt oder ist schwer verständlich“, kein sicherer Textfehler. Für Konnektor-Takes zuerst `audio-lyrics-alignment` nutzen.
- Audio der Konnektor-Takes gibt es nur per `audio-download` (Download-Credit). Regel: pro Song vorher fragen; Songs im SUNO-Ordner ohne Nachfrage.
