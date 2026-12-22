/** Modul: Angst. Feltforklaring i ../README.md */

const icon = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="4" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="currentColor" stroke-width="1.75" opacity="0.75"/><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="1.75" opacity="0.4"/></svg>`;

export default {
  id: "angst",
  title: "Angst",
  kicker: "Kroppen på vakt",
  blurb: "Når alarmen går før en prøve, en melding, eller tilsynelatende uten grunn.",
  minutes: 6,
  accent: "#1f6a62",
  accentDark: "#8fd0c6",
  icon,
  video: {
    src: "./videos/angst.mp4",
    title: "Kort introfilm om angst",
    duration: "1 min",
  },
  steps: [
    {
      id: "kroppen",
      type: "text",
      title: "Alarmen i kroppen",
      paragraphs: [
        "Kjenner du at hjertet slår fortere, pusten blir kort, magen knyter seg, eller at du blir varm, svimmel eller anspent? Det er angst som kjenning i kroppen. Ikke en feil. En alarm.",
        "Alarmen er laget for å beskytte deg. Den gjør deg klar til å løpe, stå imot eller stivne. Den er nyttig når noe faktisk er farlig. Den er slitsom når den går av før en prøve, en melding du gruer deg til, eller midt i en vanlig time.",
      ],
      note: "Du trenger ikke en diagnose for at dette skal være nyttig. Og dette er ikke terapi. Det er et sted å forstå alarmen, og å øve på å skru den litt ned.",
    },
    {
      id: "hvorfor",
      type: "text",
      title: "Hvorfor den går uten at det er fare",
      paragraphs: [
        "Hjernen skiller ikke alltid mellom «dette skjer nå» og «jeg tenker på noe skummelt». En tanke, et minne eller et blikk kan være nok til at kroppen tror den må gjøre seg klar.",
        "Derfor hjelper det sjelden å kommandere seg selv til å slappe av. Kroppen har allerede trykket på knappen. Den hører bedre på en roligere pust, på små steg, og på erfaringen av at det faktisk gikk bra.",
      ],
      points: [
        "Unngåelse roer deg der og da.",
        "Samtidig lærer alarmen at tingen var farlig, så den blir lettere å utløse neste gang.",
      ],
    },
    {
      id: "kjenner",
      type: "checkin",
      title: "Kjenner du deg igjen?",
      prompt: "Trykk på det som stemmer i dag. Du kan velge flere. Ingenting sendes videre.",
      options: [
        {
          id: "hjerte",
          label: "Hjertet, pusten eller magen reagerer",
          feedback: "Det er alarmen. Den er ikke et bevis på at det er noe galt med hjertet. Er du usikker på kroppen, er fastlegen et greit sted å sjekke. Her øver vi på det som ofte er angst.",
        },
        {
          id: "unnga",
          label: "Jeg unngår ting jeg egentlig vil",
          feedback: "Unngåelse er en vanlig måte å få ro på. Den virker kort. Etterpå blir verden litt mindre. Små steg kommer lenger ned, ikke hopp.",
        },
        {
          id: "hvis",
          label: "Tankene går i «hva hvis»",
          feedback: "Hjernen prøver å forberede deg på alt. Den klarer det ikke. Du kan legge merke til tanken uten å måtte svare den ferdig.",
        },
        {
          id: "uro",
          label: "Jeg blir urolig uten å vite hvorfor",
          feedback: "Alarmen kan gå av før du rekker å finne en grunn. Du trenger ikke finne den for å roe kroppen litt.",
        },
        {
          id: "sovn",
          label: "Jeg får ikke sove fordi hodet ikke stopper",
          feedback: "Natten er et vanskelig tidspunkt for en alarm. En lang utpust, og telefonen litt unna, er et sted å starte. Ikke en garanti for søvn.",
        },
      ],
      note: "Kjenner du deg igjen i mye, er du ikke alene om det. Du trenger ikke jobbe med alt i dag.",
    },
    {
      id: "pust",
      type: "exercise",
      exercise: "breathe",
      title: "Pust 4–4–6",
      paragraphs: [
        "En litt lengre utpust enn innpust er et signal om at du kan senke skuldrene. Fire sekunder inn, fire i ro, seks ut. Tre runder er nok.",
      ],
      note: "Blir du svimmel eller mer urolig, slutt og pust vanlig. Øvelsen skal kjennes mulig, ikke som en test.",
      config: { inhale: 4, hold: 4, exhale: 6, cycles: 3 },
    },
    {
      id: "sma-steg",
      type: "text",
      title: "Små steg mot det du unngår",
      paragraphs: [
        "Du trenger ikke kaste deg uti det verste. Velg noe som er litt ubehagelig, og som du tror du kan bli stående i et øyeblikk. Slik lærer alarmen at den kan gå av uten at det skjer noe fælt.",
        "Noen kaller det eksponering. På godt norsk: å nærme deg det du pleier å unngå, i en dose du tåler, og bli der lenge nok til å merke at du kommer deg gjennom det.",
      ],
      points: [
        "Åpne meldingen, uten å måtte svare med en gang.",
        "Gå inn i rommet og bli ett minutt.",
        "Rekk opp hånden med ett kort spørsmål.",
        "Si hei til noen du pleier å unngå blikket til.",
      ],
      note: "Hvis angsten over tid stopper deg fra å leve livet ditt, er helsesykepleier eller fastlege et godt neste steg. Du skal ikke måtte gjøre denne jobben helt alene.",
    },
    {
      id: "notat",
      type: "reflect",
      title: "Et notat bare til deg",
      prompt: "Hva er én ting angsten ofte stopper deg fra? Skriv den så liten du klarer. Et mini-steg, ikke hele fjellet.",
      placeholder: "For eksempel: åpne gruppechatten og lese én melding.",
      hint: "Valgfritt. Lagres bare i nettleseren på denne enheten. Du kan la feltet stå tomt.",
    },
    {
      id: "ferdig",
      type: "done",
      title: "Du kom gjennom.",
      paragraphs: [
        "Angst er en alarm som vil beskytte deg. Den kan gå av for høyt. En lengre utpust, og ett lite steg du tåler, er nok til å begynne å lære den noe nytt.",
      ],
      actionTitle: "Ett lite steg i dag",
      action: "Når du merker alarmen: ta tre runder med 4–4–6. Og gjør ett mini-steg, så lite at det faktisk er mulig.",
      keep: [
        "Kroppen reagerer før tankene har forklart seg.",
        "Unngåelse roer nå, og gjør alarmen mer sensitiv senere.",
        "Smått og gjennomførbart slår stort og umulig.",
      ],
      echo: "notat",
      echoPrefix: "Mini-steget du skrev",
    },
  ],
};
