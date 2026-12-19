/** Modul: Utbrenthet. Feltforklaring i ../README.md */

const icon = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect x="6" y="10" width="16.5" height="12" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M22.5 14h1.8a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-1.8" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M9.2 16h5.2" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`;

export default {
  id: "utbrenthet",
  title: "Utbrenthet",
  kicker: "Tomt batteri",
  blurb: "Når skole, jobb og press har tømt deg, og søvn ikke rekker.",
  minutes: 7,
  accent: "#9a5732",
  accentDark: "#f0b48a",
  icon,
  video: {
    src: "./videos/utbrenthet.mp4",
    title: "Kort introfilm om et tomt batteri",
    duration: "1 min",
  },
  steps: [
    {
      id: "tomt",
      type: "text",
      title: "Når batteriet er helt tomt",
      paragraphs: [
        "Skole, jobb, trening, familie, venner, og en telefon som aldri er ferdig med deg. Noen perioder gir du mer enn du får tilbake, til det ikke er mer igjen.",
        "Da hjelper det lite å høre at du må skjerpe deg, sove mer og drikke vann, som om du ikke har tenkt på det. Du trenger færre krav, ikke flere tips som føles som lekser.",
      ],
      note: "Dette er ikke en diagnose. Det er et ord for når presset har vært større enn pausene, lenge nok til at vanlig hvile ikke rekker.",
    },
    {
      id: "forskjell",
      type: "text",
      title: "Sliten er ikke det samme som utbrent",
      paragraphs: [
        "Sliten: en rolig kveld, en søvn, og du kjenner deg mer som deg selv igjen.",
        "Tom: søvnen hjelper ikke helt, ting du likte kjennes flate, og selv en liten oppgave ser ut som en vegg. Du kan være kort i tonen, nær tårer, eller kjenne deg ingenting.",
      ],
      points: [
        "Sliten reagerer på hvile.",
        "Et tomt batteri trenger hvile og færre krav.",
        "Hvis du hviler, men alt presset står der i morgen, fylles det ikke av seg selv.",
      ],
    },
    {
      id: "kjenner",
      type: "checkin",
      title: "Kjenner du deg igjen?",
      prompt: "Trykk på det som stemmer denne uka. Du kan velge flere.",
      options: [
        {
          id: "trett",
          label: "Jeg er trett selv etter søvn",
          feedback: "Da er det mer enn en sen kveld. Kroppen har ikke fått hente seg inn. Ett krav mindre i dag er behandling av batteriet, ikke latskap.",
        },
        {
          id: "gruer",
          label: "Jeg gruer meg til ting jeg før likte",
          feedback: "Når gleden blir borte fra ting du pleide å ønske deg, er batteriet lavt. Det er et signal, ikke en dom over hobbyen eller vennene.",
        },
        {
          id: "ja",
          label: "Jeg sier ja selv når jeg er tom",
          feedback: "Ja kan være vane, skyldfølelse eller redsel for å skuffe. En kort nei-setning kommer snart. Du skylder ingen en lang forklaring.",
        },
        {
          id: "irritabel",
          label: "Jeg er irritabel eller nær tårer",
          feedback: "Et tomt batteri lekker. Irritasjon og tårer kan være overløp, ikke dårlig personlighet.",
        },
        {
          id: "telefon",
          label: "Kravene og telefonen stopper aldri",
          feedback: "Å være tilgjengelig hele tiden er også et krav. En time med skjermen ned er et reelt kutt, ikke et påfunn.",
        },
      ],
      note: "Har det vært sånn i ukevis, og hverdagen rakner, si ifra til helsesykepleier eller fastlege. Du trenger ikke vente til du er helt tom.",
    },
    {
      id: "batteri",
      type: "exercise",
      exercise: "battery",
      title: "Hvor fullt er batteriet?",
      paragraphs: [
        "Dra til der du er i dag. Ikke der du synes du burde være. Det finnes ikke et riktig tall.",
      ],
      config: {
        label: "Batterinivå i dag",
        bands: [
          {
            max: 15,
            title: "Nesten tomt",
            text: "I dag er hvile en oppgave, ikke en belønning du må gjøre deg fortjent til. Ett nødvendig gjøremål. Resten kan vente. Har det vært sånn lenge, si ifra til noen.",
          },
          {
            max: 40,
            title: "Lavt, men ikke null",
            text: "Velg én ting som må skje, og én ting som gir en dråpe tilbake. Du trenger ikke ta igjen alt du ligger etter med.",
          },
          {
            max: 70,
            title: "Noe å gå på",
            text: "Bruk det med vilje, og legg inn en pause før du treffer veggen. Å stoppe mens du fortsatt har litt igjen, er å passe på deg.",
          },
          {
            max: 100,
            title: "Du har kapasitet",
            text: "Det er godt. Legg merke til hva som har fylt deg, så du kan gjøre mer av det når det blir trangt igjen.",
          },
        ],
      },
    },
    {
      id: "grense",
      type: "exercise",
      exercise: "pick",
      title: "En setning som holder grensen",
      paragraphs: [
        "Å si nei er vedlikehold når batteriet er lavt. Du skylder ingen en lang forklaring. Velg en setning du faktisk kunne sendt eller sagt.",
      ],
      config: {
        choices: [
          {
            id: "i-morgen",
            label: "«Jeg svarer i morgen. I kveld har jeg ikke mer å gi.»",
            feedback: "Kort og tydelig. Du utsetter kontakten. Du forsvinner ikke.",
          },
          {
            id: "en-ting",
            label: "«Jeg kan gjøre én av de tingene, ikke begge.»",
            feedback: "Du samarbeider, og du kutter mengden. Det er en stødig setning, også når du er ung.",
          },
          {
            id: "passer-ikke",
            label: "«Nei, det passer ikke for meg.»",
            feedback: "Punktum er lov. Du trenger ikke fylle stillheten med unnskyldninger.",
          },
          {
            id: "pause",
            label: "«Jeg tar en pause fra telefonen en time. Det er ikke noe galt.»",
            feedback: "Du sier ifra, så ikke stillheten blir en ny bekymring for andre.",
          },
          {
            id: "hjelp",
            label: "«Jeg er tom om dagen og trenger at noe blir tatt av listen min.»",
            feedback: "Dette er å be om hjelp uten å kalle det en krise. En lærer, en forelder eller en sjef kan tåle den setningen.",
          },
        ],
      },
    },
    {
      id: "pause",
      type: "exercise",
      exercise: "pause",
      title: "En mikro-pause",
      paragraphs: [
        "Nitti sekunder. Ikke en ny prestasjon. Du kan avslutte før tiden. Det teller likevel.",
      ],
      config: {
        seconds: 90,
        phases: [
          { at: 0, label: "Slipp skuldrene ned, hvis du kan. Du trenger ikke klare det helt." },
          { at: 20, label: "Løsne kjeven. La tungen hvile i munnen." },
          { at: 45, label: "Se på noe som ikke er en skjerm. Et vindu, en vegg, hendene dine." },
          { at: 70, label: "Kjenn at du sitter eller står. Du har stoppet et øyeblikk. Det er pausen." },
        ],
      },
    },
    {
      id: "notat",
      type: "reflect",
      title: "Et notat bare til deg",
      prompt: "Hva tapper deg mest denne uka, og hva gir deg én dråpe tilbake?",
      placeholder: "For eksempel: gruppearbeid tapper. Musikk uten å gjøre noe annet gir en dråpe.",
      hint: "Valgfritt. Lagres bare i nettleseren på denne enheten.",
    },
    {
      id: "ferdig",
      type: "done",
      title: "Du kom gjennom.",
      paragraphs: [
        "Et tomt batteri fylles ikke av at du blir flinkere til å holde ut. Det fylles av hvile, av ett nei, og av krav som faktisk blir færre.",
      ],
      actionTitle: "Ett lite steg i dag",
      action: "Si eller send grense-setningen du valgte. Eller ta nitti sekunder pause før du sier ja til noe mer.",
      keep: [
        "Sliten blir bedre av hvile. Tom krever også færre krav.",
        "Nei uten en lang forklaring er lov.",
        "En mikro-pause teller selv om den er kort.",
      ],
      echo: "grense",
      echoPrefix: "Setningen du valgte",
    },
  ],
};
