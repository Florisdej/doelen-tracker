// De doelen die bij de allereerste start in de app worden gezet.
import { randomUUID } from 'node:crypto';

const DOELEN = [
  ['Op tijd komen', 'hoog', 'LO4', 'ik elke dag op tijd ben of vóór de begintijd een bericht stuur, en feedback bevestigt dat het beter is.'],
  ['Zelf om feedback vragen', 'hoog', 'LO4', 'ik elke week minstens twee keer op eigen initiatief om feedback vroeg en noteerde wat ik ermee deed.'],
  ['Bewijs verzamelen terwijl ik werk', 'hoog', 'geen', 'ik elke week een check-in met screenshot heb en vroeg in de challenge een versie 0.1 in Portflow stond met feedback erop.'],
  ['Code begrijpen die ik maak', 'hoog', 'LO2', 'ik van elk onderdeel van mijn eindproduct in eigen woorden kan uitleggen wat het doet.'],
  ['Werk bijhouden in een bord', 'middel', 'LO3', 'mijn bord elke werkdag klopt en ik van elke week een screenshot heb.'],
  ['Ontwerp toetsen buiten mezelf', 'middel', 'LO3', 'ik mijn ontwerp aan minstens één docent en, waar het kan, aan een eindgebruiker heb voorgelegd.'],
  ['Presentatie met duidelijke conclusie', 'middel', 'LO3', 'mijn eindpresentatie een slide heeft met de must-haves naast het eindresultaat.'],
  ['Blijven oriënteren op AI', 'laag', 'LO1', 'ik per nieuw model een korte notitie heb en weet wat het AI-profiel in semester 3 inhoudt.'],
];

export function startdoelen(datum) {
  return DOELEN.map(([titel, belang, leeruitkomst, gehaaldAls]) => ({
    id: 'd_' + randomUUID().slice(0, 8),
    titel,
    omschrijving: '',
    gehaaldAls,
    belang,
    leeruitkomst,
    status: 'actief',
    aangemaakt: datum,
    checkins: [],
  }));
}
