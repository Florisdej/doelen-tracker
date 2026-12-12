// Migratie: als de opbouw van het databestand verandert, zet deze code
// oude bestanden om naar de nieuwe opbouw. Er wordt nooit iets gewist.
//
// Hoe voeg je later een nieuwe versie toe?
//   1. Verhoog HUIDIGE_VERSIE.
//   2. Voeg in STAPPEN een functie toe die versie (n) omzet naar (n + 1).

export const HUIDIGE_VERSIE = 1;

function tekst(waarde) {
  return typeof waarde === 'string' ? waarde : '';
}

const STAPPEN = {
  // Versie 0 = een bestand zonder versienummer (bijvoorbeeld met de hand
  // gemaakt, of uit een vroege proefversie). Vul ontbrekende velden aan en
  // zet een losse "notitie" om naar "watDeedIk".
  0(data) {
    data.doelen = data.doelen.map((doel) => {
      const checkins = Array.isArray(doel.checkins) ? doel.checkins : [];
      return {
        ...doel,
        titel: tekst(doel.titel) || '(zonder titel)',
        omschrijving: tekst(doel.omschrijving),
        gehaaldAls: tekst(doel.gehaaldAls),
        belang: ['hoog', 'middel', 'laag'].includes(doel.belang) ? doel.belang : 'middel',
        leeruitkomst: ['LO1', 'LO2', 'LO3', 'LO4', 'geen'].includes(doel.leeruitkomst) ? doel.leeruitkomst : 'geen',
        status: ['actief', 'gehaald', 'gepauzeerd'].includes(doel.status) ? doel.status : 'actief',
        checkins: checkins.map((c) => {
          const nieuw = { ...c };
          if (nieuw.watDeedIk === undefined && typeof nieuw.notitie === 'string') {
            nieuw.watDeedIk = nieuw.notitie;
            delete nieuw.notitie;
          }
          nieuw.watDeedIk = tekst(nieuw.watDeedIk);
          nieuw.watLeerdeIk = tekst(nieuw.watLeerdeIk);
          nieuw.screenshots = Array.isArray(nieuw.screenshots) ? nieuw.screenshots : [];
          return nieuw;
        }),
      };
    });
    return data;
  },
};

export function migreer(ruw) {
  if (!ruw || typeof ruw !== 'object' || !Array.isArray(ruw.doelen)) {
    throw new Error('Het databestand heeft een onbekende opbouw (geen lijst "doelen").');
  }
  let versie = Number.isInteger(ruw.versie) ? ruw.versie : 0;
  if (versie > HUIDIGE_VERSIE) {
    throw new Error(`Het databestand is van een nieuwere versie (${versie}) dan deze app (${HUIDIGE_VERSIE}). Haal eerst de nieuwste app op.`);
  }
  let data = structuredClone(ruw);
  const gewijzigd = versie !== HUIDIGE_VERSIE;
  while (versie < HUIDIGE_VERSIE) {
    data = STAPPEN[versie](data);
    versie += 1;
    data.versie = versie;
  }
  return { data, gewijzigd };
}
