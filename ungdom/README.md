# For ungdom

Selvhjelpsmoduler på [abstinensa.no/ungdom/](https://abstinensa.no/ungdom/).
Statisk HTML, CSS og JavaScript. Ingen byggesteg. Ingenting sendes til en server.

Åpne lokalt fra rotmappa i repoet:

```bash
python3 -m http.server 8765
```

Deretter `http://localhost:8765/ungdom/`.

## Legge til en modul

Spilleren, oversikten og lagringen leser bare registeret. En ny modul er én fil, pluss én linje i registeret. En valgfri introfilm ligger i `ungdom/videos/` og pekes til med `video.src`.

1. Lag `ungdom/modules/mitt-tema.js` med `export default { ... }`.
2. Importer filen i `ungdom/js/registry.js` og legg objektet inn i `raw`.

Eksempel:

```js
export default {
  id: "soevn",
  title: "Søvn",
  kicker: "Når natten blir lang",
  blurb: "Kort tekst på kortet.",
  minutes: 6,
  accent: "#3a5278",
  accentDark: "#b7c7e6",
  icon: "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><!-- ... --></svg>",
  video: {
    src: "./videos/soevn.mp4",
    title: "Kort introfilm om søvn",
    duration: "1 min"
  },
  steps: [
    {
      id: "intro",
      type: "text",
      title: "Overskrift",
      paragraphs: ["Kort avsnitt.", "Ett til, hvis du trenger det."],
      note: "En rolig sidebemerkning. Valgfritt."
    },
    {
      id: "ferdig",
      type: "done",
      title: "Du kom gjennom.",
      paragraphs: ["Kort oppsummering."],
      actionTitle: "Ett lite steg i dag",
      action: "Den konkrete tingen.",
      keep: ["Noe å huske."]
    }
  ]
};
```

`id` skal være unikt, små bokstaver, tall og bindestrek. Hvert steg trenger egen `id` og `title`. Ugyldige moduler blir hoppet over, så siden ikke knekker.

`video` er valgfritt. `src` må være en relativ sti som `./videos/angst.mp4`. Filmen vises øverst på første steg. `title` er navnet for skjermleser, og `duration` vises i teksten «Se kort introfilm (1 min)». Bytt steg eller modul, så pauses filmen.

## Stegtyper

Spilleren støtter disse. Nye moduler kan mikse dem fritt.

| type | Hva den viser |
| --- | --- |
| `text` | Avsnitt (`paragraphs`), punktliste (`points`), bånd (`bands`) og en merknad (`note`). |
| `checkin` | Flervalg med `options: [{ id, label, feedback }]`. Tilbakemeldingen vises for det som er valgt. |
| `exercise` | En av øvelsene under. Tekst i `paragraphs` vises over. |
| `reflect` | Valgfritt notat. `prompt`, `placeholder`, `hint`. |
| `done` | Avslutning med `action` («Ett lite steg i dag»), `keep`, og valgfritt `echo` som viser svaret fra et tidligere steg. |

`echo` er `id`-en til steget. `echoPrefix` er ledeteksten.

## Øvelser

Sett `exercise` til ett av navnene, og legg innstillinger i `config`.

- `breathe` — pustetimer. `inhale`, `hold`, `exhale`, `cycles`. Standard er 4–4–6 i tre runder.
- `ground` — 5-4-3-2-1. `senses: [{ n, title, hint }]`.
- `flip` — snu-kort. `cards: [{ front, back }]`.
- `battery` — skyveknapp 0–100. `bands: [{ max, title, text }]`.
- `pause` — nedtelling. `seconds`, `phases: [{ at, label }]`.
- `pick` — ett valg. `choices: [{ id, label, feedback }]`.

En helt ny øvelsestype krever en funksjon i `ungdom/js/exercises.js`. Moduler som bruker typene over, gjør ikke det.

## Lagring

Nøkkelen er `abstinensa-ungdom-v1` i `localStorage`. Den samme strengen står i et lite script i `index.html`, så valgt lys/mørk modus kan settes før siden males. Endrer du nøkkelen, endre begge steder.

Ikke send notater, valg eller fremdrift noe sted. Ikke legg inn analyseverktøy.

## Tone og trygghet

- Bokmål, kort, varmt, hverdagslig. Ikke klinisk, ikke nedlatende.
- Ikke be om detaljer fra vonde hendelser. Notatfelt skal peke på nåtida.
- Ikke steng «Neste». Øvelser er tilbud, særlig i tunge temaer.
- Si tydelig at siden er selvhjelp, ikke behandling.
- Hjelpenummerne ligger i `index.html` (knappen «Trenger du noen å snakke med?») og i `noscript`. De skal bli med.
