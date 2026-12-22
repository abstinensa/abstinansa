/** Modul: Traume. Stabiliserende. Ber aldri om hendelsen. Felt i ../README.md */

const icon = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="11" r="3.25" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M8.5 25.5c1.7-4 4.2-6 7.5-6s5.8 2 7.5 6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M6 25.5h20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>`;

export default {
  id: "traume",
  title: "Traume",
  kicker: "Her og nå",
  blurb: "Når vonde opplevelser fortsatt sitter i kroppen. Rolig, uten å grave.",
  minutes: 7,
  accent: "#6b5346",
  accentDark: "#e0c7b4",
  icon,
  video: {
    src: "./videos/traume.mp4",
    title: "Kort introfilm om vonde opplevelser",
    duration: "1 min",
  },
  steps: [
    {
      id: "hjerne",
      type: "text",
      title: "Hjernen prøver å beskytte deg",
      paragraphs: [
        "Etter noe vondt kan kroppen reagere som om faren fortsatt er her. Et smell, en lukt, en setning, en dato. Du får hjertebank, blir fjern, sint, nummen eller veldig på vakt. Det er ikke dramatikk. Det er hukommelse som sitter i nervesystemet, ikke bare i historien.",
        "Du skal ikke fortelle hva som skjedde for å gå videre her. Ikke i notatet heller. Denne modulen handler om å kjenne deg litt mer i nåtida, og om å vite hvem du kan snakke med hvis du vil.",
      ],
      note: "Hvis noen gjør deg vondt nå, eller du er redd der du bor: ring 116 111 når som helst. Du trenger ikke de rette ordene. Ved akutt fare, ring 113.",
    },
    {
      id: "vindu",
      type: "text",
      title: "Triggere og vinduet du tåler",
      paragraphs: [
        "En trigger er noe som vekker reaksjonen, selv om du er trygg akkurat nå. En lyd, et sted, et tonefall, en melding. Kroppen kjenner igjen noe før hodet har forklart det.",
        "Tenk deg et vindu. Inne i vinduet klarer du å kjenne følelser og fortsatt være her. Over vinduet blir det for mye. Under vinduet blir du fjern eller nummen. Begge deler er beskyttelse. Noen kaller det toleransevinduet, eller et vindu av toleranse. Målet i dag er ikke å presse deg opp i det vonde. Målet er å finne veien tilbake hit.",
      ],
      bands: [
        { label: "Over vinduet", text: "For mye. Uro, alarm, vanskelig å tenke, lyst til å stikke." },
        { label: "Inne i vinduet", text: "Du kjenner noe, og du er fortsatt her.", here: true },
        { label: "Under vinduet", text: "Nummen, fjern, trøtt i hodet, lite kontakt med rommet." },
      ],
      note: "Merker du at du er langt over eller under: stopp. Kjenn føttene mot gulvet, se deg rundt, eller åpne «Trenger du noen å snakke med?». Å stoppe er å bruke verktøyet riktig.",
    },
    {
      id: "kjenner",
      type: "checkin",
      title: "Hva skjer i deg om dagen?",
      prompt: "Dette handler om reaksjoner, ikke om hva som har skjedd. Velg det som stemmer. Hopp over hvis det blir for mye.",
      options: [
        {
          id: "vakt",
          label: "Jeg blir veldig på vakt, og hopper til av lyder",
          feedback: "Kroppen holder vakt. Den vet ikke alltid at vakten kan gå av. Å se deg rundt i rommet du er i, kan hjelpe den å merke at nå er annerledes.",
        },
        {
          id: "fjern",
          label: "Jeg blir fjern, nummen eller borte",
          feedback: "Å koble av er en gammel måte å tåle for mye på. Du kan komme tilbake sakte, ett sansesinn om gangen, uten å dykke ned i noe.",
        },
        {
          id: "sovn",
          label: "Søvnen er urolig",
          feedback: "Natten er et vanlig sted å merke det. Du trenger ikke tolke drømmer her. Like, rolige rutiner før sengetid kan gjøre natten litt mindre bratt.",
        },
        {
          id: "unnga",
          label: "Jeg unngår steder, folk eller tanker",
          feedback: "Unngåelse kan være nødvendig beskyttelse. Du bestemmer tempo. Ingen her skal be deg oppsøke det som gjorde vondt.",
        },
        {
          id: "kropp",
          label: "Kroppen reagerer før hodet rekker å forstå",
          feedback: "Slik kjennes triggere ofte. Du er ikke ute av kontroll som person. Nervesystemet er raskere enn forklaringen.",
        },
      ],
      note: "Dette er vanlige reaksjoner etter vonde opplevelser. De betyr ikke at det er noe galt med deg. Blir det for mye, kan du gå ut. Knappen for å snakke med noen er oppe.",
    },
    {
      id: "grunn",
      type: "exercise",
      exercise: "ground",
      title: "Forankring i her og nå",
      paragraphs: [
        "Dette trekker oppmerksomheten til rommet du er i. Du skal ikke lukke øynene og gå tilbake til noe. Trykk på en prikk for hver ting du legger merke til, her.",
      ],
      note: "Hvis rommet ikke kjennes trygt, hopp over øvelsen. Da er neste steg et menneske, ikke en teknikk.",
      config: {
        senses: [
          { n: 5, title: "Se", hint: "Fem ting du kan se. En farge, en form, noe som står stille." },
          { n: 4, title: "Kjenne", hint: "Fire ting mot huden. Klær, stolen, føttene i gulvet, luften." },
          { n: 3, title: "Høre", hint: "Tre lyder. Nært eller langt unna. Stillhet teller også som en lyd." },
          { n: 2, title: "Lukte", hint: "To lukter. Kjenner du ingen, tenk på to lukter du liker." },
          { n: 1, title: "Smake", hint: "Én smak. En slurk vann teller, hvis du har det." },
        ],
      },
    },
    {
      id: "snakke",
      type: "text",
      title: "Å snakke med noen trygge",
      paragraphs: [
        "Du skylder ingen detaljene. Du kan si: «Noe vanskelig har skjedd. Jeg orker ikke fortelle alt, men jeg trenger at noen vet at jeg har det vondt.» Det er en hel setning. Den er nok.",
        "En trygg person presser deg ikke, sprer det ikke videre, og tåler å høre at du har det vondt. Det kan være en venn, et søsken, en forelder, helsesykepleier, eller en telefon der den voksne er der for å lytte.",
      ],
      points: [
        "«Kan jeg si noe uten at du spør ut alt?»",
        "«Jeg trenger at du blir, ikke at du fikser.»",
        "«Jeg vil ikke fortelle detaljer. Jeg vil ikke være alene med det.»",
      ],
      note: "Hvis ingen rundt deg kjennes trygg, er det ikke din feil. Kors på halsen er for deg under 18. 116 111 er der hele døgnet.",
    },
    {
      id: "notat",
      type: "reflect",
      title: "Noe som holder deg her",
      prompt: "Hva hjelper kroppen din å merke at du er her, nå? En lyd, et sted, en gjenstand, en person. Ikke skriv om det som skjedde.",
      placeholder: "For eksempel: hettegenseren, og musikk uten tekst.",
      hint: "Valgfritt, og bare på denne enheten. La feltet stå tomt hvis du ikke vil skrive.",
    },
    {
      id: "ferdig",
      type: "done",
      title: "Du bestemte tempoet.",
      paragraphs: [
        "Du har ikke gravd. Du har sett på hvordan kroppen beskytter deg, og på én måte å komme tilbake til nåtida. Det er nok for i dag.",
      ],
      actionTitle: "Ett lite steg i dag",
      action: "Hvis du blir fjern eller veldig på vakt: sett føttene i gulvet og navngi fem ting du ser. Trenger du et menneske heller, send én setning til noen trygg, eller ring.",
      keep: [
        "Du må ikke fortelle historien for å fortjene hjelp.",
        "Over og under vinduet er beskyttelse, ikke et nederlag.",
        "Å stoppe når det blir for mye, er en del av øvelsen.",
      ],
      echo: "notat",
      echoPrefix: "Det som holder deg her",
    },
  ],
};
