/** Modul: Depresjon. Feltforklaring i ../README.md */

const icon = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M6 22h20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M10 22a6 6 0 0 1 12 0" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M16 8v3.2M9.2 12.2l2.1 2.1M22.8 12.2l-2.1 2.1" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`;

export default {
  id: "depresjon",
  title: "Depresjon",
  kicker: "Tunge dager",
  blurb: "Når alt er tungt eller flatt, og «skjerp deg» bare gjør batteriet mindre.",
  minutes: 7,
  accent: "#3a5278",
  accentDark: "#b7c7e6",
  icon,
  video: {
    src: "./videos/depresjon.mp4",
    title: "Kort introfilm om tunge dager",
    duration: "1 min",
  },
  steps: [
    {
      id: "tungt",
      type: "text",
      title: "Når alt kjennes tungt eller flatt",
      paragraphs: [
        "Noen dager er ikke triste på en tydelig måte. De er bare tunge. Senga vinner. Dusjen kjennes langt unna. Ting du pleide å like smaker mindre.",
        "Det er ikke latskap. Latskap er når du har energi og velger sofaen. Dette er når energien ikke er der, og hodet samtidig sier at du burde skjerpe deg. Den kombinasjonen er utmattende.",
      ],
      note: "Dette er ikke en test på om du har en depresjon. Det er et språk for dager der alt koster mer enn det pleier.",
    },
    {
      id: "budsjett",
      type: "text",
      title: "Du har et energibudsjett",
      paragraphs: [
        "Tenk at batteriet lader dårligere om dagen. En melding, en time, en oppvask. Alt koster mer enn det pleier.",
        "Da er det lett å bruke det lille du har på å kjefte på deg selv. Det tapper mer. Her øver vi på ett lite steg, og på tanker som ikke gjør batteriet mindre.",
      ],
    },
    {
      id: "kjenner",
      type: "checkin",
      title: "Kjenner du deg igjen?",
      prompt: "Trykk på det som stemmer. Du kan velge flere. Det er ikke en karakter.",
      options: [
        {
          id: "tungt",
          label: "Selv små ting kjennes tunge",
          feedback: "Da er budsjettet lavt. Vi skal ikke fylle dagen. Vi skal finne ett steg som får plass.",
        },
        {
          id: "flat",
          label: "Jeg kjenner meg mer flat enn trist",
          feedback: "Flathet er vanlig når systemet har gått på sparebluss. Det er ikke noe galt med deg om du ikke gråter, eller ikke kjenner glede.",
        },
        {
          id: "unna",
          label: "Jeg trekker meg unna folk",
          feedback: "Å være alene kan være hvile. Det kan også gjøre dagen enda stillere. Én kort melding kan være nok kontakt.",
        },
        {
          id: "klandrer",
          label: "Jeg klandrer meg selv for å ikke orke",
          feedback: "Selvkjeft er ikke motivasjon. Det er støy, og det tapper det lille du har.",
        },
        {
          id: "sklidd",
          label: "Søvn, mat eller dusj har sklidd ut",
          feedback: "Grunnbehov som sklir ut er et tegn på at det er tungt, ikke et bevis på at du ikke prøver. Ett av dem kan være dagens steg.",
        },
      ],
      note: "Kjenner du deg igjen i mye, er det grunn til å være raus med deg i dag. Ikke grunn til å ta igjen alt du ligger etter med.",
    },
    {
      id: "tanker",
      type: "exercise",
      exercise: "flip",
      title: "Tankefeller, og en snillere setning",
      paragraphs: [
        "Når du er tom, høres de hardeste tankene sanne ut. De er sterke. De er ikke alltid riktige. Snu kortet.",
      ],
      config: {
        cards: [
          {
            front: "Jeg er bare lat.",
            back: "Latskap er når energien er der og du velger den bort. Nå er energien lav. Det er en forskjell, og den teller.",
          },
          {
            front: "Det kommer aldri til å bli bedre.",
            back: "Det føles sånn når du er inni det. En følelse er ekte, men den er ikke en spådom. Du trenger ikke løse livet i dag.",
          },
          {
            front: "Jeg burde klare mer. Alle andre gjør det.",
            back: "Du ser andres utside. Burde gjør batteriet mindre. I dag teller det du orker, ikke det du skulle ønske.",
          },
        ],
      },
    },
    {
      id: "aktivering",
      type: "text",
      title: "Gjør det lille før du føler for det",
      paragraphs: [
        "Motivasjon kommer ofte etter at du har begynt, ikke før. Problemet er at «begynn» må være så lite at det er mulig på en dårlig dag. Ikke «tren». Kanskje «ta på skoene». Kanskje bare «sitt opp».",
        "Et navn på dette er atferdsaktivering. På godt norsk: én handling som er så liten at den ikke krever at du føler deg klar.",
      ],
      note: "Hvis ingenting av dette kjennes mulig, er det viktig informasjon, ikke en fiasko. Da er neste steg et menneske: helsesykepleier, fastlege, eller en av telefonene oppe i hjørnet.",
    },
    {
      id: "mikro",
      type: "exercise",
      exercise: "pick",
      title: "Ett steg som faktisk får plass",
      paragraphs: [
        "Velg den minste tingen du kan se for deg å gjøre i dag. Ikke den mest imponerende. Den mulige.",
      ],
      config: {
        choices: [
          {
            id: "vann",
            label: "Drikke et glass vann",
            feedback: "Det er et ekte steg. Kroppen får noe, og du har gjort en ting med vilje.",
          },
          {
            id: "lys",
            label: "Åpne gardinen, eller skru på en lampe",
            feedback: "Lys er et lite signal om at dagen finnes. Du trenger ikke gå ut.",
          },
          {
            id: "melding",
            label: "Sende én melding: «hei» eller «orker lite i dag»",
            feedback: "Kontakt uten å forklare alt. Den som tåler en kort melding, er en god person å sende den til.",
          },
          {
            id: "dor",
            label: "Gå ut i to minutter, og inn igjen",
            feedback: "To minutter er en hel handling. Du kan sette en timer og slippe å gjøre mer.",
          },
          {
            id: "ansikt",
            label: "Vaske ansiktet. Dusje bare hvis det kjennes mulig",
            feedback: "Velg den minste versjonen. Ansiktet teller.",
          },
          {
            id: "legge",
            label: "Legge meg ned med vilje i ti minutter, uten å scrolle",
            feedback: "Hvile du velger, er annerledes enn å falle ut. Telefonen kan ligge med skjermen ned.",
          },
        ],
      },
    },
    {
      id: "notat",
      type: "reflect",
      title: "Et notat bare til deg",
      prompt: "Hva tapper deg mest om dagen, med én setning? Du kan også skrive hva som pleide å gi deg en dråpe energi.",
      placeholder: "For eksempel: matte, og å late som jeg er fin på snap.",
      hint: "Valgfritt. Lagres bare i nettleseren på denne enheten.",
    },
    {
      id: "ferdig",
      type: "done",
      title: "Du kom gjennom.",
      paragraphs: [
        "Tunge dager blir ikke løst av en større plan. De blir litt mer mulige av ett steg som får plass, og av tanker som ikke sparker deg mens du ligger nede.",
      ],
      actionTitle: "Ett lite steg i dag",
      action: "Gjør det lille steget du valgte. Bare det. Hvis du ikke valgte, drikk et glass vann og la det være dagens innsats.",
      keep: [
        "Flathet og tyngde er ikke latskap.",
        "Selvkjeft tapper. Den motiverer ikke.",
        "Et steg teller selv om det ser lite ut utenfra.",
      ],
      echo: "mikro",
      echoPrefix: "Steget du valgte",
    },
  ],
};
