/** Norwegian conversation content and relationship titles for SimLiv. */

export const PEOPLE = [
  {
    id: "nora",
    name: "Nora",
    model: "nora",
    gender: "f",
    personality: "warm",
    blurb: "Varm og nysgjerrig. Liker god mat og ærlige samtaler.",
    tint: "#c45c6a"
  },
  {
    id: "henrik",
    name: "Einar",
    model: "henrik",
    gender: "m",
    personality: "dry",
    blurb: "Tørr humor, glad i teknologi og sene kvelder foran PC-en.",
    tint: "#3a5f9a"
  },
  {
    id: "maja",
    name: "Maja",
    model: "maja",
    gender: "f",
    personality: "sunny",
    blurb: "Alltid klar for en vits, en kaffe og en ny plan.",
    tint: "#d4784a"
  },
  {
    id: "ingrid",
    name: "Ingrid",
    model: "ingrid",
    gender: "f",
    personality: "calm",
    blurb: "Rolig og ettertenksom. Gir gode råd når livet butter.",
    tint: "#6b4a8b"
  },
  {
    id: "oskar",
    name: "Oskar",
    model: "oskar",
    gender: "m",
    personality: "drama",
    blurb: "Stor personlighet. Elsker sladder, musikk og litt teater.",
    tint: "#2f6b4f"
  },
  {
    id: "jonas",
    name: "Jonas",
    model: "jonas",
    gender: "m",
    personality: "flirt",
    blurb: "Sjarmerende nabo som fort blir personlig.",
    tint: "#8b3a3a"
  },
  {
    id: "karoline",
    name: "Karoline",
    model: "ingrid",
    gender: "f",
    personality: "warm",
    blurb: "Varm nabo med tealfarget genser. Liker ærlige samtaler, kveldsturer og å passe på folk rundt seg.",
    tint: "#1f8a78"
  }
];

export const SOCIAL_CATS = [
  {
    id: "friendly",
    name: "Vennlig",
    actions: [
      { id: "chat", name: "Småprate", anim: "Talk", expr: "Smile", friend: 6, romance: 0, mins: 16 },
      { id: "day", name: "Fortelle om dagen", anim: "Talk", expr: "Smile", friend: 7, romance: 0, mins: 18 },
      { id: "compliment", name: "Gi kompliment", anim: "Talk", expr: "Smile", friend: 8, romance: 10, mins: 12 },
      { id: "dreams", name: "Spørre om drømmer", anim: "Talk", expr: "Confident", friend: 8, romance: 1, mins: 20 },
      { id: "secret", name: "Dele en hemmelighet", anim: "Talk", expr: "Serious", friend: 10, romance: 2, mins: 18, minFriend: 25 },
      { id: "plan", name: "Foreslå å finne på noe", anim: "Cheer", expr: "Excited", friend: 8, romance: 1, mins: 16 }
    ]
  },
  {
    id: "funny",
    name: "Morsom",
    actions: [
      { id: "joke", name: "Fortelle en vits", anim: "Laugh", expr: "Big laugh", friend: 7, romance: 1, mins: 14 },
      { id: "gossip", name: "Sladre om naboene", anim: "Talk", expr: "Wink", friend: 6, romance: 0, mins: 16 },
      { id: "boss", name: "Imitere sjefen", anim: "Laugh", expr: "Big laugh", friend: 7, romance: 0, mins: 14 },
      { id: "weather", name: "Spøke om været", anim: "Talk", expr: "Smile", friend: 5, romance: 0, mins: 10 }
    ]
  },
  {
    id: "romance",
    name: "Romantisk",
    actions: [
      { id: "flirt", name: "Flørte", anim: "Talk", expr: "Wink", friend: 3, romance: 12, mins: 16 },
      { id: "looks", name: "Gi kompliment på utseendet", anim: "Talk", expr: "Smile", friend: 3, romance: 11, mins: 12 },
      { id: "dinner", name: "Invitere på middag", anim: "Cheer", expr: "Smile", friend: 5, romance: 10, mins: 20, minRomance: 18 },
      { id: "hands", name: "Holde hender", anim: "Talk", expr: "Smile", friend: 4, romance: 11, mins: 14, minRomance: 35 },
      { id: "kiss", name: "Kysse", anim: "Talk", expr: "Kiss", friend: 4, romance: 14, mins: 10, minRomance: 25, milestone: 25 },
      { id: "propose", name: "Fri (Foreslå ekteskap) 💍", anim: "Cheer", expr: "Excited", friend: 6, romance: 12, mins: 14, minRomance: 55, milestone: 55 },
      { id: "wedding", name: "Arranger bryllup! 💒", anim: "Cheer", expr: "Excited", friend: 8, romance: 8, mins: 20, needsEngaged: true },
      { id: "baby", name: "Prøv å få barn / Få barn 👶", anim: "Cheer", expr: "Excited", friend: 6, romance: 6, mins: 16, needsBaby: true },
      { id: "tellpreg", name: "Fortell om graviditeten 🤰", anim: "Cheer", expr: "Excited", friend: 5, romance: 6, mins: 12, needsPregnant: true },
      { id: "belly", name: "La partner kjenne på magen 🤍", anim: "Talk", expr: "Smile", friend: 4, romance: 7, mins: 12, needsPregnant: true },
      { id: "babynames", name: "Snakk om babynavn", anim: "Talk", expr: "Smile", friend: 5, romance: 4, mins: 14, needsPregnant: true }
    ]
  },
  {
    id: "deep",
    name: "Dyp prat",
    actions: [
      { id: "future", name: "Snakke om fremtiden", anim: "Talk", expr: "Serious", friend: 9, romance: 2, mins: 22 },
      { id: "advice", name: "Be om råd", anim: "Talk", expr: "Serious", friend: 8, romance: 1, mins: 18 },
      { id: "life", name: "Diskutere livet", anim: "Talk", expr: "Confident", friend: 9, romance: 2, mins: 22 },
      { id: "travel", name: "Planlegge reise", anim: "Cheer", expr: "Excited", friend: 8, romance: 3, mins: 20 }
    ]
  },
  {
    id: "drama",
    name: "Drama",
    actions: [
      { id: "tease", name: "Erte litt", anim: "Talk", expr: "Wink", friend: 2, romance: 1, mins: 12 },
      { id: "argue", name: "Krangle", anim: "Argue", expr: "Angry", friend: -8, romance: -6, mins: 16 },
      { id: "sharp", name: "Gi skarp kommentar", anim: "Argue", expr: "Angry", friend: -6, romance: -4, mins: 12 },
      { id: "sorry", name: "Be om unnskyldning", anim: "Talk", expr: "Sad", friend: 7, romance: 3, mins: 14 }
    ]
  }
];

export function friendTitle(v) {
  if (v >= 75) return "Bestevenn";
  if (v >= 50) return "God venn";
  if (v >= 25) return "Venn";
  return "Bekjent";
}

export function romanceTitle(v, status) {
  if (status === "married") return "Gift 💍";
  if (status === "engaged") return "Forlovet 💍";
  if (v >= 75) return "Kjærester";
  if (v >= 60) return "Forelsket";
  if (v >= 40) return "Flørt";
  if (v >= 20) return "Gnist";
  return "Ingen gnist";
}

export function romanceMilestone(v, status) {
  if (status === "married") return "Gift · klar for familie";
  if (status === "engaged") return "Forlovet · arranger bryllup";
  if (v >= 55) return "Fri låst opp ved Romanse 55";
  if (v >= 25) return "Kyss låst opp · Fri ved 55";
  return "Kysse ved Romanse 25 · Fri ved 55";
}

export const BABY_NAMES = ["Sofie", "Liam", "Maja", "Oskar", "Emma", "Noah"];

const LINES = {
  warm: {
    chat: ["Hei! Så hyggelig å se deg. Hvordan har du det egentlig?", "Jeg sto nettopp og tenkte på å banke på. Kom, sett deg."],
    day: ["Dagen min har vært litt rotete, men nå ble den bedre.", "Jeg laget kaffe og glemte den. Klassisk meg."],
    compliment: ["Takk, det varmet. Du er god til å se folk.", "Oi, det trengte jeg i dag."],
    dreams: ["Jeg drømmer om et lite bakeri. Eller i det minste bedre søvn.", "Kanskje jeg bare vil ha mer tid sammen med folk jeg liker."],
    secret: ["Greit, men dette blir mellom oss: jeg synger i dusjen. Høyt.", "Jeg later som jeg liker svart kaffe. Jeg gjør ikke det."],
    plan: ["Ja! Hva med middag og en rusletur etterpå?", "Jeg er med. Bare si når."],
    joke: ["Ha! Den var dårlig på den gode måten.", "Du får meg alltid til å le når jeg egentlig skulle være voksen."],
    gossip: ["Har du sett at noen har fått ny grill? Jeg sier ikke hvem.", "Nabolaget sover aldri helt, altså."],
    boss: ["Stopp, jeg ser sjefen min for meg nå.", "Du overdriver, men bare litt."],
    weather: ["I Norge er været en personlighet. I dag er det humørsykt.", "Jeg tok paraply. Da blir det sol. Sånn er loven."],
    flirt: ["Nå ble jeg litt varm i kinnene.", "Du sier det som om du mener det. Farlig."],
    looks: ["Takk… jeg ble faktisk litt sjenert.", "Du ser heller ikke verst ut selv."],
    dinner: ["Middag høres deilig ut. Jeg tar med dessert.", "Ja. Bare oss, god mat og ingen telefoner."],
    hands: ["Hånden din er varm. Jeg slipper ikke med en gang.", "Dette føles rolig. På en god måte."],
    kiss: ["Det der… kan vi gjøre igjen senere?", "Jeg smiler fortsatt."],
    propose: ["Ja! Jeg vil gifte meg med deg.", "Oi… ja. Tusen ganger ja."],
    wedding: ["Jeg er så glad. Nå er vi gift.", "Dette er den fineste dagen."],
    baby: ["Vi skal ha barn. Jeg gleder meg.", "Et lite menneske. Sammen."],
    tellpreg: ["Er det sant? Jeg blir helt varm. Kom hit!", "En baby. Med deg. Jeg smiler så det gjør vondt."],
    belly: ["Oi… var det et spark? Jeg kjente det!", "Så liten, og allerede så ekte."],
    babynames: ["Hva med Sofie? Eller noe helt vårt?", "Jeg liker navn som kjennes milde."],
    future: ["Jeg vil ha et liv som kjennes mitt. Ikke bare travelt.", "Om fem år håper jeg vi fortsatt snakker sånn her."],
    advice: ["Pust først. Så tar vi én ting om gangen.", "Du trenger ikke å ha alt klart i dag."],
    life: ["Livet er mer små øyeblikk enn store planer, tror jeg.", "Det viktigste er hvem som sitter ved bordet."],
    travel: ["Kan vi dra et sted med hav? Jeg savner salt luft.", "Jeg pakker lett. Du tar kartet."],
    tease: ["Hei! Jeg så det blikket.", "Du er heldig som er søt når du erter."],
    argue: ["Nå ble jeg faktisk såret. Kan vi ta det roligere?", "Jeg vil ikke krangle med deg, men jeg sier ifra."],
    sharp: ["Au. Den traff.", "Hvis du er sliten, si det heller rett ut."],
    sorry: ["Takk for at du sa det. Jeg tar imot.", "Vi er greie igjen. Kom hit."]
  },
  dry: {
    chat: ["Hei. Status: koffein OK, sosial batteri middels.", "Du lever. Jeg også. Fin start."],
    day: ["Jeg fikset en bug og laget toast. Nesten en karriere.", "Dagen var 70 prosent skjerm og 30 prosent å lete etter laderen."],
    compliment: ["Notert. Jeg later som jeg ikke ble glad.", "Takk. Det var uventet effektivt."],
    dreams: ["Jeg vil bygge noe som faktisk virker. Og sove mer.", "Kanskje en hytte uten dekning. Skremmende, men fristende."],
    secret: ["Jeg kan ikke plystre. Der. Nå vet du det.", "Jeg har sett den samme serien fire ganger. Ikke si det til Maja."],
    plan: ["Jeg kan bli med hvis det ikke innebærer småprat med mer enn tre personer.", "Greit. Men jeg velger spill etterpå."],
    joke: ["Den var teknisk sett en vits. Jeg godkjenner.", "Ha. Ikke si det igjen, da mister den kraften."],
    gossip: ["Jeg hører ting. Jeg later som jeg ikke gjør det.", "Naboen tester visstnok karaoke. Veggene er tynne."],
    boss: ["Du traff møtespråket. Skummelt.", "Hvis sjefen sier 'synergi' en gang til, flytter jeg."],
    weather: ["Yr sier sol. Vinduet sier nei.", "Regn er bare gratis hvit støy."],
    flirt: ["Det der var mer direkte enn vanlig. Jeg merket det.", "Jeg er dårlig på dette, men… fortsett."],
    looks: ["Takk. Jeg har ikke sett meg i speilet siden i morges. Bra timing."],
    dinner: ["Middag. Jeg kan lage pasta. Ikke døm sausen.", "Ja. Jeg tar oppvasken hvis maten blir rar."],
    hands: ["Dette er… fint. Jeg sier ikke mer, ellers blir det kleint.", "OK. Jeg holder."],
    kiss: ["Jeg trenger et sekund. Det var ikke i kalenderen.", "…ja. Det var fint."],
    propose: ["Ja. Jeg later som jeg er rolig. Jeg er det ikke.", "OK. Ja. Absolutt ja."],
    wedding: ["Vi klarte det. Jeg smiler. Ikke si det til noen.", "Gift. Det høres riktig ut."],
    baby: ["Et barn. Jeg må visst lære meg vuggesang.", "Jeg er klar. Tror jeg."],
    tellpreg: ["Gravid. OK. Jeg trenger et sekund. …gratulerer. Til oss.", "Jeg later som jeg er rolig. Jeg er det ikke."],
    belly: ["Jeg kjente det. Notert. Jeg er offisielt imponert.", "Magen din. Vår. Merkelig og fint."],
    babynames: ["Kan vi unngå navn som rimer på Henrik?", "Jeg stemmer for noe kort. Og sterkt."],
    future: ["Jeg vil ha færre møter og mer tid som faktisk teller.", "Fremtiden er usikker. Pizza er det ikke."],
    advice: ["Skriv det ned. Hjernen lyver når den er trøtt.", "Ikke optimaliser livet før du har spist."],
    life: ["Folk later som de har kontroll. Det har de ikke. Det er greit.", "Mening kommer ofte etterpå, ikke før."],
    travel: ["Tog nordover. Lite folk, mye himmel.", "Jeg tar med hodetelefoner. Du tar praten."],
    tease: ["Jeg hørte det. Jeg velger å overse det. Denne gangen.", "Du er irriterende. På en måte jeg tåler."],
    argue: ["Jeg er uenig, og jeg kommer til å si hvorfor.", "Ikke hev stemmen. Argumentet blir ikke sterkere av det."],
    sharp: ["Den var unødvendig. Si det du egentlig mener.", "Jeg kan være tørr, men det der var bare surt."],
    sorry: ["Greit. Vi legger det bak oss.", "Takk. Jeg er ikke god på sånt, men jeg setter pris på det."]
  },
  sunny: {
    chat: ["Hei hei! Jeg har savnet ansiktet ditt!", "Kom inn, jeg har akkurat satt over te."],
    day: ["Jeg danset mens jeg støvsugde. Ingen så det. Nesten.", "Dagen min ble bedre i det du dukket opp."],
    compliment: ["Stopp, nå smiler jeg hele kvelden!", "Du er offisiellt dagens beste melding."],
    dreams: ["Jeg vil reise, lære meg trommer og aldri spise kjedelig lunsj.", "Kanskje jeg åpner et lite verksted. Med god musikk."],
    secret: ["Jeg øver på vitser foran speilet. Ikke le. Jo, le.", "Jeg sover med nattlampe. Der, nå vet du det."],
    plan: ["JA. Picnic, spillkveld, eller bare gå og kjøpe is?", "Jeg har allerede tre ideer. Velg en!"],
    joke: ["Hahaha! Fortell en til!", "Jeg ler så jeg får vondt i magen."],
    gossip: ["OK, men bare litt. Oskar har visst kjøpt ny jakke. Igjen.", "Jeg lover å ikke spre det. Mye."],
    boss: ["Du er skummel god på det der!", "Sjefen din høres ut som en tegneseriefigur."],
    weather: ["Sol eller regn, jeg kaller det turvær.", "Hvis det regner, hopper vi i sølepytter. Avtale?"],
    flirt: ["Oi. Nå ble jeg rød. Si det igjen?", "Du er farlig sjarmerende i dag."],
    looks: ["Tusen takk! Jeg prøvde faktisk litt i dag.", "Du får meg til å rette på håret."],
    dinner: ["Middag! Jeg tar med noe søtt. Og latter.", "Ja takk. Jeg pynter bordet altfor mye."],
    hands: ["Hendene våre passer. Jeg sier det bare.", "Ikke slipp ennå."],
    kiss: ["Wow. OK. Jeg må sette meg.", "Det var… mer enn en gnist."],
    propose: ["JA! Jeg visste det! Eller håpet. Samme det!", "Jeg sier ja før du rekker å angre!"],
    wedding: ["Vi er gift! Jeg skal danse hele kvelden!", "Beste dagen. Og jeg har hatt mange gode."],
    baby: ["En baby! Jeg har allerede tre navneforslag.", "Jeg skal synge. Mye."],
    tellpreg: ["NEI! Jeg skal strikke! Jeg kan ikke strikke, men jeg skal!", "Baby! Jeg må ringe alle. Etter klemmen."],
    belly: ["Den sparket! Jeg sverger! Eller så lo magen. Samme det!", "Kan jeg si hei inn dit? Hei, lille venn!"],
    babynames: ["Jeg har en liste. Den er lang. Og søt.", "Hva med et navn som låter som solskinn?"],
    future: ["Jeg vil ha et liv med mer latter enn stress.", "Kanskje vi lager planer som ikke bare er 'en dag'."],
    advice: ["Ring en venn. Spis noe. Gå en tur. I den rekkefølgen.", "Du er sterkere enn du tror i kveld."],
    life: ["Livet er kort. Derfor tar jeg den ekstra kaka.", "Det som betyr noe, er hvem som får deg til å le."],
    travel: ["Jeg vil se fjorder og spise kanelboller i hver by.", "La oss lage en liste! Jeg tar bildene."],
    tease: ["Hei! Jeg skal hevne meg. Med klem. Eller kake.", "Du er heldig som er morsom."],
    argue: ["Jeg blir lei meg når vi krangler. Kan vi senke skuldrene?", "Jeg hører deg, men det gjorde vondt."],
    sharp: ["Oi. Den var spiss.", "Hvis du tuller, si det. Hvis ikke, ble jeg såret."],
    sorry: ["Kom hit. Vi er venner. Mer enn det, håper jeg.", "Takk. Jeg tilgir fort når noen mener det."]
  },
  calm: {
    chat: ["Hei. Sett deg. Vi har tid.", "Godt å se deg. Pusten først, så praten."],
    day: ["Jeg leste litt og gikk en stille runde i hagen.", "Dagen var jevn. Det er undervurdert."],
    compliment: ["Takk. Det var vennlig sagt.", "Jeg tar imot det, uten å gjøre det større enn det er."],
    dreams: ["Jeg drømmer om et roligere tempo. Og et rom med bøker.", "Kanskje jeg vil undervise. Eller bare lytte mer."],
    secret: ["Jeg skriver dagbok. Bare for å sortere tankene.", "Noen ganger later jeg som jeg er opptatt for å få være alene."],
    plan: ["En rolig middag høres fint ut. Eller en kveldstur.", "Jeg blir med, så lenge det ikke blir for høylytt."],
    joke: ["Den var snill. Jeg smilte, i hvert fall.", "Du har bedre timing enn du tror."],
    gossip: ["Jeg lytter, men jeg bærer det ikke videre.", "Folk har alltid en historie. Vi kjenner sjelden hele."],
    boss: ["Du fanger tonen. Jeg håper du ikke gjør det på jobb.", "Litt overdrevet, men jeg kjenner typen."],
    weather: ["Regn passer til te. Sol passer til stillhet ute.", "Været får være som det vil. Vi er inne."],
    flirt: ["Det var forsiktig sagt. Jeg hørte det likevel.", "Jeg blir ikke lett smigret. Men det der nådde fram."],
    looks: ["Takk. Jeg setter pris på at du sier det uten å overdrive."],
    dinner: ["Ja. Jeg liker måltider uten hastverk.", "Jeg kan komme. Bare si hva jeg skal ta med."],
    hands: ["Dette er stille og fint.", "Jeg blir her litt."],
    kiss: ["Det var ømt. Takk for at du var forsiktig.", "Jeg trenger et øyeblikk. Det var ekte."],
    propose: ["Ja. Jeg vil bygge et rolig liv med deg.", "Ja. Takk for at du spurte så fint."],
    wedding: ["Nå er vi gift. Jeg tar det inn, stille og glad.", "Dette kjennes sant."],
    baby: ["Et barn. Vi tar det i vårt tempo.", "Jeg gleder meg til de små dagene."],
    tellpreg: ["Så fint. Jeg er her, hele veien.", "Vi tar det rolig. Og glad."],
    belly: ["Jeg kjenner varmen. Takk for at jeg fikk.", "Så stille, og likevel så mye liv."],
    babynames: ["Vi finner et navn som kjennes hjemme.", "Kanskje et navn bestemor ville likt."],
    future: ["Jeg vil velge mer av det som gir ro, og mindre av det som bare fyller kalenderen.", "Fremtiden trenger ikke være stor for å være god."],
    advice: ["Spør deg hva du trenger, ikke hva du burde.", "Det er lov å vente til i morgen."],
    life: ["Livet blir lettere når vi slutter å late som vi alltid vet.", "Det dype ligger ofte i det vanlige."],
    travel: ["Et sted med vann og lite støy. Det holder for meg.", "Vi kan planlegge sakte. Det blir bedre da."],
    tease: ["Jeg ser hva du gjør. Jeg smiler likevel.", "Du erter mykt. Det tåler jeg."],
    argue: ["Jeg vil forstå deg, men ikke på bekostning av roen min.", "La oss ta en pause før vi sier mer."],
    sharp: ["Det der var hardere enn du kanskje mente.", "Jeg blir stille når noe treffer. Det betyr ikke at jeg er enig."],
    sorry: ["Takk. Jeg tar imot unnskyldningen.", "Vi kan begynne på nytt herfra."]
  },
  drama: {
    chat: ["Endelig! Jeg har tre historier og null tålmodighet.", "Sett deg, dette blir bra. Eller kaotisk. Samme det."],
    day: ["Dagen min var en forestilling. Jeg glemte teksten to ganger.", "Jeg kjøpte noe jeg ikke trengte. Det var verdt det."],
    compliment: ["Takk, jeg vet det. Nei da, si det igjen.", "Du har smak. Det har jeg alltid sagt."],
    dreams: ["Jeg vil stå på en scene. Eller i det minste i et kjøkken med publikum.", "Kanskje jeg skriver en bok. Med dramatisk omslag."],
    secret: ["Jeg øver på taler i speilet. Oscar-tale, faktisk.", "Jeg later som jeg kan danse salsa. Det kan jeg ikke."],
    plan: ["Fest. Eller middag med stearinlys. Jeg tar begge.", "Si ja. Jeg har allerede laget spilleliste."],
    joke: ["HA! Den stjeler jeg.", "Du er nesten like morsom som meg. Nesten."],
    gossip: ["Å, jeg har hørt noe. Kom nærmere.", "Naboen synger i dusjen. Jeg har bevis. Nesten."],
    boss: ["Jeg kan gjøre den stemmen. Hold øl.", "Hvis sjefen din så dette, fikk du sparken. Verdt det."],
    weather: ["Regn er bare dramatisk belysning.", "Sol i Norge? Jeg tar bilde før det angrer."],
    flirt: ["Nå snakker vi. Fortsett, jeg lytter med hele meg.", "Du vet akkurat hva du gjør."],
    looks: ["Endelig noen som legger merke til jakken.", "Jeg kledde meg for dette øyeblikket."],
    dinner: ["Middag! Jeg tar med vin… eller brus, og mye stemning.", "Jeg kommer. Og jeg kommer pent kledd."],
    hands: ["Sånn. Nå er det offisielt litt romantisk.", "Ikke se bort. Jeg liker dette."],
    kiss: ["Det der fortjener applaus. Og en reprise.", "Jeg er målløs. Det skjer nesten aldri."],
    propose: ["JA! Endelig en scene verdig meg. Og deg.", "Jeg sier ja med hele orkesteret."],
    wedding: ["Gift! Noen må kaste blomster. Jeg tar det.", "For en forestilling. Beste slutt."],
    baby: ["En baby! Jeg synger vuggesang som en premiere.", "Familien vår får hovedrollen."],
    tellpreg: ["En baby! Applaus! Jeg tar imot blomster på vegne av magen.", "Dette er første akt. Jeg elsker det."],
    belly: ["Et spark! Stående applaus fra meg.", "Magen har allerede mer scene-nærvær enn meg."],
    babynames: ["Navnet må kunne ropes fra bakerste rad.", "Jeg har tre dramatiske forslag. Og ett vanlig."],
    future: ["Jeg vil ha et liv med mer scene og mindre venting.", "Om fem år skal vi le av dette. Eller lage teater av det."],
    advice: ["Gjør det som føles sant, ikke det som ser pent ut på papiret.", "Hvis du er i tvil, ta den modige versjonen."],
    life: ["Livet er for kort for kjedelige samtaler.", "Vi er alle litt i en rolle. Velg en du liker."],
    travel: ["Jeg vil til en by med natteliv og god mat.", "Vi reiser. Jeg pakker antrekk. Du pakker snacks."],
    tease: ["Å, du våger? Jeg liker det.", "Fortsett, jeg har svar på lager."],
    argue: ["Nå ble det teater, og ikke den gode sorten.", "Jeg kan krangle høyt, men jeg vil heller bli tatt på alvor."],
    sharp: ["Wow. Den satt.", "Hvis du vil såre meg, gratulerer. Det gjorde du."],
    sorry: ["Takk. Jeg er dramatisk, ikke umulig.", "Greit. Klem, så er vi ferdige med det."]
  },
  flirt: {
    chat: ["Hei. Jeg håpet du skulle komme innom.", "Du ser ut som noen som har en god historie."],
    day: ["Dagen min ble mer interessant nå.", "Jeg fikset sykkelen og tenkte på hvem jeg skulle fortelle det til."],
    compliment: ["Takk. Fra deg betyr det mer.", "Nå må jeg leve opp til det."],
    dreams: ["Jeg vil reise mer og bli kjent med folk som tør å være ærlige.", "Kanskje jeg åpner et lite verksted. Med god kaffe."],
    secret: ["Jeg blir nervøs før jeg ringer folk jeg liker.", "Jeg kan lage verdens beste toast. Det er hemmeligheten min."],
    plan: ["Middag? Bare oss? Jeg sier ja før du angrer.", "La oss finne på noe. Jeg følger deg."],
    joke: ["Du er farlig når du er morsom.", "Jeg ler, og det er din feil."],
    gossip: ["Jeg hører rykter. Jeg foretrekker originalen.", "Nabolaget snakker. Jeg lytter heller til deg."],
    boss: ["Du er slem. Jeg liker det litt.", "Hvis sjefen din så den imitasjonen, smilte han kanskje."],
    weather: ["Uansett vær ser du ut som en god plan.", "Regn betyr inneprat. Jeg klager ikke."],
    flirt: ["Nå ble kvelden bedre.", "Si mer. Jeg tåler det."],
    looks: ["Takk. Du ser selv ut som noen jeg vil bli kjent med.", "Jeg merket at du så. Det var fint."],
    dinner: ["Ja. Jeg tar med dessert og god tid.", "Middag høres ut som starten på noe."],
    hands: ["Hånden din passer. Jeg sier det rett ut.", "Bli sånn litt til."],
    kiss: ["Det var verdt å vente på.", "Jeg smiler. Du ser det."],
    propose: ["Ja. Jeg har ventet på at du skulle spørre.", "Ja. Jeg vil ha dette, med deg."],
    wedding: ["Gift. Jeg holder hånden din hele dagen.", "Nå er det oss. Offisielt."],
    baby: ["Et barn med deg. Jeg er klar.", "Vi blir en familie. Det kjennes riktig."],
    tellpreg: ["Jeg er så glad. Kom, la meg holde deg.", "En baby med deg. Jeg smiler allerede."],
    belly: ["Jeg kjente det. Hei, lille en.", "Takk for at jeg fikk kjenne."],
    babynames: ["Jeg liker navn som kjennes som oss.", "Vi kan hviske navn til magen i kveld."],
    future: ["Jeg vil ha mer av det som kjennes ekte. Kanskje med deg i bildet.", "Fremtiden er åpen. Jeg liker den bedre når vi snakker sånn."],
    advice: ["Ikke gjør deg mindre enn du er.", "Hvis noe gnager, si det. Jeg tåler ærlighet."],
    life: ["Livet blir bedre når man tør å mene noe om det.", "Jeg tror på folk mer enn på planer."],
    travel: ["Jeg vil se kysten. Og gå sakte.", "Reis med meg en gang. Vi tar det derfra."],
    tease: ["Du erter. Jeg svarer.", "Pass deg, jeg kan bli interessert."],
    argue: ["Jeg vil ikke miste deg i en krangel. Men jeg sier ifra.", "Hvis vi er uenige, la oss være voksne om det."],
    sharp: ["Den var unødvendig skarp.", "Jeg kan tåle ærlighet. Ikke forakt."],
    sorry: ["Takk. Jeg vil heller ha oss på lag.", "Kom hit. Vi er bedre enn den krangelen."]
  }
};

const FOLLOWUPS = {
  warm: ["Fortell mer, jeg lytter.", "Det skjønner jeg godt.", "Skal vi ta en kaffe på det?"],
  dry: ["Fortsett. Jeg later som jeg ikke er nysgjerrig.", "Greit. Hva skjedde etterpå?", "Jeg har tid. Motvillig."],
  sunny: ["Oi, fortell alt!", "Jeg vil høre mer!", "Dette må vi snakke mer om!"],
  calm: ["Jeg hører deg. Ta den tiden du trenger.", "Hva kjente du da?", "Vi kan sitte litt med det."],
  drama: ["Nei! Hva skjedde så?", "Dette blir bedre og bedre.", "Ikke stopp der!"],
  flirt: ["Jeg liker når du forteller sånn.", "Og hva tenkte du da?", "Du har hele oppmerksomheten min."]
};

const PLAYER_REPLIES = {
  friendly: [
    { id: "more", name: "Fortell mer" },
    { id: "share", name: "Dele noe selv" },
    { id: "laugh", name: "Le sammen" },
    { id: "end", name: "Avslutte hyggelig" }
  ],
  funny: [
    { id: "more", name: "En vits til" },
    { id: "laugh", name: "Le høyt" },
    { id: "share", name: "By på en historie" },
    { id: "end", name: "Si takk for praten" }
  ],
  romance: [
    { id: "more", name: "Komme nærmere" },
    { id: "share", name: "Si noe ærlig" },
    { id: "laugh", name: "Smile og flørte tilbake" },
    { id: "end", name: "Avslutte mykt" }
  ],
  deep: [
    { id: "more", name: "Spørre dypere" },
    { id: "share", name: "Dele egne tanker" },
    { id: "laugh", name: "Lette stemningen" },
    { id: "end", name: "Takke for tilliten" }
  ],
  drama: [
    { id: "more", name: "Stå på ditt" },
    { id: "share", name: "Forklare deg" },
    { id: "laugh", name: "Prøve å lette på det" },
    { id: "end", name: "Trekke deg unna" }
  ]
};

const FOLLOW_LINES = {
  more: {
    warm: "Jeg ble nysgjerrig. Hva skjedde etterpå?",
    dry: "OK. Hva er resten av historien?",
    sunny: "Vent, du kan ikke stoppe der!",
    calm: "Hvis du vil, kan du fortelle mer.",
    drama: "Nei, nei, fortsett!",
    flirt: "Jeg vil høre resten. Fra deg."
  },
  share: {
    warm: "Jeg kjenner meg igjen. Hos meg har det vært sånn i det siste…",
    dry: "Til info: jeg har hatt en lignende dag. Dessverre.",
    sunny: "Samme her! Jeg må fortelle deg noe også.",
    calm: "Jeg kan dele litt fra min side også.",
    drama: "Hold deg fast, jeg har en bedre historie.",
    flirt: "Siden vi er ærlige: jeg tenkte på deg tidligere i dag."
  },
  laugh: {
    warm: "Du får meg til å le. Det trengte jeg.",
    dry: "Greit. Den var god. Ikke la det stige deg til hodet.",
    sunny: "Haha! Nå er kvelden reddet.",
    calm: "Jeg smiler. Det er mer enn det høres ut som.",
    drama: "Jeg ler så jeg nesten glemmer poenget.",
    flirt: "Du er søt når du ler."
  },
  end: {
    warm: "Takk for praten. Jeg er glad vi snakket.",
    dry: "OK. Fin prat. Vi tar resten senere.",
    sunny: "Takk! Kom innom igjen snart!",
    calm: "Takk for samtalen. Det var godt.",
    drama: "For en prat. Jeg ringer deg. Kanskje.",
    flirt: "Takk for nå. Jeg håper vi fortsetter senere."
  }
};

function pick(list, seed) {
  if (!list || !list.length) return "";
  return list[Math.abs(seed) % list.length];
}

export function npcLine(person, actionId, turn) {
  const pack = LINES[person.personality] || LINES.warm;
  const lines = pack[actionId] || pack.chat;
  return pick(lines, (person.name.length * 13 + turn * 7 + actionId.length));
}

export function followLine(person, replyId) {
  const pack = FOLLOW_LINES[replyId] || FOLLOW_LINES.more;
  return pack[person.personality] || pack.warm;
}

export function playerReplies(catId) {
  return PLAYER_REPLIES[catId] || PLAYER_REPLIES.friendly;
}

export function findAction(actionId) {
  for (const cat of SOCIAL_CATS) {
    const act = cat.actions.find((a) => a.id === actionId);
    if (act) return { cat, act };
  }
  return null;
}

export function personById(id) {
  return PEOPLE.find((p) => p.id === id);
}
