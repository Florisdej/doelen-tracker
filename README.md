# Doelen-tracker

Persoonlijke app om mijn doelen voor een schoolchallenge bij te houden en tegelijk bewijs voor mijn portfolio te verzamelen, per leeruitkomst (LO1 t/m LO4).

- **Overzicht**: je actieve doelen als kaarten, belangrijkste eerst. Een oranje rand betekent: deze week nog geen check-in.
- **Doelpagina**: het doel, een grafiek van je cijfers, een nieuwe check-in maken (met screenshots) en een tijdlijn van al je check-ins.
- **Weekoverzicht**: per week (maandag t/m zondag) al je check-ins, en welke actieve doelen geen check-in hadden.
- **Export**: een Word-bestand (.docx) per doel of per leeruitkomst, met alle check-ins en screenshots erin. Basis voor een bewijsstuk.

De app draait alleen op je eigen Mac. Geen login, geen cloud, geen meldingen.

---

## 1. De app op je Mac krijgen (eenmalig)

De app is in de cloud gebouwd en staat op GitHub. Zo haal je hem naar je Mac.

### a. Controleer of Node.js er is
Open **Terminal** (Cmd+Spatie, typ "Terminal") en typ:

```bash
node -v
```

Zie je iets als `v22.…`, dan is het goed (versie 18 of hoger). Zie je "command not found", installeer dan de LTS-versie van [nodejs.org](https://nodejs.org). Waarschijnlijk heb je het al, want de abonnementen-app gebruikt het ook.

### b. Haal de code op van GitHub
De repository is privé, dus je moet ingelogd zijn op GitHub. Kies één manier:

**Manier 1: GitHub Desktop (makkelijkst)**
1. Open GitHub Desktop → *File* → *Clone Repository…*
2. Kies `Florisdej/doelen-tracker` en kies als map bijvoorbeeld dezelfde map als je abonnementen-app.
3. Klik *Clone*.

**Manier 2: Terminal**
Ga naar de map waar de app moet komen (bijvoorbeeld je thuismap) en clone hem:

```bash
cd ~
```

```bash
git clone https://github.com/Florisdej/doelen-tracker.git
```

> Download liever **niet** de ZIP via de website. macOS blokkeert dan het startbestand ("afkomstig van een onbekende ontwikkelaar"). Gebeurt dat toch: klik met de rechtermuisknop op `Doelen.command` → *Open* → *Open*.

### c. Installeer de onderdelen en maak het startbestand klikbaar
In Terminal, in de map van de app:

```bash
cd ~/doelen-tracker
```

```bash
npm install
```

```bash
chmod +x Doelen.command
```

(`npm install` haalt het ene hulppakket op dat de app nodig heeft, voor de Word-export. `chmod +x` zorgt dat je `Doelen.command` mag dubbelklikken.)

---

## 2. De app starten

**Dubbelklik op `Doelen.command`** in Finder.
Er opent een Terminal-venster (dat ís de app) en daarna je browser op **http://localhost:4848**.

- **Stoppen**: sluit het Terminal-venster (of druk Ctrl+C erin).
- Draait de app al en dubbelklik je nog eens? Dan opent alleen de browser.
- Tip: sleep `Doelen.command` naar je Dock (rechts van de streep) om hem snel te kunnen starten.

Of in Terminal, in de map van de app:

```bash
npm start
```

De app gebruikt poort **4848** (de abonnementen-app zit op 4747, ze kunnen tegelijk draaien).

---

## 3. Waar staat mijn data?

Alles staat in de map **`data/`** in de map van de app:

| Wat | Waar |
|---|---|
| Je doelen en check-ins | `data/doelen.json` |
| Je screenshots (gewone plaatjes) | `data/screenshots/` |
| Automatische reservekopieën | `data/backups/` |

- De map `data/` gaat **nooit** naar GitHub (hij staat in `.gitignore`). Je data blijft alleen op je Mac.
- Bij de allereerste start zet de app de 8 startdoelen klaar.
- **Automatische kopieën**: vóór elke opslag zet de app een kopie van het vorige `doelen.json` in `data/backups/`. De laatste 10 blijven bewaard.
- Verwijder je een check-in, dan blijven de screenshot-bestanden staan in `data/screenshots/`. Zo kun je een oude kopie altijd compleet terugzetten.

---

## 4. Een back-up maken

De automatische kopieën staan op dezelfde Mac. Maak daarom zelf af en toe een echte back-up:

1. Stop de app (sluit het Terminal-venster).
2. Kopieer de **hele map `data/`** naar een veilige plek: iCloud Drive, een USB-stick of OneDrive. Geef de kopie een datum in de naam, bijvoorbeeld `doelen-data-2026-12-12`.

Gebruik je Time Machine, dan zit de map daar ook automatisch in.

### Een back-up terugzetten
1. Stop de app.
2. **Hele back-up**: vervang de map `data/` door je gekopieerde map.
   **Alleen een automatische kopie**: kopieer een bestand uit `data/backups/` (de naam bevat datum en tijd) naar `data/` en hernoem het naar `doelen.json`.
3. Start de app weer.

---

## 5. Nieuwe versie ophalen

Als er later iets aan de app verandert:

- **GitHub Desktop**: klik *Fetch origin* en daarna *Pull origin*.
- **Terminal**: in de map van de app:

```bash
git pull
```

```bash
npm install
```

Je data blijft gewoon staan. Verandert de opbouw van het databestand, dan zet de app je oude data automatisch om (en maakt eerst een kopie). Er wordt nooit iets gewist.

---

## 6. Als er iets misgaat

| Melding | Wat te doen |
|---|---|
| "Node.js is niet gevonden" | Installeer Node.js via [nodejs.org](https://nodejs.org) (LTS). |
| "Poort 4848 is al in gebruik" | De app draait waarschijnlijk al in een ander Terminal-venster. Ga naar http://localhost:4848. |
| "Het databestand … is beschadigd" | De app heeft niets overschreven. Zet een kopie terug uit `data/backups/` (zie hierboven). |
| Dubbelklikken doet niets / "geen toestemming" | Voer `chmod +x Doelen.command` uit in de map van de app. |
| Screenshot wordt geweigerd | Alleen PNG, JPG en GIF kunnen. Mac-screenshots (Cmd+Shift+4) zijn PNG en werken altijd. |

**Screenshots toevoegen bij een check-in**: maak een screenshot naar het klembord met **Cmd+Ctrl+Shift+4**, en plak met **Cmd+V** op de doelpagina. Slepen of "kies bestanden" kan ook.

---

## Voor de nieuwsgierigen: wat doet welk bestand?

```
doelen-tracker/
├─ Doelen.command        start de app en opent de browser (dubbelklikken)
├─ server.js             de kleine webserver: pagina's, opslaan, export
├─ lib/
│  ├─ opslag.js          lezen/schrijven van data/doelen.json + automatische kopieën
│  ├─ migratie.js        oude databestanden omzetten naar de nieuwe opbouw
│  ├─ startdoelen.js     de 8 doelen voor de eerste start
│  ├─ doelen.js          regels: wat mag er in een doel of check-in
│  ├─ export.js          het Word-bestand maken
│  └─ afbeelding.js      soort en grootte van een screenshot herkennen
├─ public/               wat je in de browser ziet
│  ├─ index.html, style.css
│  └─ js/                de schermen, de grafiek, het screenshot-vak, datums
├─ test/                 automatische controles
└─ data/                 JOUW gegevens (niet op GitHub)
```

### Tests
De tests controleren onder andere opslaan, laden, de automatische kopieën, de migratie en de Word-export:

```bash
npm test
```

### Opbouw van `data/doelen.json`
```json
{
  "versie": 1,
  "doelen": [
    {
      "id": "d_1a2b3c4d",
      "titel": "Op tijd komen",
      "omschrijving": "",
      "gehaaldAls": "ik elke dag op tijd ben of …",
      "belang": "hoog",
      "leeruitkomst": "LO4",
      "status": "actief",
      "aangemaakt": "2026-12-12",
      "checkins": [
        {
          "id": "c_9f8e7d6c",
          "datum": "2026-12-12",
          "watDeedIk": "…",
          "watLeerdeIk": "…",
          "cijfer": 4,
          "screenshots": ["20261212-091500-ab12cd34.png"]
        }
      ]
    }
  ]
}
```
`belang` is hoog/middel/laag, `leeruitkomst` is LO1/LO2/LO3/LO4/geen, `status` is actief/gehaald/gepauzeerd. Screenshots staan als bestandsnaam in de JSON; het plaatje zelf staat in `data/screenshots/`.
