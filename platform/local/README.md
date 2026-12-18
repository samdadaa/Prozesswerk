# Lokale Nutzung

Ziel: vollständig offline nutzbare Webanwendung.

- Artefakt: `dist/offline/prozesswerk.html` – **eine** selbstständige Datei (JS, CSS und Prozessdaten eingebettet), per Doppelklick (`file://`) startbar. Kein Server, kein Netzwerk, keine Installation.
- Bauen: `npm run build:offline` bzw. `npm run build`.
- Geprüft durch `npm run verify:dist`: keine externen URLs, keine Referenzen auf Nachbardateien, Start im Headless-Browser über `file://`.
- Strikte CSP (Inline-Skript nur per Hash). Die Datei kann beliebig kopiert/umbenannt werden.
- Hinweis: Neue Prozessdaten erfordern einen Neubau (Daten sind zur Buildzeit eingebettet).
