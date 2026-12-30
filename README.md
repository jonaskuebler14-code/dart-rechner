# Dart-Rechner

Dart-Zähler für 301, 501, 701, Cricket, Rund um die Uhr (1 bis 20, dann Bull oder Eye), Killer, Shanghai und Doppeltraining, mit Spracheingabe und Ansage.

- `index.html` ist die ganze App, `icon.png` das Symbol für den Home-Bildschirm.
- Die Webseite kommt über GitHub Pages aus dem Zweig `main`.
- Bei jeder Änderung muss die Zahl in `<meta name="build" content="...">` steigen (Zeit in Sekunden seit 1970). Daran erkennt die App, dass es eine neue Version gibt.
- Bitte keine echten Namen in die Datei schreiben, sie ist öffentlich.

## Kurzbefehl (iPhone)

`…/dart-rechner/#say=113` trägt den gesprochenen Text ein. Damit kann ein Apple-Kurzbefehl („Text diktieren“ → „URL codieren“ → „URLs öffnen“) Würfe eintragen, ohne das Mikrofon der Webseite zu brauchen.

## Spracheingabe

Läuft mit Vosk direkt auf dem Gerät (`sprache/`), weil Apples Erkennung auf iPhones nach dem ersten Mal stumm bleibt. Erlaubte Wörter stehen in `words()` in `index.html`.
