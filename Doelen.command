#!/bin/bash
# Dubbelklik op dit bestand om de Doelen-tracker te starten.
# Er opent een Terminal-venster (dat is de app) en daarna je browser.
# Sluit het Terminal-venster om de app te stoppen.

cd "$(dirname "$0")" || exit 1
POORT=4848
ADRES="http://localhost:$POORT"

# Zorg dat Node.js gevonden wordt (Homebrew, installer of nvm)
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1 && [ -s "$HOME/.nvm/nvm.sh" ]; then
  . "$HOME/.nvm/nvm.sh"
fi
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is niet gevonden. Installeer het via https://nodejs.org en probeer opnieuw."
  read -r -p "Druk op Enter om dit venster te sluiten."
  exit 1
fi

# Draait de app al? Open dan alleen de browser.
if curl -s "$ADRES/api/status" 2>/dev/null | grep -q doelen-tracker; then
  echo "De app draait al. De browser wordt geopend."
  open "$ADRES"
  exit 0
fi

# Eerste keer: benodigde pakketten installeren
if [ ! -d node_modules ]; then
  echo "Eerste start: benodigde onderdelen installeren..."
  npm install || { read -r -p "Installeren mislukt. Druk op Enter om te sluiten."; exit 1; }
fi

# Browser openen zodra de app klaar is
(
  for _ in $(seq 1 30); do
    if curl -s "$ADRES/api/status" >/dev/null 2>&1; then open "$ADRES"; exit 0; fi
    sleep 0.5
  done
) &

PORT=$POORT node server.js
echo
read -r -p "De app is gestopt. Druk op Enter om dit venster te sluiten."
