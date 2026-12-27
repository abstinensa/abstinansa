/* SimLiv Familie — Sims-style neighborhood multiplayer. */
import { FamilieWorld, modelFor, scaleFor, lookFor, renderPreview } from "./js/world3d.js?v=18";

(function () {
  const SAVE_KEY = "simliv-familie-v1";
  const WORLD = { w: 2000, h: 1560 };
  const FOUNTAIN = { x: 980, y: 920 };
  const POOL = { x: 1500, y: 590 };
  const LANDMARKS = {
    torget: { id: "torget", name: "Torget", doorX: 980, doorY: 980 },
    park: { id: "park", name: "Byparken", doorX: 280, doorY: 1288 },
    brygge: { id: "brygge", name: "Brygga", doorX: 1670, doorY: 760 }
  };
  const ROOM = { w: 640, h: 700 };
  const SPEED = 168;
  const COLORS = ["#1aa38a", "#e27aa3", "#3a5f9a", "#c4922a", "#6b4a8b", "#d4784a"];
  const STYLES = [
    { id: "short", name: "Kort" },
    { id: "long", name: "Langt" },
    { id: "bun", name: "Knute" },
    { id: "cap", name: "Caps" }
  ];
  const SLOTS = [
    { id: "stine", name: "Stine", house: "stine", blurb: "Stines hus", role: "", style: "bun", color: "#1aa38a" },
    { id: "karoline", name: "Karoline", house: "karoline", blurb: "Karolines rosa slott", role: "Ungdom", style: "long", color: "#e27aa3", isTeen: true },
    { id: "gerd", name: "Gerd", house: "gerd", blurb: "Gerds hus", role: "Voksen", style: "long", color: "#b86b4a" },
    { id: "sondre", name: "Sondre", house: "sondre", blurb: "Sondre og Johannes hus", role: "", style: "short", color: "#6a4324" },
    { id: "johanne", name: "Johanne", house: "sondre", blurb: "Sondre og Johannes hus", role: "", style: "long", color: "#d4784a" },
    { id: "nusa", name: "Nusa", house: "nusa", blurb: "Nusas fotballhus", role: "Fotball", style: "short", color: "#ba0c2f" },
    { id: "sissel", name: "Sissel", house: "henry", blurb: "Henry · Sissel og Runar", role: "Voksen", style: "long", color: "#c4a574" },
    { id: "runar", name: "Runar", house: "henry", blurb: "Henry · Sissel og Runar", role: "Voksen", style: "short", color: "#3d4a52" },
    { id: "gjest", name: "Gjest", house: "stine", blurb: "Ekstra spelar", role: "", style: "short", color: "#c4922a" }
  ];
  const HOUSES = {
    stine: {
      id: "stine", name: "Stines hus", kind: "home",
      x: 400, y: 55, w: 250, h: 200, doorX: 525, doorY: 265,
      wall: "#f4efe4", floor: "#e7d3b0", roof: "#1aa38a", accent: "#14806c"
    },
    gerd: {
      id: "gerd", name: "Gerds hus", kind: "home",
      x: 675, y: 55, w: 250, h: 200, doorX: 800, doorY: 265,
      wall: "#f4ece3", floor: "#d8c09a", roof: "#8d5a45", accent: "#b86b4a"
    },
    henry: {
      id: "henry", name: "Henry (Sissel & Runar)", kind: "home",
      x: 950, y: 55, w: 250, h: 200, doorX: 1075, doorY: 265,
      wall: "#f6e7a8", floor: "#e2c49a", roof: "#c4a15a", accent: "#d4a017"
    },
    bibliotek: {
      id: "bibliotek", name: "Bibliotek", kind: "library",
      x: 620, y: 690, w: 190, h: 145, doorX: 715, doorY: 845,
      wall: "#f4f1ea", floor: "#e7dcc8", roof: "#3d4a52", accent: "#c4a574"
    },
    kafe: {
      id: "kafe", name: "Kafé", kind: "cafe",
      x: 860, y: 690, w: 190, h: 145, doorX: 955, doorY: 845,
      wall: "#f7efe4", floor: "#e7d3b0", roof: "#6e4334", accent: "#c4785a"
    },
    bar: {
      id: "bar", name: "Bar", kind: "bar",
      x: 1120, y: 690, w: 190, h: 145, doorX: 1215, doorY: 845,
      wall: "#2c333a", floor: "#3d2a22", roof: "#1b2024", accent: "#c4a574"
    },
    museum: {
      id: "museum", name: "Museum", kind: "museum",
      x: 1360, y: 690, w: 190, h: 145, doorX: 1455, doorY: 845,
      wall: "#eef2f4", floor: "#e7e1d6", roof: "#243040", accent: "#8aa4b5"
    },
    kino: {
      id: "kino", name: "Kino", kind: "cinema",
      x: 640, y: 1000, w: 210, h: 150, doorX: 745, doorY: 1160,
      wall: "#1d2430", floor: "#2a2230", roof: "#12161c", accent: "#c4922a"
    },
    karoline: {
      id: "karoline", name: "Karolines rosa slott", kind: "castle",
      x: 410, y: 340, w: 290, h: 230, doorX: 555, doorY: 580,
      wall: "#ffe4ef", floor: "#f7c9db", roof: "#e27aa3", accent: "#c45380"
    },
    sondre: {
      id: "sondre", name: "Sondre og Johannes hus", kind: "home",
      x: 780, y: 350, w: 280, h: 220, doorX: 920, doorY: 580,
      wall: "#f3ead7", floor: "#d9c09a", roof: "#8a5a32", accent: "#6a4324"
    },
    bank: {
      id: "bank", name: "SimBanken", kind: "bank",
      x: 1280, y: 1000, w: 250, h: 180, doorX: 1405, doorY: 1190,
      wall: "#e7f6f1", floor: "#d5ebe3", roof: "#14806c", accent: "#c4922a"
    },
    nusa: {
      id: "nusa", name: "Nusas fotballhus", kind: "football",
      x: 1130, y: 340, w: 260, h: 200, doorX: 1260, doorY: 550,
      wall: "#f7f7f4", floor: "#d7b48a", roof: "#1a1d22", accent: "#ba0c2f"
    },
    brann: {
      id: "brann", name: "Brannstasjon", kind: "fire",
      x: 60, y: 340, w: 270, h: 200, doorX: 195, doorY: 550,
      wall: "#f3e6dc", floor: "#e8ddd2", roof: "#6e2a24", accent: "#c62828"
    },
    byggetomt: {
      id: "byggetomt", name: "Byggetomt / Mitt eget hus", kind: "plot",
      x: 1230, y: 60, w: 230, h: 190, doorX: 1345, doorY: 260,
      wall: "#f7f3ec", floor: "#e2c49a", roof: "#8aa4b5", accent: "#1aa38a"
    },
    sykehus: {
      id: "sykehus", name: "Sykehus", kind: "hospital",
      x: 60, y: 70, w: 250, h: 190, doorX: 185, doorY: 270,
      wall: "#f7fbfc", floor: "#f4f7f8", roof: "#d5e4ea", accent: "#c62828"
    }
  };
  const TOWNIES = [
    { id: "town-1", name: "Amina", skin: "#8d5a3c", hair: "#1c1410", outfit: "#c45c26", body: { x: 1.12, y: 0.98, z: 1.16 }, glasses: false, style: "long", x: 900, y: 980 },
    { id: "town-2", name: "Jonas", skin: "#f0d2b4", hair: "#c4a06a", outfit: "#2f4f6f", body: { x: 0.9, y: 1.04, z: 0.9 }, glasses: true, style: "short", x: 1060, y: 990 },
    { id: "town-3", name: "Noor", skin: "#6b4226", hair: "#2a1a12", outfit: "#6b4a8b", body: { x: 1.02, y: 1.0, z: 1.04 }, glasses: false, style: "bun", x: 430, y: 1290 },
    { id: "town-4", name: "Emil", skin: "#e7c2a0", hair: "#3d2a1c", outfit: "#1f6b4a", body: { x: 1.08, y: 1.06, z: 1.02 }, glasses: true, style: "cap", x: 1670, y: 820 },
    { id: "designer", name: "Designer", skin: "#d7a57a", hair: "#1a1a1a", outfit: "#111318", body: { x: 0.96, y: 1.02, z: 0.94 }, glasses: true, hat: true, guitar: true, style: "short", x: 980, y: 1000 }
  ];
  const FIREFIGHTER = { id: "brannmann", name: "Brannmann", skin: "#e0b089", hair: "#3d2a1c", outfit: "#c62828", body: { x: 1.04, y: 1.04, z: 1.02 }, glasses: false, hat: true, style: "short", x: 195, y: 575 };
  const WARDROBE = [
    { id: "hverdag", name: "Hverdag" },
    { id: "kjole", name: "Fin kjole" },
    { id: "galla", name: "Fest/Galla" },
    { id: "trening", name: "Trening" },
    { id: "jobb", name: "Jobbuniform" },
    { id: "strand", name: "Strand/Sommer" }
  ];
  const WARDROBE_COLORS = ["#1aa38a", "#e27aa3", "#3a5f9a", "#c4922a", "#6b4a8b", "#d4784a", "#111318", "#f4f1ea", "#c62828", "#f0d36a"];
  const VENUE_FOLK = [
    { id: "cafe-live", name: "Live", skin: "#f0d2b4", hair: "#c4a06a", outfit: "#e27aa3", style: "long", venue: "kafe", ix: 156, iy: 404, ox: 900, oy: 870, seat: true },
    { id: "cafe-mats", name: "Mats", skin: "#e7c2a0", hair: "#3d2a1c", outfit: "#3a5f9a", style: "short", venue: "kafe", ix: 475, iy: 432, ox: 1010, oy: 870, seat: true },
    { id: "cafe-nora", name: "Nora", skin: "#8d5a3c", hair: "#1c1410", outfit: "#c45c26", style: "bun", venue: "kafe", ix: 326, iy: 565, ox: 880, oy: 890, seat: true },
    { id: "cafe-eli", name: "Eli", skin: "#d7a57a", hair: "#2a1a12", outfit: "#1f6b4a", style: "long", venue: "kafe", ix: 250, iy: 507, ox: 1030, oy: 890, seat: true },
    { id: "lege", name: "Lege", skin: "#e0b089", hair: "#2a1a12", outfit: "#f4f1ea", style: "short", venue: "sykehus", ix: 220, iy: 250, ox: 185, oy: 290 },
    { id: "sykepleier", name: "Sykepleier", skin: "#c68642", hair: "#3d2a1c", outfit: "#7eb6d9", style: "bun", venue: "sykehus", ix: 300, iy: 300, ox: 230, oy: 290 },
    { id: "pasient-1", name: "Pasient", skin: "#f0d2b4", hair: "#6a4324", outfit: "#d7e6ef", style: "short", venue: "sykehus", ix: 460, iy: 290, ox: 150, oy: 295, seat: true },
    { id: "pasient-2", name: "Ingrid", skin: "#8d5a3c", hair: "#1c1410", outfit: "#e7eef2", style: "long", venue: "sykehus", ix: 400, iy: 360, ox: 220, oy: 300, seat: true },
    { id: "brann-2", name: "Brannkvinne", skin: "#e7c2a0", hair: "#3d2a1c", outfit: "#c62828", style: "bun", venue: "brann", ix: 360, iy: 340, ox: 160, oy: 575, hat: true },
    { id: "brann-3", name: "Brannmann Per", skin: "#c68642", hair: "#1c1410", outfit: "#8a2a22", style: "short", venue: "brann", ix: 250, iy: 420, ox: 240, oy: 580, hat: true },
    { id: "leser-1", name: "Leser", skin: "#f0d2b4", hair: "#c4a06a", outfit: "#6b4a8b", style: "long", venue: "bibliotek", ix: 180, iy: 470, ox: 690, oy: 870, seat: true },
    { id: "leser-2", name: "Student", skin: "#6b4226", hair: "#2a1a12", outfit: "#2f4f6f", style: "short", venue: "bibliotek", ix: 470, iy: 475, ox: 740, oy: 870, seat: true },
    { id: "bartender", name: "Bartender", skin: "#e0b089", hair: "#1c1410", outfit: "#1b2024", style: "short", venue: "bar", ix: 320, iy: 200, ox: 1215, oy: 870 },
    { id: "bar-gjest", name: "Bargjest", skin: "#d7a57a", hair: "#3d2a1c", outfit: "#c4a574", style: "short", venue: "bar", ix: 250, iy: 280, ox: 1180, oy: 880, seat: true },
    { id: "bar-gjest-2", name: "Kaja", skin: "#f0d2b4", hair: "#6a4324", outfit: "#8a3b2a", style: "long", venue: "bar", ix: 390, iy: 280, ox: 1250, oy: 880, seat: true },
    { id: "guide", name: "Guide", skin: "#e7c2a0", hair: "#2a1a12", outfit: "#243040", style: "bun", venue: "museum", ix: 320, iy: 300, ox: 1455, oy: 870 },
    { id: "museum-1", name: "Besøkende", skin: "#8d5a3c", hair: "#1c1410", outfit: "#c45c26", style: "long", venue: "museum", ix: 220, iy: 400, ox: 1410, oy: 880 },
    { id: "museum-2", name: "Turist", skin: "#f0d2b4", hair: "#c4a06a", outfit: "#3a5f9a", style: "short", venue: "museum", ix: 430, iy: 390, ox: 1500, oy: 880 },
    { id: "kino-vert", name: "Kinovert", skin: "#c68642", hair: "#1c1410", outfit: "#c62828", style: "short", venue: "kino", ix: 540, iy: 500, ox: 745, oy: 1185 },
    { id: "kino-1", name: "Publikum", skin: "#e0b089", hair: "#3d2a1c", outfit: "#3a3344", style: "bun", venue: "kino", ix: 250, iy: 340, ox: 710, oy: 1185, seat: true },
    { id: "kino-2", name: "Filmgjest", skin: "#f0d2b4", hair: "#2a1a12", outfit: "#6b4a8b", style: "long", venue: "kino", ix: 340, iy: 400, ox: 780, oy: 1185, seat: true },
    { id: "bank-kollega", name: "Rådgiver", skin: "#e7c2a0", hair: "#3d2a1c", outfit: "#14806c", style: "short", venue: "bank", ix: 400, iy: 250, ox: 1405, oy: 1215 },
    { id: "bank-kunde", name: "Kunde", skin: "#8d5a3c", hair: "#1c1410", outfit: "#c4a574", style: "long", venue: "bank", ix: 320, iy: 430, ox: 1360, oy: 1215 }
  ];
  const CARS = [
    { id: "ev", name: "Elbil-SUV", x: 565, y: 326 },
    { id: "sport", name: "Rød sportsbil", x: 1614, y: 926 },
    { id: "hatch", name: "Kremfarget småbil", x: 1004, y: 666 },
    { id: "mercedes", name: "Mercedes elbil", x: 1168, y: 292 }
  ];
  const ROAD_LOOP = [
    { x: 62, y: 326 }, { x: 384, y: 326 }, { x: 1004, y: 326 }, { x: 1614, y: 326 },
    { x: 1614, y: 666 }, { x: 1614, y: 926 }, { x: 1614, y: 1246 }, { x: 1614, y: 1514 },
    { x: 1004, y: 1514 }, { x: 384, y: 1514 }, { x: 62, y: 1514 },
    { x: 62, y: 1246 }, { x: 62, y: 926 }, { x: 62, y: 666 }
  ];
  const CATALOG = [
    { id: "sofa", name: "Bouclé-sofa", icon: "🛋️", price: 180 },
    { id: "table", name: "Eike-sofabord", icon: "🪵", price: 90 },
    { id: "bed", name: "Nordisk seng", icon: "🛏️", price: 220 },
    { id: "dining", name: "Spisebord i eik", icon: "🍽️", price: 160 },
    { id: "lamp", name: "Gulvlampe", icon: "💡", price: 45 },
    { id: "plant", name: "Stueplante", icon: "🪴", price: 35 },
    { id: "rug", name: "Ullteppe", icon: "🟫", price: 40 },
    { id: "shelf", name: "Bokhylle", icon: "📚", price: 110 },
    { id: "tv", name: "TV-benk", icon: "📺", price: 140 },
    { id: "painting", name: "Kunstbilde", icon: "🖼️", price: 55 },
    { id: "sofa2", name: "Designer-sofa", icon: "🛋️", price: 240, cat: "mobler" },
    { id: "canopy", name: "Himmelseng", icon: "🛏️", price: 280, cat: "mobler" },
    { id: "piano", name: "Piano", icon: "🎹", price: 260, cat: "hobby" },
    { id: "easel", name: "Staffeli", icon: "🎨", price: 95, cat: "hobby" },
    { id: "island", name: "Kjøkkenøy", icon: "🍳", price: 210, cat: "mobler" },
    { id: "counter", name: "Kjøkkenbenk", icon: "🗄️", price: 150, cat: "mobler" },
    { id: "tub", name: "Badekar", icon: "🛁", price: 190, cat: "mobler" },
    { id: "wc", name: "Toalett", icon: "🚽", price: 80, cat: "mobler" },
    { id: "chair", name: "Spisestol", icon: "🪑", price: 45, cat: "mobler" },
    { id: "wall", name: "Skillevegg", icon: "🧱", price: 70, cat: "bygg" },
    { id: "hottub", name: "Jacuzzi", icon: "♨️", price: 320, cat: "vann" },
    { id: "pooltile", name: "Bassengflis", icon: "💧", price: 40, cat: "vann" },
    { id: "pond", name: "Dam", icon: "🪷", price: 90, cat: "vann" },
    { id: "pergola", name: "Pergola", icon: "🏡", price: 180, cat: "ute" },
    { id: "deck", name: "Terrasse", icon: "🪵", price: 120, cat: "ute" },
    { id: "flowerbed", name: "Blomsterbed", icon: "🌷", price: 35, cat: "ute" },
    { id: "tree", name: "Tre", icon: "🌳", price: 60, cat: "ute" },
    { id: "bbq", name: "Grill", icon: "🔥", price: 110, cat: "ute" }
  ];
  const BUILD_TABS = [
    { id: "mobler", name: "Møbler" },
    { id: "hobby", name: "Dekor & hobby" },
    { id: "ute", name: "Ute & hage" },
    { id: "vann", name: "Vann & basseng" },
    { id: "bygg", name: "Bygg" }
  ];
  const WALL_STYLES = [
    { id: "white", name: "Nordisk hvit", color: 0xf7f3ec },
    { id: "beige", name: "Varm beige", color: 0xf0e2cc },
    { id: "sage", name: "Salvie", color: 0xd5e2d4 },
    { id: "blush", name: "Rosa", color: 0xf6d5de },
    { id: "oak", name: "Eik", color: 0xd7b48a },
    { id: "charcoal", name: "Kull", color: 0x3a4046 }
  ];
  const FLOOR_STYLES = [
    { id: "oak", name: "Lys eik", color: 0xe2c49a },
    { id: "herring", name: "Fiskebein", color: 0xc9a36a },
    { id: "marble", name: "Marmor", color: 0xe8e4dc },
    { id: "carpet", name: "Teppe", color: 0xd7c4b0 }
  ];
  const CAREER_LEVELS = ["Lærling", "Junior", "Senior", "Sjef", "Legende"];
  const CAREERS = [
    { id: "designer", name: "Designer", blurb: "Kreativt studio, antrekk og interiør", place: null, pay: [45, 75, 115, 165, 230], bubble: "✏️ Skisse" },
    { id: "nurse", name: "Sykepleier", blurb: "Jobber på Sykehuset", place: "sykehus", pay: [50, 80, 120, 175, 240], bubble: "💉 Vakt" },
    { id: "painter", name: "Maler", blurb: "Kunst og maleroppdrag", place: null, pay: [40, 70, 110, 160, 220], bubble: "🎨 Maler" },
    { id: "librarian", name: "Bibliotekar", blurb: "Jobber på Biblioteket", place: "bibliotek", pay: [42, 72, 108, 155, 215], bubble: "📚 Sorterer" },
    { id: "cook", name: "Kokk", blurb: "Kafé, bar og matlaging", place: ["kafe", "bar"], pay: [48, 78, 118, 170, 235], bubble: "🍳 Lager mat" },
    { id: "influencer", name: "Influenser", blurb: "Poster innhold og får sponsorer", place: null, pay: [38, 68, 112, 170, 250], bubble: "📱 Poster" },
    { id: "firefighter", name: "Brannmann", blurb: "Jobber på Brannstasjonen", place: "brann", pay: [55, 88, 130, 185, 255], bubble: "🚒 Utrykning" },
    { id: "banker", name: "Bankrådgiver", blurb: "Jobber i SimBanken", place: "bank", pay: [52, 84, 125, 180, 245], bubble: "🏦 Rådgir" },
    { id: "doctor", name: "Lege", blurb: "Behandler pasienter på Sykehuset", place: "sykehus", pay: [60, 95, 140, 200, 270], bubble: "🩺 Lege" },
    { id: "footballer", name: "Fotballspiller", blurb: "Trener og spiller kamper", place: null, pay: [42, 78, 120, 180, 260], bubble: "⚽ Trener" },
    { id: "musician", name: "Musiker / Gitarist", blurb: "Spiller konserter og øver", place: null, pay: [40, 72, 115, 170, 245], bubble: "🎸 Spiller" },
    { id: "barista", name: "Barista", blurb: "Lager kaffe på Kaféen", place: "kafe", pay: [44, 74, 112, 160, 220], bubble: "☕ Barista" },
    { id: "teacher", name: "Lærer", blurb: "Underviser og retter oppgaver", place: "bibliotek", pay: [48, 80, 122, 175, 240], bubble: "📘 Underviser" },
    { id: "architect", name: "Arkitekt", blurb: "Tegner hus og interiør", place: null, pay: [55, 90, 135, 190, 260], bubble: "📐 Tegner" },
    { id: "police", name: "Politibetjent", blurb: "Passer på nabolaget", place: null, pay: [54, 88, 130, 185, 250], bubble: "🚓 Patrulje" },
    { id: "founder", name: "AI-leder / Gründer", blurb: "Bygger produkter og leder team", place: null, pay: [58, 98, 150, 220, 300], bubble: "🤖 Gründer" }
  ];
  const EMOJIS = ["👋", "❤️", "😂", "🎉", "🌸", "⭐", "🏦", "🏰"];
  const QUICK_CHAT = ["Hei!", "Kom til slottet mitt!", "Skal vi i SimBanken?", "Haha 😂"];
  const REL_LABELS = [
    { min: 75, name: "Bestis" },
    { min: 50, name: "God venn" },
    { min: 25, name: "Venn" },
    { min: 0, name: "Bekjent" }
  ];
  const NPC_LINES = {
    chat: ["Hei! Så koselig å se deg.", "Hvordan går det i dag?", "Skal vi henge litt sammen?"],
    joke: ["Haha, den var god!", "Du er morsom i dag!"],
    hug: ["Åå, så godt!", "Takk for klemmen ❤️"],
    dance: ["Dette er gøy!", "Vi danser!"],
    compliment: ["Tusen takk!", "Du er snill."],
    invite: ["Jeg kommer!", "På vei hjem til deg."]
  };
  const DEFAULT_DECOR = {
    stine: [
      { id: "stine-sofa", kind: "sofa", x: 180, y: 360 },
      { id: "stine-plant", kind: "plant", x: 500, y: 250 },
      { id: "stine-lamp", kind: "lamp", x: 120, y: 240 },
      { id: "stine-rug", kind: "rug", x: 320, y: 430 }
    ],
    karoline: [
      { id: "karo-rug", kind: "rug", x: 320, y: 400 },
      { id: "karo-flowers", kind: "flowers", x: 160, y: 260 },
      { id: "karo-teddy", kind: "teddy", x: 470, y: 430 },
      { id: "karo-sofa", kind: "sofa", x: 200, y: 500 }
    ],
    sondre: [
      { id: "son-table", kind: "table", x: 320, y: 360 },
      { id: "son-sofa", kind: "sofa", x: 180, y: 460 },
      { id: "son-paint", kind: "painting", x: 500, y: 230 }
    ],
    gerd: [
      { id: "gerd-sofa", kind: "sofa", x: 180, y: 380 },
      { id: "gerd-lamp", kind: "lamp", x: 480, y: 250 },
      { id: "gerd-plant", kind: "plant", x: 140, y: 250 }
    ],
    henry: [
      { id: "henry-sofa", kind: "sofa", x: 180, y: 400 },
      { id: "henry-table", kind: "dining", x: 430, y: 470 },
      { id: "henry-plant", kind: "plant", x: 140, y: 250 },
      { id: "henry-art", kind: "painting", x: 500, y: 230 },
      { id: "henry-lamp", kind: "lamp", x: 500, y: 280 }
    ],
    bibliotek: [],
    kafe: [],
    bar: [],
    museum: [],
    kino: [],
    bank: [
      { id: "bank-table", kind: "table", x: 320, y: 340 },
      { id: "bank-plant", kind: "plant", x: 120, y: 250 }
    ],
    byggetomt: [],
    hood: []
  };

  const $ = (id) => document.getElementById(id);
  const lobby = $("lobby");
  const app = $("app");
  const canvas = $("world");
  let world3d = null;
  let previewBusy = false;
  let spawning = {};
  let drive = null;
  let cars = CARS.map((car) => Object.assign({}, car, { rot: 0 }));

  let selectedSlot = "stine";
  let selectedColor = SLOTS[0].color;
  let selectedStyle = "short";
  let player = null;
  let remotes = {};
  let houses = cloneDecor(DEFAULT_DECOR);
  let keys = {};
  let pad = { up: false, down: false, left: false, right: false };
  let target = null;
  let placing = null;
  let placingPos = { x: 320, y: 420 };
  let placeRot = 0;
  let movingId = null;
  let buyMode = false;
  let audioCtx = null;
  let muted = false;
  let cam = { x: 0, y: 0, scale: 1 };
  let lastTs = 0;
  let lastMoveSend = 0;
  let toastTimer = 0;
  let seenTx = {};
  let chat = [];
  let bubbles = [];
  let presence = [];
  let running = false;
  let loopId = 0;
  let showPad = false;
  let dpr = 1;
  let needs = { hunger: 72, energy: 80, fun: 64, social: 58, hygiene: 76 };
  let workAct = null;
  let lastMovieTitle = "";
  let actionBusy = 0;
  let npcs = {};
  let ludo = null;
  let yardDogs = [];
  let sheepBaaAt = 0;
  let sheepHerd = [
    { id: "sheep-0", name: "Sau", x: 1435, y: 600, homeX: 1435, homeY: 600, tx: 1435, ty: 600, wanderAt: 0 },
    { id: "sheep-1", name: "Sau", x: 1470, y: 612, homeX: 1470, homeY: 612, tx: 1470, ty: 612, wanderAt: 0 },
    { id: "sheep-2", name: "Sau", x: 1405, y: 608, homeX: 1405, homeY: 608, tx: 1405, ty: 608, wanderAt: 0 }
  ];
  let worldMoodAt = 0;
  let rels = {};
  let romance = {};
  let life = { status: {}, homes: {}, babies: [], preg: null, wedding: null, household: [], finishes: {} };
  let buildTab = "mobler";
  let fx = [];
  let pieTarget = null;
  let pieTab = "social";
  let pieSocial = [];
  let pieRomance = [];
  let pairAct = null;
  let sickAct = null;
  let weddingAct = null;
  let babyGender = "surprise";
  let pendingLook = null;
  let lookTarget = null;
  let townies = [];
  let weddingCrowd = [];
  let toddler = null;
  const NEED_LABELS = { hunger: "Sult", energy: "Energi", fun: "Moro", social: "Sosialt", hygiene: "Hygiene" };

  function cloneDecor(src) {
    const out = {};
    Object.keys(src).forEach((k) => {
      out[k] = src[k].map((item) => Object.assign({}, item));
    });
    return out;
  }

  function uid() {
    return "p-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  function todayStamp() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function renameEinar(value) {
    if (value === "einar") return "gerd";
    if (typeof value !== "string") return value;
    return value.replace(/einar/g, "gerd").replace(/Einar/g, "Gerd");
  }

  function migrateSave(saved) {
    if (!saved || typeof saved !== "object") return saved;
    const swapKey = (obj) => {
      if (!obj || typeof obj !== "object") return obj;
      const next = {};
      Object.keys(obj).forEach((key) => {
        next[renameEinar(key)] = obj[key];
      });
      return next;
    };
    if (saved.player) {
      if (saved.player.slot === "einar") {
        saved.player.slot = "gerd";
        if (!saved.player.name || saved.player.name === "Einar") saved.player.name = "Gerd";
      }
      if (saved.player.zone === "einar") saved.player.zone = "gerd";
    }
    if (saved.houses) {
      if (saved.houses.einar && !saved.houses.gerd) saved.houses.gerd = saved.houses.einar;
      delete saved.houses.einar;
    }
    saved.rels = swapKey(saved.rels);
    saved.romance = swapKey(saved.romance);
    if (saved.life) {
      saved.life.homes = swapKey(saved.life.homes);
      saved.life.status = swapKey(saved.life.status);
      if (saved.life.preg) {
        if (saved.life.preg.carrier === "einar") saved.life.preg.carrier = "gerd";
        if (saved.life.preg.partner === "einar") saved.life.preg.partner = "gerd";
        if (saved.life.preg.house === "einar") saved.life.preg.house = "gerd";
      }
      if (saved.life.wedding) {
        if (saved.life.wedding.a === "einar") saved.life.wedding.a = "gerd";
        if (saved.life.wedding.b === "einar") saved.life.wedding.b = "gerd";
      }
    }
    if (Array.isArray(saved.chat)) {
      saved.chat = saved.chat.map((entry) => {
        if (!entry) return entry;
        const next = Object.assign({}, entry);
        if (next.slot === "einar") next.slot = "gerd";
        if (next.name === "Einar") next.name = "Gerd";
        if (typeof next.text === "string") next.text = next.text.replace(/Einar/g, "Gerd");
        return next;
      });
    }
    return saved;
  }

  function loadSave() {
    try { return migrateSave(JSON.parse(localStorage.getItem(SAVE_KEY) || "null")); } catch (e) { return null; }
  }

  function persist() {
    if (!player) return;
    const data = {
      player: {
        id: player.id, slot: player.slot, name: player.name, color: player.color, style: player.style,
        money: player.money, loan: player.loan, lastBonus: player.lastBonus,
        careerId: player.careerId || "", careers: player.careers || {}, followers: player.followers || 0,
        wardrobe: player.wardrobe || { style: "hverdag", color: player.color },
        x: player.x, y: player.y, zone: player.zone
      },
      houses: houses,
      chat: chat.slice(-40),
      seenTx: seenTx,
      needs: needs,
      rels: rels,
      romance: romance,
      life: life
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) {}
  }

  function formatSK(n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " SK";
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  function houseById(id) { return HOUSES[id]; }

  function spawnFor(slotId) {
    if (slotId === "gjest") return { x: 980, y: 990, zone: "hood" };
    if (slotId === "sondre") {
      const house = HOUSES.sondre;
      return { x: house.doorX - 28, y: house.doorY + 42, zone: "hood" };
    }
    if (slotId === "johanne") {
      const house = HOUSES.sondre;
      return { x: house.doorX + 28, y: house.doorY + 42, zone: "hood" };
    }
    if (slotId === "sissel") {
      const house = HOUSES.henry;
      return { x: house.doorX - 28, y: house.doorY + 42, zone: "hood" };
    }
    if (slotId === "runar") {
      const house = HOUSES.henry;
      return { x: house.doorX + 28, y: house.doorY + 42, zone: "hood" };
    }
    if (slotId === "gerd" || slotId === "einar") {
      const house = HOUSES.gerd;
      return { x: house.doorX, y: house.doorY + 46, zone: "hood" };
    }
    const slot = SLOTS.find((s) => s.id === slotId) || SLOTS[0];
    const house = HOUSES[slot.house] || HOUSES.stine;
    return { x: house.doorX, y: house.doorY + 46, zone: "hood" };
  }

  function slotLabel(slot) {
    if (!slot) return "";
    if (slot.id === "gjest") return "Gjest";
    return slot.role ? slot.name + " · " + slot.role : slot.name;
  }

  function occupiedSlots() {
    const taken = {};
    presence.forEach((p) => {
      if (p.slot && (!player || p.id !== player.id)) taken[p.slot] = p.name || p.slot;
    });
    return taken;
  }

  function renderLobby() {
    const taken = occupiedSlots();
    $("slotGrid").innerHTML = SLOTS.map((slot) => {
      const label = slotLabel(slot);
      const busy = taken[slot.id] ? "<em>Pålogga: " + escapeHtml(taken[slot.id]) + "</em>" : "<span>" + slot.blurb + "</span>";
      return '<button type="button" class="slot-card' + (selectedSlot === slot.id ? " is-on" : "") + '" data-slot="' + slot.id + '" role="option" aria-selected="' + (selectedSlot === slot.id) + '">' +
        '<div class="slot-top"><i class="slot-avatar" style="background:' + slot.color + '">' + slot.name.charAt(0) + "</i><strong>" + label + "</strong></div>" +
        busy + "</button>";
    }).join("");
    $("colorSwatches").innerHTML = COLORS.map((c) =>
      '<button type="button" class="swatch' + (selectedColor === c ? " is-on" : "") + '" data-color="' + c + '" style="background:' + c + '" aria-label="Farge"></button>'
    ).join("");
    $("stylePicks").innerHTML = STYLES.map((s) =>
      '<button type="button" data-style="' + s.id + '" class="' + (selectedStyle === s.id ? "is-on" : "") + '">' + s.name + "</button>"
    ).join("");
    $("guestNameWrap").hidden = selectedSlot !== "gjest";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function closeSheets() {
    ["chatSheet", "reactSheet", "decorSheet", "bankSheet", "menuSheet", "familySheet", "babySheet", "talkSheet", "babyCareSheet", "placesSheet", "lookSheet", "movieSheet", "jobSheet", "wardrobeSheet", "folkSheet"].forEach((id) => { $(id).hidden = true; });
    if ($("pieMenu")) $("pieMenu").hidden = true;
  }

  function openSheet(id) {
    closeSheets();
    $(id).hidden = false;
  }

  function setLive(connected, text, count) {
    const pill = $("livePill");
    pill.classList.toggle("is-live", !!connected);
    pill.classList.toggle("is-off", !connected);
    const n = typeof count === "number" ? count : Math.max(1, presence.length || 1);
    $("liveText").textContent = connected ? ("Live · " + n + " pålogga") : (text || "Frakoblet · lokalt");
  }

  function liveBySlot(slot) {
    return presence.find((p) => p.slot === slot && (!player || p.id !== player.id));
  }

  function isGhostGuest(person) {
    if (!person || person.slot !== "gjest") return false;
    if (player && player.slot === "gjest") return false;
    return !(person.live && !person.npc && FamilieNet.isConnected());
  }

  function familyPeople() {
    return SLOTS.map((slot) => {
      if (player && player.slot === slot.id) return Object.assign({}, player, { live: false, self: true });
      const live = liveBySlot(slot.id);
      if (live) {
        const remote = remotes[live.id] || live;
        return Object.assign({}, remote, live, { live: FamilieNet.isConnected(), npc: false });
      }
      return npcs[slot.id] || null;
    }).filter((person) => person && !isGhostGuest(person));
  }

  function renderOnline() {
    if (!$("onlineRow")) return;
    const chips = familyPeople().map((p) => {
      const live = p.live && !p.npc && !p.self ? '<b class="live-tag">LIVE</b>' : "";
      return '<button type="button" class="online-chip' + (p.npc ? " is-npc" : "") + '" data-goto="' + escapeHtml(p.slot || p.id) + '"><i style="background:' + (p.color || "#1aa38a") + '"></i>' + escapeHtml(p.name || "Spiller") + live + "</button>";
    });
    if (ludo) chips.push('<button type="button" class="online-chip is-npc" data-goto="ludo"><i style="background:#8a5a32"></i>Ludo 🐶</button>');
    yardDogs.forEach((dog) => {
      chips.push('<button type="button" class="online-chip is-npc" data-goto="' + dog.id + '"><i style="background:' + (dog.kind === "pug" ? "#d7b48a" : "#8a4b2a") + '"></i>' + escapeHtml(dog.name) + "</button>");
    });
    (life.babies || []).forEach((baby) => {
      chips.push('<button type="button" class="online-chip is-npc" data-goto="' + baby.id + '"><i style="background:' + (baby.color || "#e27aa3") + '"></i>' + escapeHtml(baby.name) + " · " + stageLabel(baby.stage) + "</button>");
    });
    $("onlineRow").innerHTML = chips.join("");
  }

  function updateHud() {
    if (!player) return;
    const slot = SLOTS.find((s) => s.id === player.slot);
    $("playerName").textContent = player.name;
    $("zoneLabel").textContent = player.zone === "hood" ? "Nabolaget" : (houseById(player.zone) || {}).name || "Inne";
    renderPregHud();
    $("moneyLabel").textContent = formatSK(player.money);
    $("bankBalance").textContent = formatSK(player.money);
    if ($("menuJobLine")) $("menuJobLine").textContent = jobTitleLine();
    $("loanNote").textContent = player.loan > 0 ? ("Mini-lån: " + formatSK(player.loan) + " å betale tilbake.") : "Ingen mini-lån akkurat nå.";
    $("btnExit").hidden = player.zone === "hood" || !!drive;
    $("btnCar").hidden = player.zone !== "hood" || !!drive;
    $("btnDecor").hidden = !!drive;
    $("btnJob").hidden = !!drive;
    $("btnWardrobeDock").hidden = !!drive;
    $("btnPark").hidden = !drive;
    $("btnHorn").hidden = !drive;
    document.querySelector(".dock").classList.toggle("has-exit", player.zone !== "hood" && !drive);
    document.querySelector(".dock").classList.toggle("has-drive", !!drive);
    if ($("hint")) $("hint").hidden = true;
    fillTransferTargets();
  }

  function fillTransferTargets() {
    const sel = $("xferTo");
    const opts = SLOTS.filter((s) => !player || s.id !== player.slot).map((s) => {
      const online = presence.find((p) => p.slot === s.id);
      const label = (s.id === "gjest" ? "Gjest" : s.name) + (online ? " · pålogga" : "");
      return '<option value="' + s.id + '">' + label + "</option>";
    });
    sel.innerHTML = opts.join("");
  }

  function resize() {
    if (world3d) world3d.resize();
  }

  function viewSize() {
    return { w: canvas.clientWidth, h: canvas.clientHeight };
  }

  function worldSize() {
    return player && player.zone !== "hood" ? ROOM : WORLD;
  }

  function updateCamera() {
    if (!player) return;
    const view = viewSize();
    const world = worldSize();
    const fit = Math.min(view.w / world.w, view.h / world.h);
    if (player.zone !== "hood") {
      cam.scale = fit;
      cam.x = (world.w - view.w / cam.scale) / 2;
      cam.y = (world.h - view.h / cam.scale) / 2;
      return;
    }
    cam.scale = Math.max(fit, Math.min(view.w / 560, view.h / 460));
    cam.x = player.x - view.w / (2 * cam.scale);
    cam.y = player.y - view.h / (2 * cam.scale);
    const maxX = Math.max(0, world.w - view.w / cam.scale);
    const maxY = Math.max(0, world.h - view.h / cam.scale);
    cam.x = Math.max(0, Math.min(maxX, cam.x));
    cam.y = Math.max(0, Math.min(maxY, cam.y));
    if (world.w * cam.scale < view.w) cam.x = (world.w - view.w / cam.scale) / 2;
    if (world.h * cam.scale < view.h) cam.y = (world.h - view.h / cam.scale) / 2;
  }

  function screenToWorld(sx, sy) {
    if (!world3d) return { x: 1000, y: 780 };
    const rect = canvas.getBoundingClientRect();
    return world3d.hitGround(rect.left + sx, rect.top + sy) || { x: player ? player.x : 500, y: player ? player.y : 390 };
  }

  function worldToScreen(x, y) {
    if (!world3d) return { x: 0, y: 0 };
    return world3d.project(x, y, player ? player.zone : "hood");
  }

  function blockedHood(x, y) {
    if (x < 24 || y < 24 || x > WORLD.w - 24 || y > WORLD.h - 24) return true;
    if (Math.hypot(x - FOUNTAIN.x, y - FOUNTAIN.y) < 62) return true;
    if (Math.hypot((x - POOL.x) / 52, (y - POOL.y) / 36) < 1) return true;
    if (x > 1738 && !(x > 1688 && x < 1900 && y > 720 && y < 800)) return true;
    if (Math.hypot((x - 430) / 78, (y - 1340) / 52) < 1 && !(x > 400 && x < 460 && y > 1288 && y < 1392)) return true;

    return Object.keys(HOUSES).some((id) => {
      const h = HOUSES[id];
      const inside = x > h.x + 8 && x < h.x + h.w - 8 && y > h.y + 8 && y < h.y + h.h - 8;
      const door = Math.hypot(x - h.doorX, y - h.doorY) < 28;
      return inside && !door;
    });
  }

  function blockedRoom(x, y) {
    if (x < 46 || y < 100 || x > ROOM.w - 46 || y > ROOM.h - 42) return true;
    if (player && player.zone === "bank" && x > 188 && x < 452 && y > 236 && y < 338) return true;
    if (player && player.zone === "kafe") {
      const tables = [
        { x: 214, y: 404, w: 42, h: 42 },
        { x: 417, y: 432, w: 42, h: 42 },
        { x: 326, y: 507, w: 42, h: 42 },
        { x: 308, y: 168, w: 90, h: 28 }
      ];
      if (tables.some((b) => Math.abs(x - b.x) < b.w && Math.abs(y - b.y) < b.h)) return true;
    }
    if (player && ["stine", "gerd", "einar", "karoline", "sondre", "nusa", "henry"].indexOf(player.zone) >= 0) {
      const blocks = [
        { x: 173, y: 382, w: 72, h: 38 },
        { x: 479, y: 182, w: 72, h: 82 },
        { x: 173, y: 244, w: 42, h: 24 },
        { x: 26, y: 101, w: 30, h: 30 },
        { x: 142, y: 98, w: 82, h: 30 },
        { x: 404, y: 476, w: 58, h: 40 },
        { x: 592, y: 538, w: 42, h: 42 },
        { x: 511, y: 507, w: 28, h: 30 },
        { x: 17, y: 201, w: 22, h: 22 },
        { x: 614, y: 338, w: 22, h: 22 }
      ];
      if (blocks.some((b) => Math.abs(x - b.x) < b.w && Math.abs(y - b.y) < b.h)) return true;
    }
    return false;
  }

  function keepOutOfFountain(person) {
    if (!person || (person.zone && person.zone !== "hood")) return;
    const dx = person.x - FOUNTAIN.x;
    const dy = person.y - FOUNTAIN.y;
    const d = Math.hypot(dx, dy);
    if (d >= 62) return;
    const push = 64 / (d || 1);
    person.x = FOUNTAIN.x + (d ? dx * push : 0);
    person.y = FOUNTAIN.y + (d ? dy * push : 64);
  }

  function blocked(x, y) {
    return player.zone === "hood" ? blockedHood(x, y) : blockedRoom(x, y);
  }

  function tryMove(nx, ny) {
    if (!blocked(nx, player.y)) player.x = nx;
    if (!blocked(player.x, ny)) player.y = ny;
  }

  function freeSpot(x, y) {
    if (!blocked(x, y)) return { x: x, y: y };
    for (let r = 12; r <= 96; r += 12) {
      for (let a = 0; a < 12; a++) {
        const nx = x + Math.cos(a / 12 * Math.PI * 2) * r;
        const ny = y + Math.sin(a / 12 * Math.PI * 2) * r;
        if (!blocked(nx, ny)) return { x: nx, y: ny };
      }
    }
    return { x: 320, y: 500 };
  }

  function nearestDoor() {
    if (!player || player.zone !== "hood") return null;
    let best = null;
    let bestD = 64;
    Object.keys(HOUSES).forEach((id) => {
      const h = HOUSES[id];
      const d = Math.hypot(player.x - h.doorX, player.y - h.doorY);
      if (d < bestD) { bestD = d; best = h; }
    });
    return best;
  }

  function nearArve() {
    return player && player.zone === "bank" && Math.hypot(player.x - 320, player.y - 230) < 90;
  }

  function enterHouse(id) {
    const house = HOUSES[id];
    if (!house || !player) return;
    player.zone = id;
    const spawn = freeSpot(320, id === "kafe" ? 590 : 500);
    player.x = spawn.x;
    player.y = spawn.y;
    target = null;
    updateHud();
    persist();
    broadcastMove(true);
    if (world3d) {
      applyBuildLook();
      world3d.setZone(id, house.kind, houses[id]);
      world3d.spawnPerson({ id: player.id, model: modelFor(player.slot, player.style), tint: player.color, look: lookFor(player.slot), scale: scaleFor(player.slot), x: player.x, y: player.y, zone: id });
      if (id === "bank") world3d.spawnPerson({ id: "arve", model: "jonas", tint: "#243040", x: 250, y: 470, zone: "bank" });
      if (id === "kino" && lastMovieTitle && world3d.showMovie) world3d.showMovie(lastMovieTitle);
    }
    placeFamilyHomes(id);
    toast("Du er inne i " + house.name);
    if (id === "bank") {
      addBubble("arve", "Hei! Jeg er Arve. Velkommen til SimBanken.", 320, 210);
      $("arveLine").textContent = "Hei! Jeg er Arve. Velkommen til SimBanken.";
    }
    placeLudo(id);
    placeYardDogs(id);
    syncNursery(id);
  }

  function exitHouse() {
    if (!player || player.zone === "hood") return;
    const house = HOUSES[player.zone];
    player.zone = "hood";
    player.x = house.doorX;
    player.y = house.doorY + 46;
    target = null;
    placing = null;
    $("placePill").hidden = true;
    updateHud();
    persist();
    broadcastMove(true);
    if (world3d) {
      world3d.setZone("hood");
      if (world3d.syncOutdoor) world3d.syncOutdoor(houses.hood || []);
      world3d.spawnPerson({ id: player.id, model: modelFor(player.slot, player.style), tint: player.color, look: lookFor(player.slot), scale: scaleFor(player.slot), x: player.x, y: player.y, zone: "hood" });
    }
    placeFamilyHomes("hood");
    placeLudo("hood");
    placeYardDogs("hood");
    syncNursery("hood");
  }

  function addBubble(ownerId, text, x, y) {
    bubbles.push({ ownerId: ownerId, text: text, x: x, y: y, until: performance.now() + 5000 });
  }

  function addFx(ownerId, text) {
    fx.push({ ownerId: ownerId, text: text, until: performance.now() + 1600 });
  }

  function relKey(a, b) {
    return [a, b].sort().join("|");
  }

  function relValue(slot) {
    if (!player || !slot) return 12;
    return Math.max(0, Math.min(100, rels[relKey(player.slot, slot)] || 12));
  }

  function relName(value) {
    return (REL_LABELS.find((r) => value >= r.min) || REL_LABELS[REL_LABELS.length - 1]).name;
  }

  function bumpRel(slot, amount) {
    if (!player || !slot || slot === player.slot) return relValue(slot);
    const key = relKey(player.slot, slot);
    rels[key] = Math.max(0, Math.min(100, (rels[key] || 12) + amount));
    FamilieNet.send("rel", { key: key, value: rels[key], from: player.slot, to: slot });
    persist();
    return rels[key];
  }

  function findPerson(idOrSlot) {
    if (idOrSlot === "ludo") return ludo;
    const yard = yardDogs.find((d) => d.id === idOrSlot);
    if (yard) return yard;
    const kid = (life.babies || []).find((b) => b.id === idOrSlot);
    if (kid) return Object.assign({ slot: kid.id, child: true }, kid);
    return familyPeople().find((p) => p.id === idOrSlot || p.slot === idOrSlot) || townFolk().find((p) => p.id === idOrSlot) || (idOrSlot === "arve" ? { id: "arve", slot: "arve", name: "Arve", x: 250, y: 470, zone: "bank" } : null);
  }

  function setAction(who, clip, ms) {
    if (!who) return;
    who.action = clip;
    who.actionUntil = performance.now() + (ms || 2200);
  }

  function npcReply(npc, kind) {
    if (!npc) return;
    const lines = NPC_LINES[kind] || NPC_LINES.chat;
    const line = lines[Math.floor(Math.random() * lines.length)];
    addBubble(npc.id, line, npc.x, npc.y);
  }

  function pushChat(entry) {
    chat.push(entry);
    if (chat.length > 50) chat = chat.slice(-50);
    renderChat();
  }

  function renderChat() {
    $("chatLog").innerHTML = chat.map((m) =>
      '<div class="chat-line"><strong>' + escapeHtml(m.name) + ":</strong> " + escapeHtml(m.text) + "</div>"
    ).join("") || '<p class="sheet-lead">Ingen meldinger ennå. Si hei!</p>';
    $("chatLog").scrollTop = $("chatLog").scrollHeight;
  }

  function catalogCat(item) {
    if (item.cat) return item.cat;
    if (item.id === "plant" || item.id === "painting" || item.id === "lamp" || item.id === "rug" || item.id === "shelf") return "hobby";
    return "mobler";
  }

  function renderCatalog() {
    $("decorLead").textContent = "Kjøp, plasser, flytt, roter og selg. Fungerer inne og ute.";
    if ($("buildTabs")) {
      $("buildTabs").innerHTML = BUILD_TABS.map((tab) => '<button type="button" data-tab="' + tab.id + '"' + (buildTab === tab.id ? ' class="is-on"' : "") + ">" + tab.name + "</button>").join("");
    }
    const finish = currentFinish();
    if ($("wallStyles")) $("wallStyles").innerHTML = WALL_STYLES.map((style) => '<button type="button" data-wall="' + style.id + '"' + (finish.wall === style.id ? ' class="is-on"' : "") + ">" + style.name + "</button>").join("");
    if ($("floorStyles")) $("floorStyles").innerHTML = FLOOR_STYLES.map((style) => '<button type="button" data-floor="' + style.id + '"' + (finish.floor === style.id ? ' class="is-on"' : "") + ">" + style.name + "</button>").join("");
    if ($("btnEmptyRoom")) $("btnEmptyRoom").hidden = !(player && player.zone === "byggetomt");
    $("catalog").innerHTML = CATALOG.filter((item) => catalogCat(item) === buildTab).map((item) =>
      '<button type="button" data-kind="' + item.id + '"><b>' + item.icon + " " + item.name + "</b><span>" + item.price + " SK</span></button>"
    ).join("");
  }

  function currentFinish() {
    const zone = player && player.zone !== "hood" ? player.zone : "byggetomt";
    life.finishes = life.finishes || {};
    if (!life.finishes[zone]) life.finishes[zone] = { wall: "white", floor: "oak" };
    return life.finishes[zone];
  }

  function applyBuildLook() {
    if (!world3d || !player) return;
    const saved = player.zone !== "hood" && life.finishes && life.finishes[player.zone];
    if (!saved) {
      world3d.buildFinish = null;
      return;
    }
    const wall = WALL_STYLES.find((s) => s.id === saved.wall) || WALL_STYLES[0];
    const floor = FLOOR_STYLES.find((s) => s.id === saved.floor) || FLOOR_STYLES[0];
    world3d.buildFinish = { wall: wall.color, floor: floor.color };
  }

  function setFinish(kind, id) {
    if (!player || player.zone === "hood") {
      toast("Gå inn for å velge vegg og gulv");
      return;
    }
    const finish = currentFinish();
    finish[kind] = id;
    persist();
    refreshRoom();
    renderCatalog();
    toast(kind === "wall" ? "Veggene er malt" : "Gulvet er lagt");
  }

  function emptyRoom() {
    if (!player || player.zone !== "byggetomt") {
      toast("Tøm rommet gjelder byggetomta");
      return;
    }
    houses.byggetomt = [];
    persist();
    refreshRoom();
    toast("Rommet er tomt. Bygg drømmehuset ditt!");
  }

  function refreshRoom() {
    if (!world3d || !player) return;
    applyBuildLook();
    if (player.zone === "hood") {
      world3d.setZone("hood");
      if (world3d.syncOutdoor) world3d.syncOutdoor(houses.hood || []);
    } else {
      world3d.setZone(player.zone, (houseById(player.zone) || {}).kind, houses[player.zone] || []);
    }
  }

  function catalogItem(kind) {
    return CATALOG.find((item) => item.id === kind) || { price: 40, name: kind };
  }

  function snapPlace(n) {
    return Math.round(n / 20) * 20;
  }

  function refreshGhost() {
    if (!world3d || !placing || !player) return;
    world3d.setGhost(placing, placingPos.x, placingPos.y, placeRot);
  }

  function startPlacing(kind, x, y, rot, id) {
    placing = kind;
    movingId = id || null;
    placeRot = rot || 0;
    placingPos = { x: snapPlace(x || 320), y: snapPlace(y || 420) };
    const item = catalogItem(kind);
    $("placeText").textContent = (movingId ? "Flytt " : "Plasser ") + item.name;
    $("btnConfirmPlace").textContent = movingId ? "Flytt" : ("Plasser (" + item.price + " SK)");
    $("placePill").hidden = false;
    refreshGhost();
  }

  function cancelPlacing() {
    placing = null;
    movingId = null;
    $("placePill").hidden = true;
    if (world3d) world3d.clearGhost();
  }

  function placeItem(kind, x, y) {
    if (!player) return;
    const item = catalogItem(kind);
    const zone = player.zone === "hood" ? "hood" : player.zone;
    const list = houses[zone] || (houses[zone] = []);
    if (movingId) {
      const found = list.find((entry) => entry.id === movingId);
      if (found) {
        found.x = x;
        found.y = y;
        found.rot = placeRot;
      }
    } else {
      if (player.money < item.price) { toast("Ikke nok SimKroner"); return; }
      player.money -= item.price;
      list.push({ id: player.id + "-" + Date.now(), kind: kind, x: x, y: y, rot: placeRot, t: Date.now() });
      updateHud();
      sfx("coin");
    }
    const moved = !!movingId;
    cancelPlacing();
    persist();
    FamilieNet.send("decor", { house: player.zone, items: list, t: Date.now() });
    refreshRoom();
    toast(moved ? "Møbelet er flyttet" : ("Kjøpte " + item.name));
    sfx("tap");
  }

  function applyDecor(house, items) {
    if (!house || !Array.isArray(items)) return;
    houses[house] = items.map((item) => Object.assign({}, item));
    persist();
    if (player && player.zone === house && world3d) {
      world3d.setZone(house, (houseById(house) || {}).kind, houses[house]);
    }
  }

  function snapshot() {
    return { houses: houses, t: Date.now(), from: player && player.id };
  }

  function mergeSnapshot(data) {
    if (!data || !data.houses) return;
    Object.keys(data.houses).forEach((id) => {
      const incoming = data.houses[id] || [];
      const local = houses[id] || [];
      if (incoming.length >= local.length) houses[id] = incoming.map((item) => Object.assign({}, item));
    });
    persist();
  }

  function selfPresence() {
    return {
      id: player.id,
      slot: player.slot,
      name: player.name,
      color: player.color,
      style: player.style,
      zone: player.zone,
      x: Math.round(player.x),
      y: Math.round(player.y)
    };
  }

  function broadcastMove(force) {
    if (!player) return;
    const now = performance.now();
    if (!force && now - lastMoveSend < 80) return;
    lastMoveSend = now;
    FamilieNet.track(selfPresence(), force);
    FamilieNet.send("move", selfPresence());
  }

  function drawRoundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawHood() {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD.h);
    g.addColorStop(0, "#b7e0c4");
    g.addColorStop(1, "#8ec9a4");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);

    ctx.fillStyle = "#e6d3ae";
    drawRoundRect(468, 36, 64, 708, 28); ctx.fill();
    drawRoundRect(36, 356, 928, 60, 28); ctx.fill();
    ctx.fillStyle = "#f3e6c8";
    drawRoundRect(478, 46, 44, 688, 20); ctx.fill();
    drawRoundRect(46, 366, 908, 40, 20); ctx.fill();

    ctx.fillStyle = "#6aa9c9";
    ctx.beginPath();
    ctx.ellipse(500, 388, 58, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8ecae6";
    ctx.beginPath();
    ctx.ellipse(500, 388, 42, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d7f1fb";
    ctx.beginPath();
    ctx.ellipse(500, 384, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(490, 376, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#c4922a";
    ctx.beginPath();
    ctx.arc(500, 388, 6, 0, Math.PI * 2);
    ctx.fill();

    drawTree(48, 340);
    drawTree(940, 330);
    drawTree(430, 78);
    drawTree(560, 720);
    drawHedge(330, 300);
    drawHedge(640, 300);
    drawFlower(430, 330, "#f2a0c0");
    drawFlower(560, 430, "#f0d36a");
    drawFlower(450, 450, "#ffffff");
    drawFlower(548, 338, "#e27aa3");
    drawFlower(412, 428, "#fff4c2");

    Object.keys(HOUSES).forEach((id) => drawBuilding(HOUSES[id]));
  }

  function drawTree(x, y) {
    ctx.fillStyle = "rgba(29,51,64,0.12)";
    ctx.beginPath();
    ctx.ellipse(x, y + 24, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(x - 5, y, 10, 24);
    ctx.fillStyle = "#2f8f5b";
    ctx.beginPath();
    ctx.arc(x, y - 8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3dcc6e";
    ctx.beginPath();
    ctx.arc(x - 10, y - 2, 13, 0, Math.PI * 2);
    ctx.arc(x + 11, y - 4, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHedge(x, y) {
    ctx.fillStyle = "#3d8f62";
    drawRoundRect(x, y, 54, 16, 8); ctx.fill();
    ctx.fillStyle = "#57b57a";
    drawRoundRect(x + 4, y + 3, 20, 8, 4); ctx.fill();
  }

  function drawFlower(x, y, color) {
    ctx.fillStyle = "#3d8f62";
    ctx.fillRect(x - 1, y, 2, 8);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6e27a";
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWindow(x, y) {
    ctx.fillStyle = "#d7f1fb";
    drawRoundRect(x, y, 38, 32, 6); ctx.fill();
    ctx.strokeStyle = "rgba(29,51,64,0.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 18, y + 2, 1, 28);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(x + 4, y + 4, 10, 8);
  }

  function drawBuilding(h) {
    ctx.fillStyle = "rgba(29,51,64,0.14)";
    drawRoundRect(h.x + 10, h.y + 16, h.w, h.h, 18);
    ctx.fill();

    ctx.fillStyle = h.kind === "castle" ? "#f8d5e4" : "#d7ead0";
    drawRoundRect(h.x - 10, h.y + h.h - 18, h.w + 20, 28, 12); ctx.fill();

    if (h.kind === "castle") {
      ctx.fillStyle = "#f4b6cf";
      ctx.fillRect(h.x + 16, h.y - 34, 40, 86);
      ctx.fillRect(h.x + h.w - 56, h.y - 34, 40, 86);
      ctx.fillStyle = h.roof;
      ctx.beginPath();
      ctx.moveTo(h.x + 12, h.y - 34);
      ctx.lineTo(h.x + 36, h.y - 68);
      ctx.lineTo(h.x + 60, h.y - 34);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(h.x + h.w - 60, h.y - 34);
      ctx.lineTo(h.x + h.w - 36, h.y - 68);
      ctx.lineTo(h.x + h.w - 12, h.y - 34);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(h.x + 34, h.y - 78, 3, 16);
      ctx.fillStyle = "#e27aa3";
      ctx.beginPath();
      ctx.moveTo(h.x + 37, h.y - 78);
      ctx.lineTo(h.x + 52, h.y - 72);
      ctx.lineTo(h.x + 37, h.y - 66);
      ctx.fill();
    } else if (h.kind !== "bank") {
      ctx.fillStyle = "#b08968";
      ctx.fillRect(h.x + h.w - 52, h.y - 6, 16, 28);
    }

    ctx.fillStyle = h.wall;
    drawRoundRect(h.x, h.y + 28, h.w, h.h - 28, 16);
    ctx.fill();
    ctx.fillStyle = h.roof;
    ctx.beginPath();
    ctx.moveTo(h.x - 10, h.y + 42);
    ctx.lineTo(h.x + h.w / 2, h.y - 10);
    ctx.lineTo(h.x + h.w + 10, h.y + 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.moveTo(h.x + h.w / 2, h.y - 10);
    ctx.lineTo(h.x + h.w + 10, h.y + 42);
    ctx.lineTo(h.x + h.w / 2, h.y + 42);
    ctx.fill();

    drawWindow(h.x + 26, h.y + 78);
    drawWindow(h.x + h.w - 64, h.y + 78);
    ctx.fillStyle = h.accent;
    drawRoundRect(h.doorX - 18, h.y + h.h - 56, 36, 56, 8); ctx.fill();
    ctx.fillStyle = "#f6e27a";
    ctx.beginPath();
    ctx.arc(h.doorX + 10, h.y + h.h - 28, 2.4, 0, Math.PI * 2);
    ctx.fill();

    if (h.kind === "bank") {
      ctx.fillStyle = "#c4922a";
      ctx.fillRect(h.x + 18, h.y + 54, h.w - 36, 10);
      ctx.fillStyle = "#fff";
      ctx.font = "700 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SIMBANKEN", h.x + h.w / 2, h.y + 84);
      ctx.fillStyle = "#efe6c8";
      ctx.fillRect(h.x + 22, h.y + h.h - 70, 12, 42);
      ctx.fillRect(h.x + h.w - 34, h.y + h.h - 70, 12, 42);
    }

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    const label = h.name;
    ctx.font = "700 15px sans-serif";
    const tw = ctx.measureText(label).width;
    drawRoundRect(h.x + h.w / 2 - tw / 2 - 10, h.y - (h.kind === "castle" ? 92 : 36), tw + 20, 24, 12);
    ctx.fill();
    ctx.fillStyle = "#1d3340";
    ctx.textAlign = "center";
    ctx.fillText(label, h.x + h.w / 2, h.y - (h.kind === "castle" ? 75 : 19));
  }

  function drawRoom() {
    const house = houseById(player.zone);
    ctx.fillStyle = house.kind === "castle" ? "#f7d0e0" : house.floor;
    ctx.fillRect(0, 0, ROOM.w, ROOM.h);
    ctx.fillStyle = house.wall;
    ctx.fillRect(0, 0, ROOM.w, 92);
    ctx.fillStyle = house.accent;
    ctx.fillRect(0, 88, ROOM.w, 8);
    drawWindow(70, 28);
    drawWindow(ROOM.w - 110, 28);
    if (house.kind === "castle") {
      ctx.fillStyle = "#e27aa3";
      ctx.beginPath();
      ctx.moveTo(300, 24); ctx.lineTo(320, 48); ctx.lineTo(340, 24); ctx.lineTo(320, 18);
      ctx.fill();
    }
    ctx.fillStyle = "#1d3340";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(house.name, ROOM.w / 2, 58);

    ctx.fillStyle = "rgba(255,255,255,0.28)";
    drawRoundRect(70, 150, ROOM.w - 140, 210, 24); ctx.fill();

    ctx.fillStyle = house.accent;
    drawRoundRect(ROOM.w / 2 - 24, ROOM.h - 40, 48, 40, 8); ctx.fill();

    if (player.zone === "bank") {
      ctx.fillStyle = "#c4922a";
      drawRoundRect(210, 248, 220, 28, 8); ctx.fill();
      ctx.fillStyle = "#fff8e8";
      drawRoundRect(200, 268, 240, 54, 10); ctx.fill();
      ctx.fillStyle = "#14806c";
      ctx.font = "700 14px sans-serif";
      ctx.fillText("Skranke", 320, 300);
    }

    (houses[player.zone] || []).forEach(drawFurniture);

    if (player.zone === "bank") drawPerson({
      id: "arve", x: 320, y: 230, name: "Arve", color: "#1aa38a", style: "short"
    }, false);
  }

  function drawFurniture(item) {
    const x = item.x;
    const y = item.y;
    ctx.save();
    ctx.translate(x, y);
    if (item.kind === "sofa") {
      ctx.fillStyle = "#c45c6a";
      drawRoundRect(-42, -20, 84, 40, 12); ctx.fill();
      ctx.fillStyle = "#e08a96";
      drawRoundRect(-34, -12, 30, 18, 8); ctx.fill();
      drawRoundRect(4, -12, 30, 18, 8); ctx.fill();
    } else if (item.kind === "plant") {
      ctx.fillStyle = "#8a5a32";
      drawRoundRect(-10, 6, 20, 16, 4); ctx.fill();
      ctx.fillStyle = "#2f8f5b";
      ctx.beginPath(); ctx.arc(0, -6, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3dcc6e";
      ctx.beginPath(); ctx.arc(-8, 0, 9, 0, Math.PI * 2); ctx.fill();
    } else if (item.kind === "lamp") {
      ctx.fillStyle = "#c4922a";
      ctx.fillRect(-3, -2, 6, 26);
      ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(16, -2); ctx.lineTo(10, -22); ctx.lineTo(-10, -22); ctx.fill();
    } else if (item.kind === "rug") {
      ctx.fillStyle = "rgba(226,122,163,0.55)";
      drawRoundRect(-52, -28, 104, 56, 20); ctx.fill();
    } else if (item.kind === "table") {
      ctx.fillStyle = "#8a5a32";
      drawRoundRect(-32, -18, 64, 36, 8); ctx.fill();
      ctx.fillStyle = "#c4a574";
      drawRoundRect(-24, -12, 48, 22, 6); ctx.fill();
    } else if (item.kind === "painting") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(-22, -20, 44, 34);
      ctx.strokeStyle = "#c4922a";
      ctx.lineWidth = 3;
      ctx.strokeRect(-22, -20, 44, 34);
      ctx.fillStyle = "#8ecae6";
      ctx.fillRect(-16, -14, 32, 16);
    } else if (item.kind === "flowers") {
      ctx.fillStyle = "#e27aa3";
      ctx.beginPath(); ctx.arc(-8, -4, 8, 0, Math.PI * 2); ctx.arc(8, -4, 8, 0, Math.PI * 2); ctx.arc(0, -12, 8, 0, Math.PI * 2); ctx.fill();
    } else if (item.kind === "teddy") {
      ctx.fillStyle = "#c4922a";
      ctx.beginPath(); ctx.arc(0, 2, 14, 0, Math.PI * 2); ctx.arc(-10, -12, 7, 0, Math.PI * 2); ctx.arc(10, -12, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawPerson(p, isSelf) {
    const x = p.x;
    const y = p.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(29,51,64,0.16)";
    ctx.beginPath();
    ctx.ellipse(0, 20, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d4a52";
    drawRoundRect(-9, 12, 7, 8, 2); ctx.fill();
    drawRoundRect(2, 12, 7, 8, 2); ctx.fill();
    ctx.fillStyle = p.color || "#1aa38a";
    drawRoundRect(-13, -4, 26, 22, 9); ctx.fill();
    ctx.fillRect(-18, 0, 6, 12);
    ctx.fillRect(12, 0, 6, 12);
    ctx.fillStyle = "#f3d2b3";
    ctx.beginPath(); ctx.arc(0, -16, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hairColor(p);
    if (p.style === "long") {
      ctx.beginPath(); ctx.ellipse(0, -14, 14, 16, 0, Math.PI, 0); ctx.fill();
      ctx.fillRect(-14, -16, 6, 18);
      ctx.fillRect(8, -16, 6, 18);
    } else if (p.style === "bun") {
      ctx.beginPath(); ctx.arc(0, -28, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-13, -24, 26, 10);
    } else if (p.style === "cap") {
      ctx.fillStyle = p.color || "#1aa38a";
      ctx.fillRect(-14, -26, 28, 9);
      ctx.fillRect(6, -21, 14, 4);
    } else {
      ctx.fillRect(-13, -26, 26, 12);
    }
    ctx.fillStyle = "#1d3340";
    ctx.beginPath(); ctx.arc(-4.5, -16, 1.7, 0, Math.PI * 2); ctx.arc(4.5, -16, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c47b6a";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -12, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    if (isSelf) {
      ctx.fillStyle = "#1aa38a";
      ctx.beginPath();
      ctx.moveTo(0, -50);
      ctx.lineTo(8, -38);
      ctx.lineTo(0, -26);
      ctx.lineTo(-8, -38);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "700 12px sans-serif";
    const nw = ctx.measureText(p.name || "").width;
    drawRoundRect(-nw / 2 - 6, 26, nw + 12, 16, 8); ctx.fill();
    ctx.fillStyle = "#1d3340";
    ctx.textAlign = "center";
    ctx.fillText(p.name || "", 0, 38);
    ctx.restore();
  }

  function hairColor(p) {
    if (p.id === "arve" || p.name === "Arve") return "#5b4636";
    if (p.style === "long") return "#6b3f2a";
    return "#3f2a22";
  }

  function drawBubblesDom() {
    const layer = $("bubbles");
    const tags = $("nametags");
    const fxLayer = $("fxLayer");
    const now = performance.now();
    bubbles = bubbles.filter((b) => b.until > now);
    fx = fx.filter((b) => b.until > now);
    const people = currentPeople();
    const loose = bubbles.filter((b) => !people.some((p) => p.id === b.ownerId || p.slot === b.ownerId));
    layer.innerHTML = loose.map((b) => {
      const s = worldToScreen(b.x, b.y);
      return '<div class="bubble" style="left:' + s.x + "px;top:" + (s.y - 46) + 'px">' + escapeHtml(b.text) + "</div>";
    }).join("");
    if (tags) {
      const visible = people.filter((p) => !player || p.zone === player.zone || p.id === "arve");
      const named = namedPeople(visible);
      tags.innerHTML = visible.map((p) => {
        const s = world3d ? world3d.projectPerson(p.id, p.x, p.y, player ? player.zone : "hood") : worldToScreen(p.x, p.y);
        const live = p.live && !p.self && !p.npc && FamilieNet.isConnected() ? '<span class="live-tag">LIVE</span>' : "";
        let speech = "";
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          if (b.ownerId === p.id || b.ownerId === p.slot) { speech = b.text; break; }
        }
        const bubble = speech ? '<div class="bubble">' + escapeHtml(speech) + "</div>" : "";
        const tag = named[p.id] ? '<div class="nametag">' + escapeHtml(p.name || "") + live + "</div>" : "";
        if (!bubble && !tag) return "";
        return '<div class="sim-label" style="left:' + s.x + "px;top:" + s.y + 'px">' + bubble + tag + "</div>";
      }).join("") + babyLabels() + yardLabels();
      separateNameplates();
      separateSpeechLabels();
    }
    drawHouseTags();
    if (fxLayer) {
      fxLayer.innerHTML = fx.map((b) => {
        const owner = people.find((p) => p.id === b.ownerId || p.slot === b.ownerId);
        if (!owner) return "";
        const s = worldToScreen(owner.x, owner.y);
        return '<div class="fx-badge" style="left:' + (s.x + 18) + "px;top:" + (s.y - 72) + 'px">' + escapeHtml(b.text) + "</div>";
      }).join("");
    }
  }

  function babyNeedBadge(baby) {
    if (!baby) return "";
    if ((baby.food ?? 80) < 35) return "🍼";
    if ((baby.diaper ?? 80) < 35) return "🧷";
    if ((baby.comfort ?? 80) < 35) return "😴";
    return "";
  }

  function namedPeople(people) {
    const named = {};
    if (!player) return named;
    named[player.id] = true;
    const focus = pieTarget && pieTarget.id;
    const talking = talk && (talk.id || talk.slot);
    people.forEach((p) => {
      if (p.id === focus || p.slot === focus || p.id === talking || p.slot === talking) named[p.id] = true;
    });
    people.filter((p) => p.id !== player.id).sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y)).slice(0, 2).forEach((p) => {
      if (Math.hypot(p.x - player.x, p.y - player.y) < 150) named[p.id] = true;
    });
    return named;
  }

  function babyLabels() {
    if (!world3d || !player) return "";
    return (life.babies || []).filter((baby) => (!baby.stage || baby.stage === "baby") && babyVisible(baby) && Math.hypot(baby.x - player.x, baby.y - player.y) < 160).map((baby) => {
      const s = world3d.projectAt(baby.x, baby.y, baby.zone || player.zone, 1.15);
      const badge = babyNeedBadge(baby);
      let speech = "";
      for (let i = bubbles.length - 1; i >= 0; i--) {
        if (bubbles[i].ownerId === baby.id) { speech = bubbles[i].text; break; }
      }
      return '<div class="sim-label" style="left:' + s.x + "px;top:" + s.y + 'px">' +
        (speech ? '<div class="bubble">' + escapeHtml(speech) + "</div>" : "") +
        (badge ? '<div class="care-badge">' + badge + "</div>" : "") +
        '<div class="nametag">' + escapeHtml(baby.name || "Baby") + "</div></div>";
    }).join("");
  }

  function babyVisible(baby) {
    if (!baby || !player) return false;
    if (baby.pushing) return baby.zone === player.zone;
    if (player.zone === baby.house) return true;
    return player.zone === "hood" && (baby.zone === "hood" || baby.zone === baby.house);
  }

  function separateNameplates() {
    const stacks = Array.from(document.querySelectorAll("#nametags .sim-label"));
    for (let pass = 0; pass < 10; pass++) {
      let moved = false;
      for (let i = 0; i < stacks.length; i++) {
        const a = stacks[i].querySelector(".nametag");
        if (!a) continue;
        const ar = a.getBoundingClientRect();
        for (let j = i + 1; j < stacks.length; j++) {
          const b = stacks[j].querySelector(".nametag");
          if (!b) continue;
          const br = b.getBoundingClientRect();
          const hit = !(ar.right < br.left - 2 || ar.left > br.right + 2 || ar.bottom < br.top - 2 || ar.top > br.bottom + 2);
          if (!hit) continue;
          const lower = ar.top <= br.top ? stacks[j] : stacks[i];
          const upperRect = ar.top <= br.top ? ar : br;
          const lowerRect = ar.top <= br.top ? br : ar;
          const top = parseFloat(lower.style.top) || 0;
          lower.style.top = (top + (upperRect.bottom - lowerRect.top + 4)) + "px";
          moved = true;
        }
      }
      if (!moved) break;
    }
  }

  function separateSpeechLabels() {
    const stacks = Array.from(document.querySelectorAll(".sim-label"));
    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      stacks.forEach((stack) => {
        const bubble = stack.querySelector(".bubble");
        if (!bubble) return;
        const br = bubble.getBoundingClientRect();
        stacks.forEach((other) => {
          if (other === stack) return;
          const tag = other.querySelector(".nametag");
          if (!tag) return;
          const tr = tag.getBoundingClientRect();
          const hit = !(br.right < tr.left - 2 || br.left > tr.right + 2 || br.bottom < tr.top - 2 || br.top > tr.bottom + 2);
          if (!hit) return;
          const top = parseFloat(stack.style.top) || 0;
          stack.style.top = (top - (br.bottom - tr.top + 10)) + "px";
          moved = true;
        });
      });
      if (!moved) break;
    }
  }

  function currentPeople() {
    const list = familyPeople().concat(householdKids());
    if (player && player.zone === "bank") list.push({ id: "arve", slot: "arve", name: "Arve", x: 250, y: 470, zone: "bank", style: "short", color: "#243040" });
    townFolk().forEach((folk) => list.push(folk));
    if (ludo) list.push(ludo);
    yardDogs.forEach((dog) => list.push(dog));
    list.forEach((p) => {
      if (player && p.id === player.id) p.outfit = playerOutfit();
      else if (!p.outfit && !p.pet) p.outfit = familyOutfit(p);
      if (player && p.id === player.id && drive) p.driving = true;
      p.preg = pregLevelFor(p.slot);
      p.wedding = weddingLookFor(p.slot);
      if (life.preg && life.preg.carrier === p.slot && life.preg.trimester >= 3 && !p.pose) p.pose = "preg";
    });
    return list;
  }

  function yardLabels() {
    if (!world3d || !player || player.zone !== "hood") return "";
    return sheepHerd.map((s) => {
      let speech = "";
      for (let i = bubbles.length - 1; i >= 0; i--) {
        if (bubbles[i].ownerId === s.id) { speech = bubbles[i].text; break; }
      }
      if (!speech) return "";
      const p = world3d.projectAt(s.x, s.y, "hood", 1.05);
      return '<div class="sim-label" style="left:' + p.x + "px;top:" + p.y + 'px"><div class="bubble">' + escapeHtml(speech) + "</div></div>";
    }).join("");
  }

  function drawHouseTags() {
    const layer = $("houseTags");
    if (!layer) return;
    if (!player || player.zone !== "hood" || !world3d) {
      layer.innerHTML = "";
      return;
    }
    layer.innerHTML = Object.keys(HOUSES).filter((id) => {
      const h = HOUSES[id];
      return player && Math.hypot(player.x - (h.x + h.w / 2), player.y - (h.y + h.h / 2)) < 240;
    }).map((id) => {
      const h = HOUSES[id];
      const tall = id === "karoline" ? 5.4 : id === "nusa" ? 6.2 : (id === "bibliotek" || id === "kafe" || id === "bar" || id === "museum" || id === "kino" ? 3.4 : 4.35);
      const s = world3d.projectAt(h.x + h.w / 2, h.y + 18, "hood", tall);
      return '<div class="house-tag' + (id === "sondre" ? " is-family" : "") + '" style="left:' + s.x + "px;top:" + s.y + 'px">' + escapeHtml(h.name) + "</div>";
    }).join("");
  }

  function renderNeeds() {
    const box = $("needsHud");
    if (!box) return;
    box.innerHTML = Object.keys(NEED_LABELS).map((k) => {
      const v = Math.round(needs[k]);
      const tone = v >= 60 ? "ok" : v >= 35 ? "mid" : "low";
      return '<div class="need"><span>' + NEED_LABELS[k] + '</span><i class="' + tone + '"><b style="width:' + v + '%"></b></i></div>';
    }).join("");
  }

  function render() {
    if (!player || !world3d) return;
    const people = currentPeople().filter((p) => p.zone === player.zone || p.id === player.id || p.id === "arve");
    world3d.selfId = player.id;
    people.forEach((p) => {
      if (p.pet) return;
      if (world3d && !world3d.people.has(p.id) && !spawning[p.id] && p.id !== player.id) {
        spawning[p.id] = true;
        world3d.spawnPerson({ id: p.id, model: modelFor(p.child ? "" : (p.slot || "stine"), p.style), tint: p.color, look: lookFor(p.slot), scale: p.scale || scaleFor(p.slot), x: p.x, y: p.y, zone: p.zone || player.zone, style: p.outfit || familyOutfit(p), guitar: !!p.guitar })
          .catch((err) => console.warn("spawn", err))
          .finally(() => { delete spawning[p.id]; });
      }
    });
    world3d.updatePeople(people.filter((p) => !p.pet), 0.016);
    cars.forEach((car) => { if (world3d.placeCar) world3d.placeCar(car.id, car.x, car.y, car.rot, drive && drive.id === car.id ? drive.speed : 0); });
    if (ludo && world3d) {
      if (!world3d.pet) world3d.spawnPet(ludo);
      world3d.updatePet(ludo, 0.016);
    }
    if (world3d) {
      yardDogs.forEach((dog) => {
        if (!(world3d.yardPets || []).some((p) => p.id === dog.id)) world3d.spawnYardPet(dog);
      });
      world3d.updateYardPets(yardDogs);
      if (world3d.placeSheep) world3d.placeSheep(sheepHerd);
    }
    if (world3d && toddler) {
      const toddlerKey = toddler.id + ":" + JSON.stringify(toddler.look || {});
      if (!world3d.toddler || world3d.toddler.lookKey !== toddlerKey) {
        world3d.spawnToddler(toddler);
        if (world3d.toddler) world3d.toddler.lookKey = toddlerKey;
      }
      world3d.placeToddler(toddler);
    }
    if (world3d.showCeremonyRing) {
      const wedA = life.wedding && findPerson(life.wedding.a);
      const wedB = life.wedding && findPerson(life.wedding.b);
      const ringOn = !!(wedA && wedB && (wedA.zone === player.zone || wedA.id === player.id) && (wedB.zone === player.zone || wedB.id === player.id) && Date.now() <= (life.wedding.until || 0));
      world3d.showCeremonyRing(ringOn ? (wedA.x + wedB.x) / 2 : 0, ringOn ? (wedA.y + wedB.y) / 2 : 0, player.zone, ringOn);
    }
    world3d.follow(player.x, player.y, player.zone);
    world3d.tickFountain(performance.now() / 1000);
    world3d.render();
    drawBubblesDom();
    renderNeeds();

    const door = nearestDoor();
    const pill = $("nearPill");
    if (door) {
      pill.hidden = false;
      $("nearText").textContent = door.name;
    } else if (nearArve()) {
      pill.hidden = false;
      $("nearText").textContent = "Arve i SimBanken";
      $("btnEnter").textContent = "Snakk";
    } else {
      pill.hidden = true;
      $("btnEnter").textContent = "Gå inn";
    }
  }

  function tick(ts) {
    if (!running) return;
    const myLoop = loopId;
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    if (player) {
      let dx = 0;
      let dy = 0;
      if (keys.ArrowLeft || keys.a || keys.A || pad.left) dx -= 1;
      if (keys.ArrowRight || keys.d || keys.D || pad.right) dx += 1;
      if (keys.ArrowUp || keys.w || keys.W || pad.up) dy -= 1;
      if (keys.ArrowDown || keys.s || keys.S || pad.down) dy += 1;
      if (drive) {
        tickDrive(dt, dx, dy);
      } else if (pairAct || sickAct) {
        target = null;
      } else if (dx || dy) {
        target = null;
        player.pose = null;
        const len = Math.hypot(dx, dy) || 1;
        tryMove(player.x + (dx / len) * SPEED * dt, player.y + (dy / len) * SPEED * dt);
        broadcastMove(false);
      } else if (target) {
        player.pose = null;
        const vx = target.x - player.x;
        const vy = target.y - player.y;
        const dist = Math.hypot(vx, vy);
        if (dist < 4) {
          target = null;
          const ripple = $("walkRipple");
          if (ripple) ripple.hidden = true;
          finishPendingUse();
        }
        else {
          tryMove(player.x + (vx / dist) * SPEED * dt, player.y + (vy / dist) * SPEED * dt);
          broadcastMove(false);
        }
      }
      Object.keys(remotes).forEach((id) => {
        const r = remotes[id];
        if (r.tx != null) {
          r.x += (r.tx - r.x) * 0.18;
          r.y += (r.ty - r.y) * 0.18;
        }
      });
      tickNpcs(dt);
      tickTown(dt);
      tickHousehold();
      tickWeddingCrowd(dt);
      tickWork();
      tickYoga();
      tickLudo(dt);
      tickYardDogs(dt);
      tickSheep(dt);
      tickSheepNear();
      tickWorldMood();
      tickPair(dt);
      tickPreg(dt);
      tickSick(dt);
      tickWedding();
      keepOutOfFountain(player);
      tickBabies(dt);
      tickToddler(dt);
      const pregDrain = life.preg && life.preg.trimester >= 2 && (life.preg.carrier === player.slot || life.preg.partner === player.slot) ? 1.35 : 1;
      needs.hunger = Math.max(0, needs.hunger - dt * 0.35 * pregDrain);
      needs.energy = Math.max(0, needs.energy - dt * 0.22 * pregDrain);
      needs.fun = Math.max(0, needs.fun - dt * 0.28);
      needs.social = Math.max(0, needs.social - dt * 0.2);
      needs.hygiene = Math.max(0, needs.hygiene - dt * 0.18);
      if (actionBusy > 0) actionBusy -= dt;
    }
    render();
    if ($("hint")) $("hint").hidden = true;
    if (running && myLoop === loopId) requestAnimationFrame(tick);
  }

  function applyRemoteMove(p) {
    if (!p || !p.id || (player && p.id === player.id)) return;
    const cur = remotes[p.id] || { id: p.id };
    remotes[p.id] = Object.assign(cur, p, { tx: p.x, ty: p.y, x: cur.x == null ? p.x : cur.x, y: cur.y == null ? p.y : cur.y });
  }

  function handleNetEvent(evt) {
    const payload = evt.payload || {};
    if (evt.type === "move") applyRemoteMove(payload);
    if (evt.type === "chat" && payload.text) {
      pushChat(payload);
      addBubble(payload.id, payload.text, payload.x, payload.y);
      if (talk && payload.id === talk.id) {
        talk.log.push({ name: payload.name, text: payload.text });
        renderTalk();
      }
    }
    if (evt.type === "bubble" && payload.text) addBubble(payload.id, payload.text, payload.x, payload.y);
    if (evt.type === "decor") applyDecor(payload.house, payload.items);
    if (evt.type === "sync_request" && player && payload.id !== player.id) {
      FamilieNet.send("sync_snapshot", snapshot());
    }
    if (evt.type === "sync_snapshot") mergeSnapshot(payload);
    if (evt.type === "transfer") receiveTransfer(payload);
    if (evt.type === "social") receiveSocial(payload);
    if (evt.type === "rel" && payload && payload.key) {
      rels[payload.key] = Math.max(0, Math.min(100, payload.value || 0));
      persist();
    }
    if (evt.type === "invite") receiveInvite(payload);
    if (evt.type === "romance" && payload && payload.key) {
      romance[payload.key] = Math.max(0, Math.min(100, payload.value || 0));
      persist();
    }
    if (evt.type === "life" && payload) {
      life = Object.assign({ status: {}, homes: {}, babies: [], preg: null, wedding: null }, payload);
      persist();
      renderFamily();
      renderPregHud();
      if (player) syncNursery(player.zone);
    }
    if (evt.type === "act" && payload && payload.id) {
      const who = remotes[payload.id];
      if (who) setAction(who, payload.clip, payload.ms);
      if (payload.bubble) addBubble(payload.id, payload.bubble, payload.x, payload.y);
    }
  }

  function receiveTransfer(payload) {
    if (!player || !payload || !payload.txId || seenTx[payload.txId]) return;
    seenTx[payload.txId] = 1;
    if (payload.toSlot === player.slot) {
      player.money += payload.amount;
      updateHud();
      persist();
      toast(payload.fromName + " sendte deg " + formatSK(payload.amount));
      pushChat({ name: "SimBanken", text: payload.fromName + " sendte " + formatSK(payload.amount) + " til " + player.name });
    }
  }

  function sendChat(text) {
    const clean = String(text || "").trim().slice(0, 80);
    if (!clean || !player) return;
    const msg = { id: player.id, name: player.name, text: clean, x: player.x, y: player.y, zone: player.zone };
    pushChat(msg);
    addBubble(player.id, clean, player.x, player.y);
    sfx("chat");
    needs.social = Math.min(100, needs.social + 4);
    FamilieNet.send("chat", msg);
    persist();
  }

  function sendEmoji(emoji) {
    if (!player) return;
    sendChat(emoji);
    closeSheets();
  }

  async function join() {
    const slot = SLOTS.find((s) => s.id === selectedSlot) || SLOTS[0];
    const guest = ($("guestName").value || "").trim().slice(0, 16);
    const name = slot.id === "gjest" ? (guest || "Gjest") : slot.name;
    const saved = loadSave();
    const spawn = spawnFor(slot.id);
    const reuse = saved && saved.player && saved.player.slot === slot.id;
    player = {
      id: reuse ? saved.player.id : uid(),
      slot: slot.id,
      name: name,
      color: selectedColor,
      style: selectedStyle,
      money: reuse ? saved.player.money : 400,
      loan: reuse ? saved.player.loan || 0 : 0,
      lastBonus: reuse ? saved.player.lastBonus || "" : "",
      careerId: reuse ? saved.player.careerId || "" : "",
      careers: reuse && saved.player.careers ? saved.player.careers : {},
      followers: reuse ? saved.player.followers || 0 : 0,
      wardrobe: reuse && saved.player.wardrobe ? saved.player.wardrobe : { style: "hverdag", color: selectedColor },
      x: reuse && saved.player.zone === "hood" ? saved.player.x : spawn.x,
      y: reuse && saved.player.zone === "hood" ? saved.player.y : spawn.y,
      zone: reuse ? saved.player.zone || "hood" : "hood"
    };
    if (player.zone === "hood" && blockedHood(player.x, player.y)) {
      player.x = spawn.x;
      player.y = spawn.y;
    }
    if (saved && saved.houses) {
      houses = cloneDecor(DEFAULT_DECOR);
      Object.keys(saved.houses).forEach((id) => {
        if (Array.isArray(saved.houses[id])) houses[id] = saved.houses[id].map((item) => Object.assign({}, item));
      });
    }
    if (saved && saved.chat) chat = saved.chat;
    if (saved && saved.seenTx) seenTx = saved.seenTx;
    if (saved && saved.needs) needs = Object.assign(needs, saved.needs);
    if (saved && saved.rels) rels = saved.rels;
    if (saved && saved.romance) romance = saved.romance;
    if (saved && saved.life) life = Object.assign({ status: {}, homes: {}, babies: [], preg: null, wedding: null, household: [], finishes: {} }, saved.life);
    if (!Array.isArray(life.household)) life.household = [];
    if (!life.finishes) life.finishes = {};
    lobby.hidden = true;
    app.hidden = false;
    document.body.classList.add("playing");
    if (!world3d) world3d = new FamilieWorld(canvas);
    applyBuildLook();
    world3d.setZone(player.zone, (houseById(player.zone) || {}).kind, houses[player.zone]);
    if (world3d.syncOutdoor) world3d.syncOutdoor(houses.hood || []);
    await world3d.spawnPerson({
      id: player.id,
      model: modelFor(player.slot, player.style),
      tint: player.color,
      look: lookFor(player.slot),
      scale: scaleFor(player.slot),
      x: player.x,
      y: player.y,
      zone: player.zone
    });
    if (player.zone === "bank") {
      await world3d.spawnPerson({ id: "arve", model: "jonas", tint: "#243040", x: 250, y: 470, zone: "bank" });
    }
    resize();
    updateHud();
    renderChat();
    renderCatalog();
    persist();
    await spawnFamilyNpcs();
    placeFamilyHomes(player.zone);
    spawnLudo();
    placeLudo(player.zone);
    spawnYardDogs();
    placeYardDogs(player.zone);
    syncNursery(player.zone);
    running = true;
    loopId += 1;
    lastTs = performance.now();
    requestAnimationFrame(tick);
    setLive(false, "Kobler til …", 1);
    const ok = await FamilieNet.connect(selfPresence());
    setLive(ok, ok ? "Live" : "Frakoblet · lokalt", 1);
    renderOnline();
  }

  async function leave() {
    running = false;
    loopId += 1;
    await FamilieNet.disconnect();
    player = null;
    remotes = {};
    npcs = {};
    ludo = null;
    toddler = null;
    pairAct = null;
    app.hidden = true;
    lobby.hidden = false;
    document.body.classList.remove("playing");
    closeSheets();
    renderLobby();
  }

  function bind() {
    $("slotGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slot]");
      if (!btn) return;
      selectedSlot = btn.getAttribute("data-slot");
      const slot = SLOTS.find((s) => s.id === selectedSlot);
      if (slot) {
        selectedColor = slot.color;
        if (slot.style) selectedStyle = slot.style;
      }
      renderLobby();
      refreshPreview();
    });
    $("colorSwatches").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-color]");
      if (!btn) return;
      selectedColor = btn.getAttribute("data-color");
      renderLobby();
      refreshPreview();
    });
    $("stylePicks").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-style]");
      if (!btn) return;
      selectedStyle = btn.getAttribute("data-style");
      renderLobby();
      refreshPreview();
    });
    $("pieMenu").addEventListener("click", (e) => {
      const tab = e.target.closest("[data-pie-tab]");
      if (tab) {
        pieTab = tab.getAttribute("data-pie-tab");
        renderPieActions();
        return;
      }
      const btn = e.target.closest("[data-pie]");
      if (btn) runPie(btn.getAttribute("data-pie"), btn.getAttribute("data-house"));
    });
    canvas.addEventListener("pointerdown", (e) => {
      canvas._dragged = false;
      canvas._px = { x: e.clientX, y: e.clientY };
      canvas._pointers = (canvas._pointers || 0) + 1;
      if (canvas._pointers > 1) canvas._dragged = true;
    });
    canvas.addEventListener("pointermove", (e) => {
      if (canvas._px && Math.hypot(e.clientX - canvas._px.x, e.clientY - canvas._px.y) >= 10) canvas._dragged = true;
      if (placing && player) {
        const rect = canvas.getBoundingClientRect();
        const world = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        placingPos = { x: snapPlace(world.x), y: snapPlace(world.y) };
        refreshGhost();
      }
    });
    canvas.addEventListener("pointercancel", () => { canvas._dragged = true; canvas._pointers = 0; });
    $("btnJoin").addEventListener("click", join);

    canvas.addEventListener("pointerup", (e) => {
      canvas._pointers = Math.max(0, (canvas._pointers || 1) - 1);
      if (!player || !world3d) return;
      if (canvas._dragged || (canvas._px && Math.hypot(e.clientX - canvas._px.x, e.clientY - canvas._px.y) >= 10)) {
        canvas._dragged = false;
        return;
      }
      $("pieMenu").hidden = true;
      unlockAudio();
      sfx("tap");
      const pick = world3d.hitPick(e.clientX, e.clientY);
      const rect = canvas.getBoundingClientRect();
      const world = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      if (placing) {
        placingPos = { x: snapPlace(world.x), y: snapPlace(world.y) };
        refreshGhost();
        return;
      }
      if (buyMode && pick && pick.type === "placed") {
        openPie(pick, e.clientX, e.clientY);
        return;
      }
      if (drive) {
        drive.cruise = false;
        drive.tx = world.x;
        drive.ty = world.y;
        return;
      }
      if (pick) {
        if (world3d.highlight) world3d.highlight(pick);
        if (pick.type === "shower") doNeed("shower");
        if (pick.type === "sink") doNeed("fresh");
        if (pick.type === "film") { openMovieSheet(); return; }
        openPie(pick, e.clientX, e.clientY);
        return;
      }
      target = freeSpot(world.x, world.y);
      const ripple = $("walkRipple");
      ripple.hidden = false;
      ripple.style.left = (e.clientX - rect.left) + "px";
      ripple.style.top = (e.clientY - rect.top) + "px";
      ripple.style.animation = "none";
      void ripple.offsetWidth;
      ripple.style.animation = "";
    });

    $("btnEnter").addEventListener("click", () => {
      if (nearArve()) { openSheet("bankSheet"); return; }
      const door = nearestDoor();
      if (door) enterHouse(door.id);
    });
    $("btnExit").addEventListener("click", exitHouse);
    $("btnPark").addEventListener("click", parkCar);
    $("btnHorn").addEventListener("click", honkCar);
    $("btnWardrobe").addEventListener("click", () => { renderWardrobe(); openSheet("wardrobeSheet"); });
    $("wardrobeLooks").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-look]");
      if (btn) wearOutfit(btn.getAttribute("data-look"));
    });
    $("wardrobeColors").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-color]");
      if (btn) wearOutfit(null, btn.getAttribute("data-color"));
    });
    $("btnWho").addEventListener("click", () => { renderFolk(); openSheet("folkSheet"); });
    $("btnChat").addEventListener("click", () => { renderChat(); openSheet("chatSheet"); $("chatInput").focus(); });
    $("btnWardrobeDock").addEventListener("click", () => { renderWardrobe(); openSheet("wardrobeSheet"); });
    $("btnCar").addEventListener("click", () => {
      if (!player || player.zone !== "hood") { toast("Bilene står ute i nabolaget"); return; }
      const car = cars.slice().sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
      if (car) startDrive(car.id, true);
    });
    $("quickChat").innerHTML = QUICK_CHAT.map((line) => '<button type="button" data-quick="' + escapeHtml(line) + '">' + escapeHtml(line) + "</button>").join("");
    $("quickChat").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-quick]");
      if (btn) sendChat(btn.getAttribute("data-quick"));
    });
    $("chatEmoji").innerHTML = EMOJIS.map((emo) => '<button type="button" data-chat-emo="' + emo + '">' + emo + "</button>").join("");
    $("chatEmoji").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chat-emo]");
      if (btn) sendChat(btn.getAttribute("data-chat-emo"));
    });
    $("btnReact").addEventListener("click", () => openSheet("reactSheet"));
    $("btnDecor").addEventListener("click", () => { buyMode = true; renderCatalog(); openSheet("decorSheet"); });
    $("btnSound").addEventListener("click", () => {
      unlockAudio();
      muted = !muted;
      try { localStorage.setItem("simliv-familie-mute", muted ? "1" : "0"); } catch (e) {}
      $("btnSound").textContent = muted ? "Lyd av" : "Lyd på";
      if (!muted) sfx("tap");
    });
    $("btnJob").addEventListener("click", () => { renderJobSheet(); openSheet("jobSheet"); });
    $("btnJobMenu").addEventListener("click", () => { renderJobSheet(); openSheet("jobSheet"); });
    $("jobList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-career]");
      if (btn) chooseCareer(btn.getAttribute("data-career"));
    });
    $("btnGoWork").addEventListener("click", goToWork);
    $("btnBank").addEventListener("click", () => {
      if (player.zone !== "bank") {
        toast("Gå inn i SimBanken for å snakke med Arve");
        return;
      }
      openSheet("bankSheet");
    });
    $("btnMenu").addEventListener("click", () => openSheet("menuSheet"));
    $("btnPlaces").addEventListener("click", () => { renderPlaces(); openSheet("placesSheet"); });
    $("btnPlacesMenu").addEventListener("click", () => { renderPlaces(); openSheet("placesSheet"); });
    $("placeList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-place]");
      if (btn) jumpToPlace(btn.getAttribute("data-place"));
    });
    $("btnFamily").addEventListener("click", () => { renderFamily(); openSheet("familySheet"); });
    $("btnFolk").addEventListener("click", () => { renderFolk(); openSheet("folkSheet"); });
    $("folkList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-folk]");
      if (!btn) return;
      const id = btn.getAttribute("data-id");
      const act = btn.getAttribute("data-folk");
      if (act === "find") findSim(id);
      if (act === "invite") inviteHere(id);
      if (act === "joinhome") setHousehold(id, true);
      if (act === "leavehome") setHousehold(id, false);
      renderFolk();
    });
    $("buildTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tab]");
      if (!btn) return;
      buildTab = btn.getAttribute("data-tab");
      renderCatalog();
    });
    $("wallStyles").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wall]");
      if (btn) setFinish("wall", btn.getAttribute("data-wall"));
    });
    $("floorStyles").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-floor]");
      if (btn) setFinish("floor", btn.getAttribute("data-floor"));
    });
    $("btnEmptyRoom").addEventListener("click", emptyRoom);
    $("familyList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-birthday]");
      if (btn) ageUpChild((life.babies || []).find((b) => b.id === btn.getAttribute("data-birthday")), true);
      const lookBtn = e.target.closest("[data-look]");
      if (lookBtn) openLookSheet(lookBtn.getAttribute("data-look"));
    });
    $("babyForm").addEventListener("submit", (e) => {
      e.preventDefault();
      nameBaby($("babyName").value);
    });
    $("babyGender").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-gender]");
      if (!btn) return;
      babyGender = btn.getAttribute("data-gender");
      $("babyGender").querySelectorAll("button").forEach((el) => el.classList.toggle("is-on", el === btn));
    });
    $("pregPill").addEventListener("click", advanceTrimester);
    $("btnBirth").addEventListener("click", startBirth);
    $("btnBirthLook").addEventListener("click", () => openLookSheet(null));
    $("btnBabyLook").addEventListener("click", () => openLookSheet($("babyCareSheet").dataset.baby));
    $("btnWithdraw").addEventListener("click", withdrawCash);
    $("btnLookGlasses").addEventListener("click", () => {
      pendingLook = pendingLook || defaultLook("girl");
      pendingLook.glasses = !pendingLook.glasses;
      renderLookSheet();
      applyLookLive();
    });
    $("movieList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-movie]");
      if (btn) playMovie(btn.getAttribute("data-movie"));
    });
    $("movieForm").addEventListener("submit", (e) => {
      e.preventDefault();
      playMovie($("movieTitle").value);
    });
    $("btnLookSave").addEventListener("click", () => {
      applyLookLive();
      $("lookSheet").hidden = true;
      toast("Utseendet er lagret");
    });
    $("lookSheet").addEventListener("click", (e) => {
      pendingLook = pendingLook || defaultLook("girl");
      const skin = e.target.closest("#lookSkin [data-color]");
      const hair = e.target.closest("#lookHair [data-color]");
      const outfitColor = e.target.closest("#lookOutfitColor [data-color]");
      const hairStyle = e.target.closest("[data-hair]");
      const outfit = e.target.closest("[data-outfit]");
      if (skin) pendingLook.skin = skin.getAttribute("data-color");
      if (hair) pendingLook.hairColor = hair.getAttribute("data-color");
      if (outfitColor) pendingLook.outfitColor = outfitColor.getAttribute("data-color");
      if (hairStyle) pendingLook.hairStyle = hairStyle.getAttribute("data-hair");
      if (outfit) pendingLook.outfit = outfit.getAttribute("data-outfit");
      if (skin || hair || outfitColor || hairStyle || outfit) {
        renderLookSheet();
        applyLookLive();
      }
    });
    $("babyCareSheet").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-baby]");
      if (btn) {
        const act = btn.getAttribute("data-baby");
        careBaby(act === "feed" ? "feedbaby" : act === "diaper" ? "diaper" : act === "cuddle" ? "cuddlebaby" : act === "walk" ? "walkbaby" : "growbaby", $("babyCareSheet").dataset.baby);
      }
    });
    $("talkTopics").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-topic]");
      if (btn) chooseTopic(btn.getAttribute("data-topic"));
    });
    $("talkReplies").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-reply]");
      if (btn) sayTalk(btn.getAttribute("data-reply"), btn.textContent);
    });
    $("talkForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const text = $("talkInput").value;
      $("talkInput").value = "";
      sayTalk("free", text);
    });
    $("btnCancelPlace").addEventListener("click", cancelPlacing);
    $("btnRotatePlace").addEventListener("click", () => {
      placeRot += Math.PI / 2;
      refreshGhost();
      sfx("tap");
    });
    $("btnConfirmPlace").addEventListener("click", () => {
      if (!placing) return;
      placeItem(placing, placingPos.x, placingPos.y);
    });
    $("btnLeave").addEventListener("click", leave);
    $("btnTogglePad").addEventListener("click", () => {
      showPad = !showPad;
      $("dpad").hidden = !showPad;
      $("btnTogglePad").textContent = showPad ? "Skjul tommelkontroll" : "Vis tommelkontroll";
    });

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => { $(btn.getAttribute("data-close")).hidden = true; });
    });

    $("chatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      sendChat($("chatInput").value);
      $("chatInput").value = "";
    });

    $("emojiGrid").innerHTML = EMOJIS.map((emo) => '<button type="button" data-emo="' + emo + '">' + emo + "</button>").join("");
    $("emojiGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-emo]");
      if (btn) sendEmoji(btn.getAttribute("data-emo"));
    });

    $("catalog").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-kind]");
      if (!btn || btn.disabled || !player || player.zone === "hood") return;
      startPlacing(btn.getAttribute("data-kind"), player.x, player.y + 40, 0, null);
      $("decorSheet").hidden = true;
    });

    $("btnBalance").addEventListener("click", () => {
      $("arveLine").textContent = "Du har " + formatSK(player.money) + " på kontoen.";
      toast("Saldo: " + formatSK(player.money));
    });
    $("btnBonus").addEventListener("click", () => {
      if (player.lastBonus === todayStamp()) {
        $("arveLine").textContent = "Du har allerede hentet dagens lommepenger.";
        toast("Bonusen er allerede hentet i dag");
        return;
      }
      player.money += 80;
      player.lastBonus = todayStamp();
      updateHud();
      persist();
      $("arveLine").textContent = "Her er 80 SK i lommepenger. Bruk dem pent!";
      toast("Du fikk 80 SK i daglig bonus");
    });
    $("btnLoan").addEventListener("click", () => {
      if (player.loan > 0) {
        toast("Du har allerede et mini-lån");
        return;
      }
      player.money += 150;
      player.loan = 165;
      updateHud();
      persist();
      $("arveLine").textContent = "Mini-lån på 150 SK. Du betaler 165 SK tilbake.";
      toast("Mini-lån utbetalt");
    });
    $("btnRepay").addEventListener("click", () => {
      if (player.loan <= 0) { toast("Ingen lån å betale"); return; }
      if (player.money < player.loan) { toast("Ikke nok SimKroner"); return; }
      player.money -= player.loan;
      player.loan = 0;
      updateHud();
      persist();
      $("arveLine").textContent = "Takk! Lånet er gjort opp.";
    });
    document.querySelector(".xfer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-amt]");
      if (!btn || !player) return;
      const amount = Number(btn.getAttribute("data-amt"));
      const toSlot = $("xferTo").value;
      if (player.money < amount) { toast("Ikke nok SimKroner"); return; }
      sendGift(toSlot, amount);
    });

    $("dpad").querySelectorAll("button").forEach((btn) => {
      const dir = btn.getAttribute("data-dir");
      const set = (v) => { pad[dir] = v; };
      btn.addEventListener("pointerdown", (e) => { e.preventDefault(); set(true); });
      btn.addEventListener("pointerup", () => set(false));
      btn.addEventListener("pointerleave", () => set(false));
      btn.addEventListener("pointercancel", () => set(false));
    });

    window.addEventListener("keydown", (e) => { keys[e.key] = true; });
    window.addEventListener("keyup", (e) => { keys[e.key] = false; });
    window.addEventListener("resize", resize);
    window.addEventListener("beforeunload", persist);

    FamilieNet.on("status", (s) => setLive(s.connected, s.text, presence.length || 1));
    FamilieNet.on("presence", (list) => {
      presence = list || [];
      presence.forEach((p) => {
        applyRemoteMove(p);
        if (world3d && player && p.id !== player.id && !world3d.people.has(p.id)) {
          world3d.spawnPerson({ id: p.id, model: modelFor(p.slot, p.style), tint: p.color, look: lookFor(p.slot), scale: scaleFor(p.slot), x: p.x, y: p.y, zone: p.zone });
        }
      });
      Object.keys(remotes).forEach((id) => {
        if (player && id === player.id) { delete remotes[id]; return; }
        if (!presence.some((p) => p.id === id)) delete remotes[id];
      });
      setLive(FamilieNet.isConnected(), null, Math.max(presence.length, player ? 1 : 0));
      syncNpcSlots();
      renderOnline();
      if (!player) renderLobby();
      else fillTransferTargets();
    });
    FamilieNet.on("event", handleNetEvent);
  }

  function openPie(pick, x, y) {
    const menu = $("pieMenu");
    if (!menu) return;
    pieTarget = pick;
    pieTab = "social";
    pieSocial = [];
    pieRomance = [];
    let title = "Velg handling";
    let relLine = "";
    let actions = [];
    if (pick.type === "sofa") { title = "Sofa"; actions = [{ id: "sit", label: "Sitt" }, { id: "relax", label: "Slapp av" }, { id: "tv", label: "Se på TV" }]; }
    else if (pick.type === "tv") { title = "TV"; actions = [{ id: "tv", label: "Se på TV" }, { id: "relax", label: "Slapp av" }]; }
    else if (pick.type === "fridge" || pick.type === "kitchen") { title = "Kjøkken"; actions = [{ id: "cook", label: "Lag mat" }, { id: "snack", label: "Ta en snack" }, { id: "wash", label: "Vask deg" }]; }
    else if (pick.type === "dining") { title = "Spisebord"; actions = [{ id: "eat", label: "Spis middag" }, { id: "snack", label: "Ta en snack" }]; }
    else if (pick.type === "bed") { title = "Seng"; actions = [{ id: "sleep", label: "Sov" }, { id: "nap", label: "Ta en lur" }]; }
    else if (pick.type === "shower" || pick.type === "toilet" || pick.type === "sink") { title = "Bad"; actions = [{ id: "shower", label: "Ta en dusj" }, { id: "fresh", label: "Vask hendene" }]; }
    else if (pick.type === "stereo") { title = "Stereo"; actions = [{ id: "dance", label: "Dans" }]; }
    else if (pick.type === "fountain") { title = "Fontene"; actions = [{ id: "wish", label: "Ønsk deg noe" }]; }
    else if (pick.type === "garden") { title = "Hage"; actions = [{ id: "water", label: "Vann blomster" }]; }
    else if (pick.type === "treat") { title = "Sykehus"; actions = [{ id: "treat", label: "Få behandling" }, { id: "patient", label: "Behandle pasient" }]; }
    else if (pick.type === "vault") { title = "Hvelv"; actions = [{ id: "withdraw", label: "Ta ut penger" }]; }
    else if (pick.type === "arve") {
      title = "Arve";
      actions = [
        { id: "withdraw", label: "Ta ut penger" },
        { id: "balance", label: "Sjekk saldo" },
        { id: "bonus", label: "Hent daglig bonus" },
        { id: "loan", label: "Ta opp lån" },
        { id: "payfamily", label: "Send SimKroner til familie" },
        { id: "talkarve", label: "Snakk med Arve" },
        { id: "advise", label: "Rådgje kunde" }
      ];
    }
    else if (pick.type === "door") { title = (houseById(pick.house) || {}).name || "Dør"; actions = [{ id: "enter", label: "Gå inn", house: pick.house }]; }
    else if (pick.type === "dog") {
      const dog = findPerson(pick.id) || ludo;
      title = (dog && dog.name) || "Ludo 🐶";
      actions = pick.id === "ludo" || !pick.id
        ? [{ id: "pet", label: "Klapp Ludo" }, { id: "treat", label: "Gi godbit" }, { id: "fetch", label: "Lek apport" }]
        : [{ id: "pet", label: "Klapp" }, { id: "treat", label: "Gi godbit" }, { id: "fetch", label: "Lek med" }];
    }
    else if (pick.type === "pitch" || pick.type === "ball") { title = "Fotballbane"; actions = [{ id: "football", label: "Spill fotball" }, { id: "shoot", label: "Skyt mål!" }]; }
    else if (pick.type === "pool") { title = "Svømmebasseng"; actions = [{ id: "swim", label: "Bad i bassenget" }]; }
    else if (pick.type === "sheep") { title = "Sau"; actions = [{ id: "baa", label: "Si hei til sauen" }]; }
    else if (pick.type === "easel") { title = "Staffeli"; actions = [{ id: "paint", label: "Mal på staffeli" }]; }
    else if (pick.type === "guitar") { title = "Gitar"; actions = [{ id: "guitar", label: "Spill gitar" }]; }
    else if (pick.type === "yoga") { title = "Yogamatte"; actions = [{ id: "yoga", label: "Tren / yoga" }]; }
    else if (pick.type === "herbs") { title = "Blomsterkasse"; actions = [{ id: "garden", label: "Vann urtene" }]; }
    else if (pick.type === "books") { title = "Bibliotek"; actions = [{ id: "read", label: "Les bok" }, { id: "study", label: "Studer" }, { id: "sortbooks", label: "Sorter bøker" }]; }
    else if (pick.type === "study") { title = "Lesesal"; actions = [{ id: "study", label: "Studer" }, { id: "read", label: "Les bok" }]; }
    else if (pick.type === "bar") { title = "Bar"; actions = [{ id: "drink", label: "Ta ein drink" }, { id: "barchat", label: "Prat i baren" }]; }
    else if (pick.type === "art") { title = "Museum"; actions = [{ id: "art", label: "Sjå kunst" }, { id: "discuss", label: "Diskuter utstilling" }]; }
    else if (pick.type === "film") { title = "Kino"; actions = [{ id: "film", label: "Velg film" }, { id: "popcorn", label: "Kjøp popcorn" }]; }
    else if (pick.type === "librarian") { title = "Bibliotekar"; actions = [{ id: "booktip", label: "Spør bibliotekaren om boktips" }, { id: "borrow", label: "Lån bok" }, { id: "quietread", label: "Les i ro og mak" }]; }
    else if (pick.type === "popcorn") { title = "Popcorn"; actions = [{ id: "popcorn", label: "Kjøp popcorn" }, { id: "film", label: "Sjå film" }]; }
    else if (pick.type === "coffee") { title = "Kafé"; actions = [{ id: "cappuccino", label: "Bestill cappuccino" }, { id: "kanel", label: "Kjøp kanelbolle" }, { id: "cafesit", label: "Sett deg og nyt kaffen" }, { id: "serve", label: "Server kaffe" }, { id: "barista", label: "Prat med baristaen" }]; }
    else if (pick.type === "pastry") { title = "Kakefat"; actions = [{ id: "kanel", label: "Kjøp kanelbolle" }, { id: "cappuccino", label: "Bestill cappuccino" }]; }
    else if (pick.type === "cafe") { title = "Kafébord"; actions = [{ id: "cafesit", label: "Sett deg og nyt kaffen" }, { id: "cappuccino", label: "Bestill cappuccino" }, { id: "cafechat", label: "Prat med gjestene" }]; }
    else if (pick.type === "bench") { title = "Benk"; actions = [{ id: "bench", label: "Sitt på benken" }]; }
    else if (pick.type === "car") { title = (CARS.find((c) => c.id === pick.id) || {}).name || "Bil"; actions = [{ id: "drive", label: "Kjør bil" }, { id: "cruise", label: "Kjør rundt byen" }, { id: "horn", label: "Tut!" }]; }
    else if (pick.type === "drill") { title = "Brannstasjon"; actions = [{ id: "drill", label: "Slukk brann-øvelse" }]; }
    else if (pick.type === "filmvideo") { title = "Influenser"; actions = [{ id: "filmvideo", label: "Film influenser-video" }]; }
    else if (pick.type === "placed") {
      title = "Møbel";
      actions = [
        { id: "moveitem", label: "Flytt" },
        { id: "rotitem", label: "Roter" },
        { id: "sellitem", label: "Selg" }
      ];
      pieTarget = pick;
    }
    else if (pick.type === "baby" || pick.type === "toddler") {
      const baby = (life.babies || []).find((b) => b.id === pick.id) || (life.babies || [])[0];
      openBabyCare(baby);
      return;
    }
    else if (pick.type === "sim" && pick.id !== player.id) {
      const other = findPerson(pick.id);
      title = other ? other.name : "Sim";
      if (other && other.id === "bibliotekar") {
        title = "Bibliotekar";
        actions = [{ id: "booktip", label: "Spør bibliotekaren om boktips" }, { id: "borrow", label: "Lån bok" }, { id: "quietread", label: "Les i ro og mak" }, { id: inHousehold("bibliotekar") ? "leavehome" : "joinhome", label: inHousehold("bibliotekar") ? "Flytt ut" : "Flytt inn i husstanden 🏠" }];
      } else if (other && other.id === "barista") {
        title = "Barista";
        actions = [{ id: "cappuccino", label: "Bestill cappuccino" }, { id: "kanel", label: "Kjøp kanelbolle" }, { id: "cafesit", label: "Sett deg og nyt kaffen" }, { id: "barista", label: "Prat med baristaen" }, { id: inHousehold("barista") ? "leavehome" : "joinhome", label: inHousehold("barista") ? "Flytt ut" : "Flytt inn i husstanden 🏠" }];
      } else {
      if (other && other.slot) relLine = relName(relValue(other.slot)) + " · " + Math.round(relValue(other.slot));
      actions = [
        { id: "chat", label: "Prat" },
        { id: "joke", label: "Fortell vits" },
        { id: "hug", label: "Gi klem" },
        { id: "highfive", label: "Dans saman" },
        { id: "compliment", label: "Kompliment" },
        { id: "invite", label: "Inviter heim" },
        { id: "pay", label: "Send SimKroner" },
        { id: inHousehold(other && other.id) ? "leavehome" : "joinhome", label: inHousehold(other && other.id) ? "Flytt ut" : "Flytt inn i husstanden 🏠" }
      ];
      pieSocial = actions.slice();
      if (other && other.id === "designer") actions.push({ id: "jam", label: "Jam med Designer" });
      if (canRomance(player.slot, other && other.slot)) {
        const rom = romanceValue(other.slot);
        relLine += " · Romantikk " + Math.round(rom);
        pieRomance = [
          { id: "flirt", label: "Flørt" },
          { id: "kiss", label: "Kyss" },
          { id: "godate", label: "Gå på date" },
          { id: "date", label: "Bli kjærester" },
          { id: "marry", label: "Fri / Gift deg" },
          { id: "movein", label: "Flytt saman" },
          { id: "baby", label: "Prøv å få baby" }
        ];
      }
      }
    }
    else if (pick.type === "baby" || pick.type === "toddler") {
      const baby = (life.babies || []).find((b) => b.id === pick.id) || (life.babies || [])[0];
      title = baby ? baby.name : "Baby";
      actions = [
        { id: "feedbaby", label: "Mat baby" },
        { id: "diaper", label: "Skift bleie" },
        { id: "cuddlebaby", label: "Kos / Vugg" }
      ];
      if (baby && baby.stage !== "adult") actions.push({ id: "growbaby", label: "Feir bursdag 🎂" });
    }
    if (!actions.length && !pieSocial.length) return;
    menu.hidden = false;
    menu.style.left = "";
    menu.style.top = "";
    menu.dataset.title = title;
    menu.dataset.rel = relLine;
    renderPieActions(actions);
  }

  function renderPieActions(fallback) {
    const menu = $("pieMenu");
    if (!menu) return;
    const title = menu.dataset.title || "Velg handling";
    const relLine = menu.dataset.rel || "";
    const showTabs = pieRomance.length > 0;
    const actions = showTabs ? (pieTab === "romance" ? pieRomance : pieSocial) : (fallback || pieSocial);
    const tabs = showTabs
      ? '<div class="pie-tabs" role="tablist"><button type="button" class="pie-tab' + (pieTab === "social" ? " is-on" : "") + '" data-pie-tab="social" role="tab">Sosialt</button><button type="button" class="pie-tab' + (pieTab === "romance" ? " is-on" : "") + '" data-pie-tab="romance" role="tab">♡ Romantikk & familie</button></div>'
      : "";
    menu.innerHTML = '<button type="button" class="pie-close" data-pie="close" aria-label="Lukk">×</button><div class="pie-head">' + escapeHtml(title) + (relLine ? '<span class="pie-rel">' + escapeHtml(relLine) + "</span>" : "") + "</div>" + tabs + '<div class="pie-grid">' +
      actions.map((a) => '<button type="button" data-pie="' + a.id + '" data-house="' + (a.house || "") + '">' + a.label + "</button>").join("") + "</div>";
  }

  function runPie(id, house) {
    $("pieMenu").hidden = true;
    const pick = pieTarget;
    pieTarget = null;
    if (id === "close") return;
    if (id === "feedbaby" || id === "diaper" || id === "cuddlebaby" || id === "growbaby") {
      careBaby(id, pick && pick.id);
      return;
    }
    if (id === "moveitem" && pick) {
      const zone = player.zone === "hood" ? "hood" : player.zone;
      const item = (houses[zone] || []).find((entry) => entry.id === pick.id);
      if (item) startPlacing(item.kind, item.x, item.y, item.rot || 0, item.id);
    }
    if (id === "rotitem" && pick) {
      const zone = player.zone === "hood" ? "hood" : player.zone;
      const list = houses[zone] || [];
      const item = list.find((entry) => entry.id === pick.id);
      if (item) {
        item.rot = (item.rot || 0) + Math.PI / 2;
        persist();
        FamilieNet.send("decor", { house: zone, items: list, t: Date.now() });
        refreshRoom();
        sfx("tap");
      }
    }
    if (id === "sellitem" && pick) {
      const zone = player.zone === "hood" ? "hood" : player.zone;
      const list = houses[zone] || [];
      const item = list.find((entry) => entry.id === pick.id);
      if (item) {
        houses[zone] = list.filter((entry) => entry.id !== pick.id);
        player.money += Math.round(catalogItem(item.kind).price * 0.5);
        updateHud();
        persist();
        FamilieNet.send("decor", { house: zone, items: houses[zone], t: Date.now() });
        refreshRoom();
        sfx("coin");
        toast("Solgte møbelet");
      }
    }
    if (id === "sit") doNeed("relax");
    if (id === "relax") doNeed("relax");
    if (id === "tv") doNeed("tv");
    if (id === "cook") { walkThen("kitchen"); doNeed("cook"); }
    if (id === "eat") { walkThen("dining"); doNeed("cook"); }
    if (id === "snack") doNeed("snack");
    if (id === "sleep") doNeed("sleep");
    if (id === "nap") doNeed("nap");
    if (id === "shower") doNeed("shower");
    if (id === "wash") { walkThen("kitchen"); doNeed("fresh"); }
    if (id === "fresh") doNeed("fresh");
    if (id === "dance") doNeed("dance");
    if (id === "wish") doNeed("wish");
    if (id === "water") doNeed("water");
    if (id === "yoga") { startYoga(); return; }
    if (id === "cappuccino" || id === "kanel" || id === "cafesit" || id === "barista" || id === "serve" || id === "cafechat") { doCafe(id); return; }
    if (id === "drive" || id === "cruise") { startDrive(pick && pick.id, id === "cruise"); return; }
    if (id === "horn") { honkCar(); return; }
    if (id === "bench") { sitOnBench(pick); return; }
    if (id === "drill" || id === "patient" || id === "sortbooks" || id === "filmvideo" || id === "advise") { doJobTask(id); return; }
    if (id === "film") { openMovieSheet(); return; }
    if (id === "booktip") { askLibrarian("tip"); return; }
    if (id === "borrow") { askLibrarian("borrow"); return; }
    if (id === "quietread") { askLibrarian("read"); return; }
    if (id === "withdraw") withdrawCash();
    if (id === "treat") treatAtHospital();
    if (id === "jam") jamWithDesigner();
    if (id === "balance") { openSheet("bankSheet"); $("btnBalance").click(); }
    if (id === "bonus") { openSheet("bankSheet"); $("btnBonus").click(); }
    if (id === "loan") { openSheet("bankSheet"); $("btnLoan").click(); }
    if (id === "payfamily") openSheet("bankSheet");
    if (id === "talkarve") {
      startTalk({ id: "arve", slot: "arve", name: "Arve", x: 250, y: 470, zone: "bank" });
    }
    if (id === "enter" && house) enterHouse(house);
    if (["chat", "joke", "hug", "highfive", "compliment", "invite", "pay"].indexOf(id) >= 0) {
      doSocial(id, pick && pick.id);
    }
    if (["flirt", "kiss", "godate", "date", "marry", "movein", "baby"].indexOf(id) >= 0) {
      doRomance(id, pick && pick.id);
    }
    if (id === "joinhome" || id === "leavehome") { setHousehold(pick && pick.id, id === "joinhome"); return; }
    if (id === "pet" || id === "treat" || id === "fetch") doPet(id, pieTarget && pieTarget.id);
    if (id === "football" || id === "shoot") playFootball();
    if (id === "swim") swimPool();
    if (id === "baa") baaSheep(pieTarget && pieTarget.id);
    if (["paint", "guitar", "garden", "read", "study", "drink", "barchat", "art", "discuss", "film", "popcorn", "coffee", "bun", "cafechat"].indexOf(id) >= 0) doHobby(id);
    persist();
  }

  function walkThen(kind) {
    if (!player || player.zone === "hood") return;
    const spots = {
      sofa: { x: 173, y: 430 },
      bed: { x: 479, y: 270 },
      kitchen: { x: 142, y: 160 },
      dining: { x: 404, y: 530 },
      fridge: { x: 80, y: 165 },
      shower: { x: 560, y: 500 }
    };
    const spot = spots[kind];
    if (!spot) return;
    target = { x: spot.x, y: spot.y };
    player.pendingUse = kind;
  }

  function finishPendingUse() {
    if (!player || !player.pendingUse) return;
    const kind = player.pendingUse;
    player.pendingUse = null;
    if (kind === "sofa") sitOnSofa();
    if (kind === "bed") lieOnBed();
    if (kind === "dining") {
      player.x = 439;
      player.y = 521;
      player.pose = "sit";
      player.face = Math.PI;
      addBubble(player.id, "🍽️", player.x, player.y);
    }
    if (kind === "kitchen" || kind === "fridge") {
      player.pose = null;
      setAction(player, "Drink", 2200);
    }
  }

  function sitOnSofa() {
    if (!player || player.zone === "hood") return;
    pairAct = null;
    player.x = 173;
    player.y = 378;
    player.pose = "sit";
    player.face = Math.PI;
    target = null;
  }

  function lieOnBed() {
    if (!player || player.zone === "hood") return;
    player.x = 479;
    player.y = 228;
    player.pose = "lie";
    player.face = 0;
    target = null;
  }

  function doNeed(kind) {
    if (!player) return;
    const map = {
      relax: { fun: 18, energy: 10, bubble: "😌", clip: "Idle", toast: "Du slapper av" },
      tv: { fun: 22, energy: 8, bubble: "📺", clip: "Idle", toast: "Du ser på TV" },
      cook: { hunger: 32, fun: 6, bubble: "🍽️", clip: "Drink", toast: "Du laget mat" },
      snack: { hunger: 18, bubble: "🍎", clip: "Drink", toast: "Nam, en snack" },
      sleep: { energy: 36, bubble: "💤", clip: "Idle", toast: "God natt" },
      nap: { energy: 20, bubble: "💤", clip: "Idle", toast: "Du tok en lur" },
      shower: { hygiene: 34, bubble: "🫧", clip: "Idle", toast: "Deilig dusj" },
      fresh: { hygiene: 18, bubble: "🫧", clip: "Wave", toast: "Du frisket deg opp" },
      dance: { fun: 24, social: 6, bubble: "🎵", clip: "Cheer", toast: "Du danser!" },
      wish: { fun: 16, bubble: "✨", clip: "Cheer", toast: "Du ønsket deg noe" },
      water: { fun: 12, bubble: "🌸", clip: "Wave", toast: "Blomstene ble vannet" }
    };
    const act = map[kind];
    if (!act) return;
    Object.keys(NEED_LABELS).forEach((k) => {
      if (act[k]) needs[k] = Math.min(100, needs[k] + act[k]);
    });
    if (kind === "wish" && Math.random() < 0.45) {
      player.money += 15;
      updateHud();
      addFx(player.id, "+15 SK");
      toast("Fontenen ga deg 15 SK!");
    } else {
      toast(act.toast);
    }
    sfx(kind === "cook" || kind === "snack" || kind === "eat" ? "cook" : (kind === "relax" || kind === "tv" || kind === "sleep" || kind === "nap" ? "sit" : "tap"));
    if (kind === "relax" || kind === "tv") walkThen("sofa");
    if (kind === "sleep" || kind === "nap") walkThen("bed");
    if (kind === "cook" || kind === "snack") walkThen(kind === "cook" ? "kitchen" : "dining");
    setAction(player, act.clip, 2400);
    addBubble(player.id, act.bubble, player.x, player.y);
    FamilieNet.send("act", { id: player.id, clip: act.clip, ms: 2400, bubble: act.bubble, x: player.x, y: player.y });
    actionBusy = 2.2;
  }

  function doSocial(kind, otherId) {
    const other = findPerson(otherId);
    if (!player || !other) return;
    if (kind === "pay") {
      sendGift(other.slot, 25);
      return;
    }
    if (kind === "hug" || kind === "highfive") {
      startPair(kind === "hug" ? "hug" : "dance", other);
    }
    if (other.zone && other.zone !== player.zone && player.zone === "hood") {
      target = { x: other.x, y: other.y };
    }
    const spec = {
      chat: { clip: "Talk", otherClip: "Talk", bubble: "💬", fx: "++", social: 12, fun: 4, rel: 6, line: "Hei, " + other.name + "!" },
      joke: { clip: "Laugh", otherClip: "Laugh", bubble: "😂", fx: "😂", social: 10, fun: 16, rel: 8, line: "Haha!" },
      hug: { clip: "Talk", otherClip: "Talk", bubble: "❤️", fx: "❤️", social: 20, fun: 6, rel: 10, line: "Klem!" },
      highfive: { clip: "Cheer", otherClip: "Cheer", bubble: "🎵", fx: "🎵", social: 12, fun: 18, rel: 7, line: "High-five!" },
      compliment: { clip: "Talk", otherClip: "Wave", bubble: "✨", fx: "++", social: 10, fun: 6, rel: 9, line: "Du er super, " + other.name + "!" },
      invite: { clip: "Wave", otherClip: "Wave", bubble: "🏠", fx: "++", social: 8, fun: 4, rel: 5, line: "Kom hjem til meg!" }
    }[kind];
    if (!spec) return;
    needs.social = Math.min(100, needs.social + spec.social);
    needs.fun = Math.min(100, needs.fun + spec.fun);
    const rel = bumpRel(other.slot, spec.rel);
    setAction(player, spec.clip, 2600);
    setAction(other, spec.otherClip, 2600);
    if (world3d) {
      player.face = world3d.faceToward(player.id, other.x, other.y, player.zone);
      other.face = world3d.faceToward(other.id, player.x, player.y, other.zone || player.zone);
    }
    addBubble(player.id, spec.line, player.x, player.y);
    addBubble(other.id, spec.bubble, other.x, other.y);
    addFx(other.id, spec.fx);
    addFx(player.id, "+" + spec.rel);
    toast(other.name + " · " + relName(rel));
    if (kind === "chat") startTalk(other);
    if (other.npc) npcReply(other, kind === "highfive" ? "dance" : kind);
    if (kind === "invite") inviteHome(other);
    FamilieNet.send("social", {
      kind: kind, from: player.id, fromSlot: player.slot, fromName: player.name,
      toId: other.id, toSlot: other.slot, x: player.x, y: player.y
    });
    FamilieNet.send("act", { id: player.id, clip: spec.clip, ms: 2600, bubble: spec.line, x: player.x, y: player.y });
  }

  function inviteHome(other) {
    if (!player || !other) return;
    const slot = SLOTS.find((s) => s.id === player.slot) || SLOTS[0];
    const house = HOUSES[slot.house] || HOUSES.stine;
    if (other.npc) {
      other.invite = { x: house.doorX, y: house.doorY + 40 };
      other.tx = other.invite.x;
      other.ty = other.invite.y;
    }
    FamilieNet.send("invite", { toSlot: other.slot, fromName: player.name, house: house.id, x: house.doorX, y: house.doorY + 40 });
  }

  function receiveSocial(payload) {
    if (!player || !payload || payload.from === player.id) return;
    if (payload.toSlot && payload.toSlot !== player.slot && payload.toId !== player.id) return;
    if (["flirt", "kiss", "godate", "date", "marry", "movein", "baby"].indexOf(payload.kind) >= 0 && !canRomance(player.slot, payload.fromSlot)) return;
    const from = remotes[payload.from] || findPerson(payload.from);
    if (payload.kind === "marry" && from) {
      setLifeStatus(payload.fromSlot, "married");
      startWedding(from, false);
      return;
    }
    addBubble(payload.from, payload.kind === "hug" ? "❤️" : payload.kind === "joke" ? "😂" : "💬", payload.x, payload.y);
    if (from) setAction(from, payload.kind === "joke" ? "Laugh" : payload.kind === "highfive" ? "Cheer" : "Talk", 2400);
    setAction(player, payload.kind === "joke" ? "Laugh" : "Talk", 2400);
    needs.social = Math.min(100, needs.social + 8);
    toast((payload.fromName || "Familien") + " vil " + (payload.kind === "hug" ? "gi deg en klem" : "prate"));
  }

  function receiveInvite(payload) {
    if (!player || !payload || payload.toSlot !== player.slot) return;
    toast(payload.fromName + " inviterte deg hjem!");
    addBubble(player.id, "Jeg kommer!", player.x, player.y);
    if (player.zone !== "hood") exitHouse();
    target = { x: payload.x, y: payload.y };
  }

  function sendGift(toSlot, amount) {
    if (!player || !toSlot) return;
    if (player.money < amount) { toast("Ikke nok SimKroner"); return; }
    const live = liveBySlot(toSlot);
    player.money -= amount;
    const tx = { txId: player.id + "-" + Date.now(), from: player.slot, fromName: player.name, toSlot: toSlot, amount: amount };
    if (live) FamilieNet.send("transfer", tx);
    else {
      const npc = npcs[toSlot];
      if (npc) {
        addBubble(npc.id, "Takk for gaven!", npc.x, npc.y);
        addFx(npc.id, "SK");
      }
    }
    const other = findPerson(toSlot);
    if (other) addFx(other.id, "SK");
    bumpRel(toSlot, 4);
    updateHud();
    persist();
    toast("Sendte " + formatSK(amount));
    $("arveLine").textContent = "Overføringen er sendt. Koselig å dele!";
  }

  function walkToFamily(slot) {
    const other = findPerson(slot);
    if (!player || !other || other.self) return;
    if (other.zone && other.zone !== player.zone) {
      if (player.zone !== "hood") exitHouse();
      if (other.zone !== "hood" && other.zone !== player.zone) enterHouse(other.zone);
    }
    target = { x: other.x, y: other.y + 18 };
    toast("Går bort til " + other.name);
  }

  function jumpToPlace(id) {
    const landmark = LANDMARKS[id];
    const house = HOUSES[id];
    if ((!house && !landmark) || !player) return;
    if (player.zone !== "hood") exitHouse();
    const spot = landmark || house;
    player.x = spot.doorX;
    player.y = spot.doorY + 18;
    target = null;
    if (house) enterHouse(id);
    closeSheets();
  }

  function renderPlaces() {
    const box = $("placeList");
    if (!box) return;
    const homes = ["stine", "gerd", "henry", "karoline", "sondre", "nusa", "byggetomt"];
    const downtown = ["torget", "kafe", "bar", "kino", "bibliotek", "museum", "bank"];
    const scenic = ["park", "brygge"];
    const civic = ["sykehus", "brann"];
    const chip = (id) => {
      const place = HOUSES[id] || LANDMARKS[id];
      return '<button type="button" class="place-chip" data-place="' + id + '">' + escapeHtml(place.name) + "</button>";
    };
    box.innerHTML = '<p class="pick-label">Hus</p><div class="place-grid">' + homes.map(chip).join("") +
      '</div><p class="pick-label">Sentrum</p><div class="place-grid">' + downtown.map(chip).join("") +
      '</div><p class="pick-label">Park & Brygge</p><div class="place-grid">' + scenic.map(chip).join("") +
      '</div><p class="pick-label">Jobb & By</p><div class="place-grid">' + civic.map(chip).join("") + "</div>";
  }

  function makeNpc(slot) {
    const spawn = spawnFor(slot.id);
    return {
      id: "npc-" + slot.id,
      slot: slot.id,
      name: slot.id === "gjest" ? "Gjest" : slot.name,
      color: slot.color,
      style: slot.style || "short",
      x: spawn.x,
      y: spawn.y,
      zone: "hood",
      npc: true,
      live: false,
      wanderAt: 0
    };
  }

  async function spawnFamilyNpcs() {
    npcs = {};
    for (let i = 0; i < SLOTS.length; i++) {
      const slot = SLOTS[i];
      if (player && player.slot === slot.id) continue;
      if (liveBySlot(slot.id)) continue;
      if (slot.id === "gjest") continue;
      npcs[slot.id] = makeNpc(slot);
      if (world3d) {
        await world3d.spawnPerson({
          id: npcs[slot.id].id,
          model: modelFor(slot.id, npcs[slot.id].style),
          tint: slot.color,
          look: lookFor(slot.id),
          scale: scaleFor(slot.id),
          x: npcs[slot.id].x,
          y: npcs[slot.id].y,
          zone: "hood"
        });
      }
    }
    renderOnline();
  }

  function homeSpot(slotId, zone) {
    const slot = SLOTS.find((s) => s.id === slotId) || SLOTS[0];
    if (zone && zone === slot.house && slot.id !== "gjest") {
      if (slot.id === "johanne" || slot.id === "runar") return { zone: zone, x: 390, y: 430 };
      if (slot.id === "sondre" || slot.id === "sissel") return { zone: zone, x: 250, y: 430 };
      return { zone: zone, x: 300, y: 450 };
    }
    const spawn = spawnFor(slotId);
    return { zone: "hood", x: spawn.x, y: spawn.y };
  }

  function placeFamilyHomes(zone) {
    Object.keys(npcs).forEach((slot) => {
      const npc = npcs[slot];
      if (!npc) return;
      if (pairAct && (pairAct.otherSlot === slot || pairAct.otherId === npc.id)) return;
      if (life.wedding && player && (life.wedding.a === slot || life.wedding.b === slot) && npc.zone === player.zone) return;
      const spot = homeSpot(slot, zone);
      npc.zone = spot.zone;
      npc.x = spot.x;
      npc.y = spot.y;
      npc.tx = spot.x;
      npc.ty = spot.y;
      npc.invite = null;
    });
  }

  function syncNpcSlots() {
    if (!player) return;
    SLOTS.forEach((slot) => {
      if (slot.id === player.slot) return;
      if (slot.id === "gjest" && !liveBySlot(slot.id)) {
        if (npcs[slot.id]) {
          if (world3d) world3d.removePerson(npcs[slot.id].id);
          delete npcs[slot.id];
        }
        return;
      }
      const live = liveBySlot(slot.id);
      if (live && npcs[slot.id]) {
        if (world3d) world3d.removePerson(npcs[slot.id].id);
        delete npcs[slot.id];
      } else if (!live && !npcs[slot.id]) {
        npcs[slot.id] = makeNpc(slot);
        const spot = homeSpot(slot.id, player.zone);
        npcs[slot.id].zone = spot.zone;
        npcs[slot.id].x = spot.x;
        npcs[slot.id].y = spot.y;
        if (world3d) world3d.spawnPerson({
          id: npcs[slot.id].id, model: modelFor(slot.id, npcs[slot.id].style), tint: slot.color, look: lookFor(slot.id), scale: scaleFor(slot.id),
          x: npcs[slot.id].x, y: npcs[slot.id].y, zone: npcs[slot.id].zone
        });
      }
    });
  }

  function isTeen(slot) {
    const found = SLOTS.find((s) => s.id === slot);
    return !!(found && found.isTeen) || slot === "karoline";
  }

  function canRomance(a, b) {
    if (!a || !b || a === b) return false;
    if (isTeen(a) || isTeen(b)) return false;
    const kidA = (life.babies || []).find((baby) => baby.id === a);
    const kidB = (life.babies || []).find((baby) => baby.id === b);
    if ((kidA && kidA.stage !== "adult") || (kidB && kidB.stage !== "adult")) return false;
    if (a === "arve" || b === "arve" || a === "ludo" || b === "ludo") return false;
    return true;
  }

  function romanceValue(slot) {
    if (!player || !slot) return 0;
    return Math.max(0, Math.min(100, romance[relKey(player.slot, slot)] || 0));
  }

  function bumpRomance(slot, amount) {
    if (!canRomance(player && player.slot, slot)) return 0;
    const key = relKey(player.slot, slot);
    romance[key] = Math.max(0, Math.min(100, (romance[key] || 0) + amount));
    FamilieNet.send("romance", { key: key, value: romance[key] });
    persist();
    return romance[key];
  }

  function lifeStatus(slot) {
    if (!player || !slot) return "";
    return (life.status && life.status[relKey(player.slot, slot)]) || "";
  }

  function setLifeStatus(slot, status) {
    const key = relKey(player.slot, slot);
    life.status[key] = status;
    FamilieNet.send("life", life);
    persist();
  }

  function doRomance(kind, otherId) {
    const other = findPerson(otherId);
    if (!player || !other || !canRomance(player.slot, other.slot)) {
      toast("Dette er bare for voksne");
      return;
    }
    if (kind === "flirt") {
      bumpRomance(other.slot, 12);
      bumpRel(other.slot, 4);
      needs.social = Math.min(100, needs.social + 10);
      setAction(player, "Talk", 2200);
      addBubble(player.id, "Du er fin i dag ✨", player.x, player.y);
      addFx(other.id, "💕");
      toast("Romantikk " + Math.round(romanceValue(other.slot)));
    }
    if (kind === "kiss") {
      bumpRomance(other.slot, 10);
      startPair("kiss", other);
      if (world3d && world3d.startCinematic) world3d.startCinematic((player.x + other.x) / 2, (player.y + other.y) / 2, player.zone, 3400);
      addBubble(player.id, "💋", player.x, player.y);
      addBubble(other.id, "❤️", other.x, other.y);
      toast("Et varmt kyss");
      sfx("kiss");
    }
    if (kind === "godate") {
      bumpRomance(other.slot, 14);
      bumpRel(other.slot, 6);
      needs.social = Math.min(100, needs.social + 12);
      needs.fun = Math.min(100, needs.fun + 10);
      setAction(player, "Talk", 2200);
      addBubble(player.id, "Skal vi gå på date?", player.x, player.y);
      addBubble(other.id, "Ja, gjerne! 💕", other.x, other.y);
      addFx(other.id, "💕");
      toast("Dere er på date");
    }
    if (kind === "date") {
      bumpRomance(other.slot, 8);
      setLifeStatus(other.slot, "dating");
      addBubble(player.id, "Vil du være kjæresten min?", player.x, player.y);
      addBubble(other.id, "Ja! 💕", other.x, other.y);
      toast("Dere er kjærester");
    }
    if (kind === "marry") {
      bumpRomance(other.slot, 10);
      setLifeStatus(other.slot, "married");
      startWedding(other, true);
    }
    if (kind === "movein") {
      const home = (SLOTS.find((s) => s.id === player.slot) || {}).house || "stine";
      life.homes[player.slot] = home;
      life.homes[other.slot] = home;
      FamilieNet.send("life", life);
      persist();
      toast("Dere flyttet sammen i " + ((HOUSES[home] || {}).name || "huset"));
    }
    if (kind === "baby") {
      tryBaby(other);
    }
    FamilieNet.send("social", {
      kind: kind, from: player.id, fromSlot: player.slot, fromName: player.name,
      toId: other.id, toSlot: other.slot, x: player.x, y: player.y
    });
  }

  function defaultLook(gender) {
    return { skin: "#f0d2b4", hairColor: gender === "girl" ? "#3d2a1c" : "#2a1a12", hairStyle: gender === "girl" ? "long" : "short", outfit: gender === "girl" ? "dress" : "sweater", outfitColor: gender === "girl" ? "#e27aa3" : "#3a5f9a", glasses: false };
  }

  function familyOutfit(person) {
    if (!person || person.pet) return null;
    const female = person.slot === "stine" || person.slot === "johanne" || person.slot === "gerd" || person.slot === "karoline" || person.slot === "sissel" || person.gender === "girl";
    return { dress: female, jacket: !female, outfitColor: person.color || "#3d6b8a", tint: person.color, glasses: false };
  }

  function playerOutfit() {
    const wardrobe = (player && player.wardrobe) || { style: "hverdag", color: player && player.color };
    const style = wardrobe.style || "hverdag";
    const color = wardrobe.color || (player && player.color) || "#1aa38a";
    return {
      dress: style === "kjole" || style === "galla" || style === "strand",
      outfitColor: style === "galla" && !wardrobe.color ? "#1c1c1c" : color,
      tint: color,
      sport: style === "trening",
      uniform: style === "jobb",
      glasses: false
    };
  }

  function renderWardrobe() {
    const wardrobe = (player && player.wardrobe) || { style: "hverdag", color: player && player.color };
    $("wardrobeLooks").innerHTML = WARDROBE.map((look) => '<button type="button" data-look="' + look.id + '"' + (wardrobe.style === look.id ? ' class="is-on"' : "") + ">" + look.name + "</button>").join("");
    $("wardrobeColors").innerHTML = WARDROBE_COLORS.map((color) => {
      const on = wardrobe.color === color ? " is-on" : "";
      return '<button type="button" class="swatch' + on + '" data-color="' + color + '" style="background:' + color + '" aria-label="Farge"></button>';
    }).join("");
  }

  function wearOutfit(style, color) {
    if (!player) return;
    player.wardrobe = {
      style: style || (player.wardrobe && player.wardrobe.style) || "hverdag",
      color: color || (player.wardrobe && player.wardrobe.color) || player.color
    };
    player.color = player.wardrobe.color;
    renderWardrobe();
    persist();
    toast("Antrekket er oppdatert");
    sfx("tap");
  }

  function townFolk() {
    if (!townies.length) {
      townies = TOWNIES.concat([FIREFIGHTER, { id: "bibliotekar", name: "Bibliotekar", skin: "#e0b089", hair: "#3d2a1c", outfit: "#3a5f9a", body: { x: 0.96, y: 1, z: 0.96 }, glasses: true, style: "bun", x: 320, y: 250 }, { id: "barista", name: "Barista", skin: "#c68642", hair: "#2a1a12", outfit: "#6e4334", body: { x: 0.98, y: 1, z: 0.98 }, glasses: false, style: "bun", x: 672, y: 400 }], VENUE_FOLK).map((spec) => ({
        id: spec.id, slot: spec.id, name: spec.name, npc: true, townie: true,
        x: spec.x || spec.ox, y: spec.y || spec.oy, zone: "hood", style: spec.style, color: spec.outfit,
        scale: spec.body || { x: 1, y: 1, z: 1 }, guitar: !!spec.guitar, wanderAt: 0, tx: spec.x || spec.ox, ty: spec.y || spec.oy,
        venue: spec.venue || "", ix: spec.ix, iy: spec.iy, ox: spec.ox, oy: spec.oy, seat: !!spec.seat,
        outfit: { dress: spec.style === "long" || spec.style === "bun", jacket: spec.id === "designer" || spec.id === "brannmann" || spec.id === "brann-2" || spec.id === "brann-3", outfitColor: spec.outfit, hairColor: spec.hair, skin: spec.skin, glasses: !!spec.glasses, hat: !!spec.hat, tint: spec.outfit, uniform: spec.id === "lege" || spec.id === "sykepleier" || spec.id === "bartender" || spec.id === "bank-kollega" }
      }));
    }
    return townies;
  }

  function tickTown(dt) {
    const now = performance.now();
    townFolk().forEach((folk) => {
      if (inHousehold(folk.id)) {
        const home = playerHomeId();
        if (player && player.zone === home) {
          folk.zone = home;
          if (folk.x < 80 || folk.x > 560) folk.x = 220;
          if (folk.y < 140 || folk.y > 620) folk.y = 430;
        } else {
          folk.zone = "hood";
          const house = HOUSES[home] || HOUSES.stine;
          folk.x = house.doorX + 24;
          folk.y = house.doorY + 36;
        }
        folk.pose = null;
        return;
      }
      if (folk.id === "bibliotekar") {
        folk.zone = player && player.zone === "bibliotek" ? "bibliotek" : "hood";
        if (folk.zone === "bibliotek") { folk.x = 320; folk.y = 250; return; }
        folk.x = 715; folk.y = 870;
        return;
      }
      if (folk.id === "barista") {
        folk.zone = player && player.zone === "kafe" ? "kafe" : "hood";
        if (folk.zone === "kafe") { folk.x = 308; folk.y = 168; folk.face = 0; return; }
        folk.x = 955; folk.y = 870;
        return;
      }
      if (folk.id === "brannmann") {
        folk.zone = player && player.zone === "brann" ? "brann" : "hood";
        if (folk.zone === "brann") { folk.x = 280; folk.y = 360; folk.pose = null; return; }
      }
      if (folk.venue) {
        if (player && player.zone === folk.venue) {
          folk.zone = folk.venue;
          folk.x = folk.ix;
          folk.y = folk.iy;
          folk.pose = folk.seat ? "sit" : null;
          folk.held = folk.seat && folk.venue === "kafe" ? "both" : null;
          folk.face = folk.seat ? Math.PI : 0;
          return;
        }
        folk.zone = "hood";
        folk.pose = null;
        folk.held = null;
        folk.x = folk.ox;
        folk.y = folk.oy;
        return;
      }
      if (!folk.tx || now > folk.wanderAt) {
        folk.tx = folk.id === "designer" ? 960 + Math.random() * 40 : 880 + Math.random() * 200;
        folk.ty = folk.id === "designer" ? 980 + Math.random() * 30 : 940 + Math.random() * 80;
        folk.wanderAt = now + 2400 + Math.random() * 1800;
      }
      const vx = folk.tx - folk.x;
      const vy = folk.ty - folk.y;
      const dist = Math.hypot(vx, vy);
      if (dist > 3) {
        folk.x += (vx / dist) * 42 * dt;
        folk.y += (vy / dist) * 42 * dt;
      } else if (folk.guitar && Math.random() < 0.01) {
        addBubble(folk.id, "♪", folk.x, folk.y);
      }
    });
  }

  function gatherWeddingCrowd() {
    if (!player) return;
    familyPeople().forEach((guest) => {
      if (!guest || guest.self || guest.slot === (weddingAct && weddingAct.otherSlot)) return;
      if (guest.zone !== player.zone) {
        guest.zone = player.zone;
        guest.x = player.x + 40;
        guest.y = player.y + 50;
      }
    });
    const guests = currentPeople().filter((p) => p.zone === player.zone && p.id !== player.id && (!weddingAct || p.id !== weddingAct.otherId) && !p.pet);
    weddingCrowd = guests.map((guest, i) => {
      const angle = Math.PI * 0.15 + (i / Math.max(1, guests.length - 1)) * Math.PI * 0.7;
      return { id: guest.id, slot: guest.slot, x: player.x + Math.cos(angle) * 70, y: player.y + 36 + Math.sin(angle) * 28 };
    });
    guests.forEach((guest) => {
      addBubble(guest.id, Math.random() < 0.5 ? "❤️" : "Hurra!", guest.x, guest.y);
      guest.action = "Dance";
      guest.actionUntil = performance.now() + 6500;
    });
    if (world3d && world3d.burstConfetti) world3d.burstConfetti(player.x, player.y, player.zone);
  }

  function tickWeddingCrowd() {
    if (!weddingCrowd.length || !life.wedding) {
      if (!life.wedding) weddingCrowd = [];
      return;
    }
    weddingCrowd.forEach((spot) => {
      const guest = findPerson(spot.id) || findPerson(spot.slot);
      if (!guest) return;
      guest.x += (spot.x - guest.x) * 0.08;
      guest.y += (spot.y - guest.y) * 0.08;
      guest.tx = guest.x;
      guest.ty = guest.y;
    });
  }

  function withdrawCash() {
    if (!player) return;
    if (player.zone !== "bank") {
      toast("Gå inn i SimBanken for å ta ut penger");
      return;
    }
    player.money += 50;
    updateHud();
    persist();
    toast("Du tok ut 50 SK");
    addBubble(player.id, "💵 50 SK", player.x, player.y);
  }

  function treatAtHospital() {
    if (!player) return;
    if (player.zone !== "sykehus") {
      toast("Gå inn på sykehuset for behandling");
      return;
    }
    needs.energy = Math.min(100, needs.energy + 40);
    needs.hygiene = Math.min(100, needs.hygiene + 35);
    needs.fun = Math.min(100, needs.fun + 25);
    sickAct = null;
    player.pose = null;
    toast("Du fikk behandling og har det bedre");
    addBubble(player.id, "Takk!", player.x, player.y);
  }

  function openMovieSheet() {
    const list = $("movieList");
    if (list) {
      list.innerHTML = ["Nordlys over Oslo", "Sommer ved fjorden", "Den siste trikken", "Kvikk Lunsj-mysteriet"].map((title) => '<button type="button" class="place-chip" data-movie="' + escapeHtml(title) + '">' + escapeHtml(title) + "</button>").join("");
    }
    openSheet("movieSheet");
  }

  function playMovie(title) {
    const name = String(title || "").trim().slice(0, 40);
    if (!name || !player) return;
    lastMovieTitle = name;
    if (world3d && world3d.showMovie) world3d.showMovie(name);
    player.pose = "sit";
    player.x = 268;
    player.y = 292;
    player.face = Math.PI;
    target = null;
    needs.fun = Math.min(100, needs.fun + 20);
    addBubble(player.id, "🍿 " + name, player.x, player.y);
    toast("Nå viser kinoen: " + name);
    sfx("film");
    $("movieSheet").hidden = true;
    currentPeople().forEach((folk, i) => {
      if (!folk || folk.id === player.id || folk.pet || folk.zone !== "kino") return;
      folk.pose = "sit";
      folk.x = 220 + (i % 4) * 50;
      folk.y = 390 + Math.floor(i / 4) * 40;
      addBubble(folk.id, "🍿", folk.x, folk.y);
    });
  }

  function askLibrarian(kind) {
    const lib = townFolk().find((p) => p.id === "bibliotekar");
    const lines = {
      tip: "Prøv Nordlys over Oslo — den er rolig og fin.",
      borrow: "Her er lånekortet ditt. God lesing!",
      read: "Sett deg i ro og mak. Biblioteket er stille."
    };
    if (lib) addBubble(lib.id, lines[kind] || lines.tip, lib.x, lib.y);
    needs.fun = Math.min(100, needs.fun + 10);
    toast(lines[kind] || lines.tip);
    if (kind === "read") player.pose = "sit";
  }

  function careerById(id) {
    return CAREERS.find((job) => job.id === id) || null;
  }

  function careerProgress(id) {
    if (!player) return { level: 1, shifts: 0, skill: 0 };
    player.careers = player.careers || {};
    if (!player.careers[id]) player.careers[id] = { level: 1, shifts: 0, skill: 0 };
    return player.careers[id];
  }

  function jobTitleLine() {
    if (!player || !player.careerId) return "Ingen jobb valgt ennå.";
    const job = careerById(player.careerId);
    const prog = careerProgress(player.careerId);
    if (!job) return "Ingen jobb valgt ennå.";
    return job.name + " · " + CAREER_LEVELS[Math.max(0, Math.min(4, (prog.level || 1) - 1))] + " (nivå " + (prog.level || 1) + ")";
  }

  function moodScore() {
    return ((needs.hunger || 0) + (needs.energy || 0) + (needs.fun || 0) + (needs.social || 0) + (needs.hygiene || 0)) / 5;
  }

  function renderJobSheet() {
    const status = $("jobStatus");
    const list = $("jobList");
    if (!status || !list || !player) return;
    const job = careerById(player.careerId);
    const prog = job ? careerProgress(job.id) : null;
    const pay = job && prog ? job.pay[Math.max(0, Math.min(4, (prog.level || 1) - 1))] : 0;
    status.innerHTML = job
      ? "<strong>" + escapeHtml(jobTitleLine()) + "</strong>Lønn per vakt: " + formatSK(pay) + " · Ferdighet " + Math.round(prog.skill || 0) + " · Humør " + Math.round(moodScore()) + (job.id === "influencer" ? " · Følgere " + Math.round(player.followers || 0) : "")
      : "<strong>Velg en karriere</strong>Du kan bytte jobb når som helst.";
    list.innerHTML = CAREERS.map((item) => {
      const saved = careerProgress(item.id);
      return '<button type="button" class="job-card' + (player.careerId === item.id ? " is-on" : "") + '" data-career="' + item.id + '"><strong>' + escapeHtml(item.name) + "</strong><span>" + escapeHtml(item.blurb) + " · " + CAREER_LEVELS[Math.max(0, Math.min(4, (saved.level || 1) - 1))] + "</span></button>";
    }).join("");
  }

  function chooseCareer(id) {
    if (!player || !careerById(id)) return;
    player.careerId = id;
    careerProgress(id);
    persist();
    updateHud();
    renderJobSheet();
    toast("Du er nå " + careerById(id).name);
    sfx("tap");
  }

  function workplaceReady(job) {
    if (!job || !job.place) return true;
    if (Array.isArray(job.place)) return job.place.indexOf(player.zone) >= 0;
    return player.zone === job.place;
  }

  function goToWork() {
    if (!player) return;
    const job = careerById(player.careerId);
    if (!job) {
      toast("Velg en jobb først");
      renderJobSheet();
      openSheet("jobSheet");
      return;
    }
    if (workAct) {
      toast("Du er allerede på jobb");
      return;
    }
    if (!workplaceReady(job)) {
      const dest = Array.isArray(job.place) ? job.place[0] : job.place;
      jumpToPlace(dest);
    }
    workAct = { until: performance.now() + 2400, bubbleAt: 0, jobId: job.id };
    player.pose = null;
    $("jobSheet").hidden = true;
    addBubble(player.id, job.bubble, player.x, player.y);
    toast("Vakten starter: " + job.name);
    sfx("tap");
  }

  function tickWork() {
    if (!workAct || !player) return;
    const job = careerById(workAct.jobId);
    if (!job) { workAct = null; return; }
    if (performance.now() > workAct.bubbleAt) {
      addBubble(player.id, job.bubble, player.x, player.y);
      workAct.bubbleAt = performance.now() + 700;
    }
    if (performance.now() < workAct.until) return;
    const prog = careerProgress(job.id);
    const level = Math.max(1, Math.min(5, prog.level || 1));
    let pay = job.pay[level - 1];
    if (job.id === "influencer") {
      player.followers = (player.followers || 0) + 12 + level * 4;
      pay += Math.round((player.followers || 0) / 20);
    }
    player.money += pay;
    prog.shifts = (prog.shifts || 0) + 1;
    prog.skill = Math.min(100, (prog.skill || 0) + 8 + Math.round(moodScore() / 25));
    needs.energy = Math.max(0, needs.energy - 8);
    needs.fun = Math.min(100, needs.fun + 6);
    addFx(player.id, "+" + pay + " SK");
    toast("Lønn utbetalt: " + formatSK(pay));
    sfx("coin");
    if (level < 5 && prog.shifts >= 2 && (prog.skill >= 16 || moodScore() >= 40)) {
      prog.level = level + 1;
      prog.shifts = 0;
      const bonus = job.pay[prog.level - 1];
      player.money += bonus;
      addFx(player.id, "Forfremming 🎉");
      toast("Forfremming 🎉 " + job.name + " · " + CAREER_LEVELS[prog.level - 1] + " · bonus " + formatSK(bonus));
      sfx("cheer");
    }
    workAct = null;
    updateHud();
    persist();
  }

  function jamWithDesigner() {
    const designer = townFolk().find((p) => p.id === "designer");
    if (!designer || !player) return;
    addBubble(designer.id, "♪ La oss jamme!", designer.x, designer.y);
    addBubble(player.id, "♪", player.x, player.y);
    needs.fun = Math.min(100, needs.fun + 16);
    toast("Designer spiller gitar, og du jammer med");
    sfx("music");
  }

  function openLookSheet(babyId) {
    lookTarget = babyId || null;
    const baby = (life.babies || []).find((b) => b.id === babyId);
    pendingLook = Object.assign(defaultLook(baby && baby.gender), (baby && baby.look) || pendingLook || {});
    renderLookSheet();
    openSheet("lookSheet");
  }

  function renderLookSheet() {
    const look = pendingLook || defaultLook("girl");
    const swatch = (id, colors, current) => {
      const box = $(id);
      if (!box) return;
      box.innerHTML = colors.map((c) => '<button type="button" class="swatch' + (c === current ? " is-on" : "") + '" data-color="' + c + '" style="background:' + c + '"></button>').join("");
    };
    swatch("lookSkin", ["#f6d7bc", "#e0b089", "#c68642", "#8d5a3c", "#5c3a24"], look.skin);
    swatch("lookHair", ["#1c1410", "#3d2a1c", "#c4a06a", "#e8d3a2", "#8a3b2a"], look.hairColor);
    swatch("lookOutfitColor", ["#e27aa3", "#3a5f9a", "#1aa38a", "#c45c26", "#6b4a8b", "#111318"], look.outfitColor);
    $("lookHairStyle").innerHTML = ["short", "long", "bun"].map((s) => '<button type="button" data-hair="' + s + '"' + (look.hairStyle === s ? ' class="is-on"' : "") + ">" + (s === "short" ? "Kort" : s === "long" ? "Langt" : "Knute") + "</button>").join("");
    $("lookOutfit").innerHTML = ["dress", "sweater", "jacket"].map((s) => '<button type="button" data-outfit="' + s + '"' + (look.outfit === s ? ' class="is-on"' : "") + ">" + (s === "dress" ? "Kjole" : s === "jacket" ? "Jakke" : "Genser") + "</button>").join("");
    $("btnLookGlasses").textContent = look.glasses ? "Briller: på" : "Briller: av";
  }

  function applyLookLive() {
    if (!lookTarget) return;
    const baby = (life.babies || []).find((b) => b.id === lookTarget);
    if (!baby || !pendingLook) return;
    baby.look = Object.assign({}, pendingLook);
    baby.style = pendingLook.hairStyle;
    baby.color = pendingLook.outfitColor;
    persist();
    syncNursery(player ? player.zone : baby.house);
    if (world3d && world3d.people.has(baby.id)) world3d.removePerson(baby.id);
  }

  function nameBaby(raw) {
    const name = String(raw || "").trim().slice(0, 16);
    const partner = $("babySheet").dataset.partner;
    if (!name || !player || !canRomance(player.slot, partner)) return;
    const home = (life.preg && life.preg.house) || life.homes[player.slot] || ((SLOTS.find((s) => s.id === player.slot) || {}).house) || "stine";
    const gender = babyGender === "surprise" ? (Math.random() < 0.5 ? "boy" : "girl") : babyGender;
    life.babies.push({
      id: "baby-" + Date.now(), name: name, gender: gender, stage: "baby", parents: [player.slot, partner], house: home,
      x: player.x + 26, y: player.y + 8, zone: player.zone === "hood" ? "hood" : home,
      food: 78, diaper: 74, comfort: 80, pushing: false, cryAt: 0,
      bornAt: Date.now(), nextAgeAt: Date.now() + 120000,
      style: (pendingLook && pendingLook.hairStyle) || (gender === "girl" ? "long" : "short"),
      color: (pendingLook && pendingLook.outfitColor) || (gender === "girl" ? "#e27aa3" : "#3a5f9a"),
      look: pendingLook || defaultLook(gender)
    });
    life.preg = null;
    FamilieNet.send("life", life);
    persist();
    $("babySheet").hidden = true;
    addBubble(player.id, "Velkommen, " + name + "! Nyfødt 👶", player.x, player.y);
    if (world3d) {
      world3d.burstHearts(player.x, player.y, player.zone, 0xf0d36a);
      if (world3d.burstConfetti) world3d.burstConfetti(player.x, player.y, player.zone);
    }
    sfx("fanfare");
    toast(name + " er født · Nyfødt i barnevogna");
    if (world3d && world3d.startCinematic) world3d.startCinematic(player.x, player.y, player.zone, 4200);
    syncNursery(player.zone);
    renderFamily();
    renderOnline();
    renderPregHud();
  }

  function stageLabel(stage) {
    if (stage === "toddler") return "Småbarn";
    if (stage === "child") return "Barn";
    if (stage === "teen") return "Ungdom";
    if (stage === "adult") return "Voksen";
    return "Nyfødt";
  }

  function nextStage(stage) {
    if (stage === "baby" || !stage) return "toddler";
    if (stage === "toddler") return "child";
    if (stage === "child") return "teen";
    if (stage === "teen") return "adult";
    return "adult";
  }

  function childScale(stage) {
    if (stage === "child") return { x: 0.62, y: 0.58, z: 0.62 };
    if (stage === "teen") return { x: 0.84, y: 0.8, z: 0.84 };
    return { x: 1, y: 1, z: 1 };
  }

  function householdKids() {
    return (life.babies || []).filter((baby) => baby.stage === "child" || baby.stage === "teen" || baby.stage === "adult").map((baby) => ({
      id: baby.id,
      slot: baby.id,
      name: baby.name,
      child: true,
      stage: baby.stage,
      gender: baby.gender,
      style: baby.style || (baby.gender === "girl" ? "long" : "short"),
      color: (baby.look && baby.look.outfitColor) || baby.color || (baby.gender === "girl" ? "#e27aa3" : "#3a5f9a"),
      outfit: baby.look ? { dress: baby.gender === "girl" || baby.look.outfit === "dress", jacket: baby.look.outfit === "jacket", outfitColor: baby.look.outfitColor, hairColor: baby.look.hairColor, skin: baby.look.skin, glasses: !!baby.look.glasses, tint: baby.look.outfitColor } : null,
      x: baby.x || 320,
      y: baby.y || 430,
      zone: baby.zone || baby.house,
      scale: childScale(baby.stage),
      npc: true,
      live: false
    }));
  }

  function ageUpChild(baby, manual) {
    if (!baby || baby.stage === "adult") return;
    baby.stage = nextStage(baby.stage);
    baby.nextAgeAt = Date.now() + (baby.stage === "toddler" ? 150000 : baby.stage === "child" ? 180000 : baby.stage === "teen" ? 210000 : 0);
    baby.zone = baby.stage === "toddler" ? baby.house : (player && player.zone === "hood" ? "hood" : baby.house);
    baby.x = baby.x || 320;
    baby.y = baby.y || 430;
    FamilieNet.send("life", life);
    persist();
    toast((manual ? "Bursdag! " : "") + baby.name + " er blitt " + stageLabel(baby.stage).toLowerCase() + " 🎂");
    sfx("fanfare");
    addBubble(baby.id, stageLabel(baby.stage) + "!", baby.x, baby.y);
    if (world3d) world3d.burstHearts(baby.x, baby.y, baby.zone || (player && player.zone) || "hood", 0xf0d36a);
    syncNursery(player ? player.zone : baby.house);
    renderFamily();
    renderOnline();
  }

  function tickAging() {
    if (!player) return;
    (life.babies || []).forEach((baby) => {
      if (!baby.nextAgeAt) baby.nextAgeAt = Date.now() + 120000;
      if (baby.stage !== "adult" && Date.now() >= baby.nextAgeAt) ageUpChild(baby, false);
    });
  }

  function isFemale(slot) {
    return slot === "stine" || slot === "johanne" || slot === "gerd" || slot === "sissel";
  }

  function weddingLookFor(slot) {
    if (!life.wedding || Date.now() > (life.wedding.until || 0)) return null;
    if (life.wedding.a !== slot && life.wedding.b !== slot) return null;
    return isFemale(slot) ? "dress" : "tuxedo";
  }

  function showWeddingBanner(on) {
    const banner = $("weddingBanner");
    if (banner) banner.hidden = !on;
  }

  function startWedding(other, local) {
    if (!player || !other || !canRomance(player.slot, other.slot)) {
      toast("Dette er bare for voksne");
      return;
    }
    if (other.zone !== player.zone) {
      other.zone = player.zone;
      other.x = player.x + 36;
      other.y = player.y + 8;
    }
    life.wedding = { a: player.slot, b: other.slot, until: Date.now() + 11000 };
    FamilieNet.send("life", life);
    persist();
    weddingAct = { otherId: other.id, otherSlot: other.slot, until: performance.now() + 11000 };
    startPair("wedding", other);
    gatherWeddingCrowd();
    if (world3d && world3d.startCinematic) world3d.startCinematic((player.x + other.x) / 2, (player.y + other.y) / 2, player.zone, 7200);
    addBubble(player.id, "Vil du gifte deg? 💍", player.x, player.y);
    addBubble(other.id, "Ja! 💐", other.x, other.y);
    addFx(player.id, "💍");
    addFx(other.id, "💐");
    showWeddingBanner(true);
    sfx("wedding");
    toast("💍 Ringen blir bytta!");
    if (world3d) {
      const mx = (player.x + other.x) / 2;
      const my = (player.y + other.y) / 2;
      world3d.burstHearts(mx, my, player.zone, 0xf0d36a);
      if (world3d.burstRingExchange) world3d.burstRingExchange(mx, my, player.zone);
      if (world3d.burstConfetti) world3d.burstConfetti(mx, my, player.zone);
    }
    setTimeout(() => {
      if (!player || !other) return;
      addBubble(player.id, "💍", player.x, player.y);
      addBubble(other.id, "Nygift! 💍", other.x, other.y);
      toast("💍 Nygift!");
    }, 1600);
    if (local) renderFamily();
  }

  function tickWedding() {
    if (life.wedding && Date.now() > (life.wedding.until || 0)) {
      life.wedding = null;
      persist();
    }
    if (life.wedding && Date.now() <= (life.wedding.until || 0)) showWeddingBanner(true);
    if (!weddingAct) {
      if (!life.wedding) showWeddingBanner(false);
      return;
    }
    if (performance.now() > weddingAct.until) {
      weddingAct = null;
      life.wedding = null;
      showWeddingBanner(false);
      persist();
    }
  }

  function pregLevelFor(slot) {
    if (!life.preg || life.preg.carrier !== slot) return 0;
    return life.preg.trimester || 0;
  }

  function pregLabel() {
    if (!life.preg) return "";
    const left = Math.max(0, Math.ceil(((life.preg.nextAt || 0) - Date.now()) / 1000));
    const mm = Math.floor(left / 60);
    const ss = String(left % 60).padStart(2, "0");
    return "🤰 " + life.preg.trimester + ". trimester · " + mm + ":" + ss;
  }

  function renderPregHud() {
    const bar = $("pregBar");
    if (!bar) return;
    const mine = life.preg && player && (life.preg.carrier === player.slot || life.preg.partner === player.slot);
    bar.hidden = !mine;
    if (!mine) return;
    $("pregPill").textContent = pregLabel();
    $("btnBirth").hidden = life.preg.trimester < 3;
  }

  function canTryBaby(slot) {
    return !!(player && canRomance(player.slot, slot) && !life.preg);
  }

  function pairGap(kind) {
    const world = kind === "hug" ? 0.38 : (kind === "kiss" || kind === "wedding") ? 0.44 : 0.56;
    const scale = player && player.zone !== "hood" ? 0.016 : 0.036;
    return world / scale;
  }

  function pairLocked(person) {
    if (!person) return false;
    if (weddingAct && (person === player || person.id === weddingAct.otherId || person.slot === weddingAct.otherSlot)) return true;
    if (!pairAct) return false;
    return person === player || person.id === pairAct.otherId || person.slot === pairAct.otherSlot;
  }

  function stepPerson(person, tx, ty, dt, isPlayer) {
    const vx = tx - person.x;
    const vy = ty - person.y;
    const dist = Math.hypot(vx, vy);
    if (dist < 1.1) {
      person.x = tx;
      person.y = ty;
      return true;
    }
    const step = Math.min(dist, 78 * dt);
    const nx = person.x + (vx / dist) * step;
    const ny = person.y + (vy / dist) * step;
    if (isPlayer) tryMove(nx, ny);
    else if (person.zone === "hood") {
      if (!blockedHood(nx, person.y)) person.x = nx;
      if (!blockedHood(person.x, ny)) person.y = ny;
    } else {
      if (!blockedRoom(nx, person.y)) person.x = nx;
      if (!blockedRoom(person.x, ny)) person.y = ny;
    }
    return false;
  }

  function startPair(kind, other) {
    if (!player || !other) return;
    target = null;
    player.pose = null;
    other.pose = null;
    other.tx = other.x;
    other.ty = other.y;
    other.wanderAt = performance.now() + 8000;
    const hold = kind === "wedding" ? 7000 : kind === "kiss" ? 3200 : kind === "hug" ? 3000 : 2600;
    pairAct = { kind: kind, otherId: other.id, otherSlot: other.slot, phase: "walk", until: 0, hold: hold, heartsAt: 0 };
  }

  function tickPair(dt) {
    if (!pairAct || !player) return;
    const other = findPerson(pairAct.otherId) || findPerson(pairAct.otherSlot);
    if (!other) { pairAct = null; return; }
    const gap = pairGap(pairAct.kind);
    const mx = (player.x + other.x) / 2;
    const my = (player.y + other.y) / 2;
    let dx = other.x - player.x;
    let dy = other.y - player.y;
    let dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const playerSpot = { x: mx - ux * gap / 2, y: my - uy * gap / 2 };
    const otherSpot = { x: mx + ux * gap / 2, y: my + uy * gap / 2 };
    if (pairAct.phase === "walk") {
      target = null;
      const playerThere = stepPerson(player, playerSpot.x, playerSpot.y, dt || 0.016, true);
      const otherThere = stepPerson(other, otherSpot.x, otherSpot.y, dt || 0.016, false);
      other.tx = other.x;
      other.ty = other.y;
      if (world3d) {
        player.face = world3d.faceToward(player.id, other.x, other.y, player.zone);
        other.face = world3d.faceToward(other.id, player.x, player.y, other.zone || player.zone);
      }
      dist = Math.hypot(other.x - player.x, other.y - player.y);
      if ((!playerThere || !otherThere) && dist > gap + 1.5) return;
      player.x = playerSpot.x;
      player.y = playerSpot.y;
      other.x = otherSpot.x;
      other.y = otherSpot.y;
      player.pose = pairAct.kind === "wedding" ? "kiss" : pairAct.kind;
      other.pose = pairAct.kind === "wedding" ? "kiss" : pairAct.kind;
      player.poseSide = 1;
      other.poseSide = -1;
      if (world3d) {
        player.face = world3d.faceToward(player.id, other.x, other.y, player.zone);
        other.face = world3d.faceToward(other.id, player.x, player.y, other.zone || player.zone);
        world3d.burstHearts((player.x + other.x) / 2, (player.y + other.y) / 2, player.zone, pairAct.kind === "dance" || pairAct.kind === "wedding" ? 0xf0d36a : 0xe27aa3);
        if (pairAct.kind === "wedding" && world3d.burstConfetti) world3d.burstConfetti((player.x + other.x) / 2, (player.y + other.y) / 2, player.zone);
      }
      if (pairAct.kind === "kiss" || pairAct.kind === "wedding") {
        addBubble(player.id, "💋", player.x, player.y);
        sfx("kiss");
      }
      if (pairAct.kind === "hug") addBubble(player.id, "Klem!", player.x, player.y);
      if (pairAct.kind === "dance") addBubble(player.id, "🎵", player.x, player.y);
      pairAct.phase = "act";
      pairAct.until = performance.now() + (pairAct.kind === "wedding" ? 6500 : pairAct.kind === "kiss" ? 2500 : pairAct.kind === "hug" ? 2400 : 2200);
      pairAct.heartsAt = performance.now() + 700;
      return;
    }
    player.pose = pairAct.kind === "wedding" ? "kiss" : pairAct.kind;
    other.pose = pairAct.kind === "wedding" ? "kiss" : pairAct.kind;
    player.poseSide = 1;
    other.poseSide = -1;
    if (world3d) {
      player.face = world3d.faceToward(player.id, other.x, other.y, player.zone);
      other.face = world3d.faceToward(other.id, player.x, player.y, other.zone || player.zone);
      if (performance.now() > pairAct.heartsAt) {
        world3d.burstHearts((player.x + other.x) / 2, (player.y + other.y) / 2, player.zone, pairAct.kind === "wedding" ? 0xf0d36a : pairAct.kind === "hug" ? 0xf2b6c8 : 0xe27aa3);
        if (pairAct.kind === "wedding" && world3d.burstConfetti) world3d.burstConfetti((player.x + other.x) / 2, (player.y + other.y) / 2, player.zone);
        pairAct.heartsAt = performance.now() + 650;
      }
    }
    if (performance.now() > pairAct.until) {
      player.pose = null;
      other.pose = null;
      player.poseSide = 0;
      other.poseSide = 0;
      pairAct = null;
    }
  }

  function tryBaby(other) {
    if (!player || !other || !canTryBaby(other.slot)) {
      toast("Dette er bare for voksne som er klare");
      return;
    }
    const carrier = isFemale(player.slot) ? player.slot : (isFemale(other.slot) ? other.slot : player.slot);
    const partner = carrier === player.slot ? other.slot : player.slot;
    const home = life.homes[player.slot] || ((SLOTS.find((s) => s.id === carrier) || {}).house) || "stine";
    life.preg = { carrier: carrier, partner: partner, trimester: 1, startedAt: Date.now(), nextAt: Date.now() + 55000, house: home };
    FamilieNet.send("life", life);
    persist();
    const who = (SLOTS.find((s) => s.id === carrier) || {}).name || player.name;
    addBubble(player.id, "Hurra! " + who + " er gravid!", player.x, player.y);
    if (world3d) world3d.burstHearts(player.x, player.y, player.zone, 0xe27aa3);
    sfx("fanfare");
    toast("Hurra! " + who + " er gravid!");
    renderPregHud();
    renderFamily();
    startMorningSickness(carrier);
  }

  function carrierPerson(slot) {
    if (player && player.slot === slot) return player;
    return npcs[slot] || null;
  }

  function startMorningSickness(slot) {
    const who = carrierPerson(slot);
    if (!who) return;
    sickAct = { slot: slot, phase: "go", until: 0 };
    addBubble(who.id, "🤢 Kvalm!", who.x, who.y);
    sfx("nausea");
    toast("Morgonkvalme!");
  }

  function tickSick(dt) {
    if (!sickAct || !player || !life.preg) { sickAct = null; return; }
    const who = carrierPerson(sickAct.slot);
    if (!who) { sickAct = null; return; }
    const home = life.preg.house || "stine";
    const house = HOUSES[home] || HOUSES.stine;
    if (sickAct.phase === "go") {
      if (who.zone === "hood") {
        const dx = house.doorX - who.x;
        const dy = house.doorY - who.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > 18) {
          who.x += (dx / dist) * 150 * dt;
          who.y += (dy / dist) * 150 * dt;
          return;
        }
        who.zone = home;
        who.x = 520;
        who.y = 530;
        if (who === player) enterHouse(home);
      }
      if (who.zone !== home) return;
      const tx = 511;
      const ty = 548;
      const dx = tx - who.x;
      const dy = ty - who.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        who.x += (dx / dist) * 140 * dt;
        who.y += (dy / dist) * 140 * dt;
        who.pose = null;
        return;
      }
      who.x = tx;
      who.y = ty;
      who.pose = "sick";
      who.face = Math.PI;
      addBubble(who.id, "Å nei, morgonkvalme!", who.x, who.y);
      sickAct.phase = "sick";
      sickAct.until = performance.now() + 2200;
      return;
    }
    if (sickAct.phase === "sick") {
      who.pose = "sick";
      if (performance.now() > sickAct.until) {
        who.pose = "preg";
        addBubble(who.id, "Puh, bedre nå", who.x, who.y);
        sickAct.phase = "recover";
        sickAct.until = performance.now() + 1600;
      }
      return;
    }
    if (performance.now() > sickAct.until) {
      who.pose = null;
      sickAct = null;
    } else {
      who.pose = "preg";
    }
  }

  function tickPreg() {
    if (!life.preg) return;
    if (Date.now() >= life.preg.nextAt && life.preg.trimester < 3) advanceTrimester();
    else renderPregHud();
  }

  function advanceTrimester() {
    if (!life.preg) return;
    if (life.preg.trimester >= 3) {
      startBirth();
      return;
    }
    life.preg.trimester += 1;
    life.preg.nextAt = Date.now() + 55000;
    FamilieNet.send("life", life);
    persist();
    toast(life.preg.trimester + ". trimester");
    if (life.preg.trimester >= 2) {
      addBubble(player.id, "Gravid-cravings!", player.x, player.y);
      toast("Gravid-cravings! Sult og energi går litt raskere");
    }
    renderPregHud();
  }

  function startBirth() {
    if (!player || !life.preg || life.preg.trimester < 3) return;
    if (!canRomance(life.preg.carrier, life.preg.partner)) return;
    $("babyName").value = "";
    $("babySheet").dataset.partner = life.preg.partner === player.slot ? life.preg.carrier : life.preg.partner;
    babyGender = "surprise";
    openSheet("babySheet");
    if (world3d) world3d.burstHearts(player.x, player.y, player.zone, 0xf0d36a);
    sfx("fanfare");
    addBubble(player.id, "Babyen er på vei!", player.x, player.y);
    toast("Fødsel! Gi babyen eit namn");
  }

  function syncNursery(zone) {
    if (!world3d) return;
    const baby = (life.babies || []).find((b) => (!b.stage || b.stage === "baby") && babyVisible(b)) || null;
    world3d.setNursery(baby);
    const grown = (life.babies || []).find((b) => b.stage === "toddler" && (b.zone === zone || b.house === zone || zone === "hood"));
    if (grown) {
      toddler = Object.assign({ x: grown.x || 300, y: grown.y || 430, zone: grown.zone || grown.house }, grown);
      world3d.spawnToddler(toddler);
    } else if (world3d.toddler) {
      world3d.spawnToddler(null);
      toddler = null;
    }
  }

  function careBaby(kind, babyId) {
    const baby = (life.babies || []).find((b) => b.id === babyId) || (life.babies || [])[0];
    if (!baby || !player) return;
    if (kind === "feedbaby" || kind === "feed") {
      baby.food = Math.min(100, (baby.food ?? 70) + 32);
      needs.fun = Math.min(100, needs.fun + 8);
      addBubble(player.id, baby.name + " fikk mat", player.x, player.y);
      if (world3d) world3d.burstHearts(baby.x, baby.y, baby.zone || player.zone, 0xe27aa3);
      toast("Matet " + baby.name);
    }
    if (kind === "diaper") {
      baby.diaper = 100;
      needs.hygiene = Math.min(100, needs.hygiene + 6);
      toast("Skiftet bleie på " + baby.name);
    }
    if (kind === "cuddlebaby" || kind === "cuddle") {
      baby.comfort = Math.min(100, (baby.comfort ?? 70) + 30);
      needs.social = Math.min(100, needs.social + 10);
      addBubble(player.id, "Så fin du er, " + baby.name, player.x, player.y);
      if (world3d) world3d.rockStroller = performance.now() + 1800;
      toast("Koset med " + baby.name);
      sfx("tap");
    }
    if (kind === "walkbaby") {
      baby.pushing = !baby.pushing;
      baby.zone = baby.pushing ? player.zone : (player.zone === "hood" ? "hood" : baby.house);
      toast(baby.pushing ? "Du triller " + baby.name : baby.name + " står i vogna");
    }
    if (kind === "growbaby" || kind === "grow") {
      ageUpChild(baby, true);
    }
    persist();
    $("babyCareSheet").hidden = true;
    syncNursery(player.zone);
  }

  function openBabyCare(baby) {
    if (!baby) return;
    $("babyCareName").textContent = baby.name || "Baby";
    $("babyCareSheet").dataset.baby = baby.id;
    const meters = $("babyMeters");
    if (meters) {
      meters.innerHTML = [["Mat", baby.food ?? 80], ["Bleie", baby.diaper ?? 80], ["Kos/Søvn", baby.comfort ?? 80]].map((row) =>
        '<div class="baby-meter"><span>' + row[0] + '</span><i><b style="width:' + Math.round(row[1]) + '%"></b></i></div>'
      ).join("");
    }
    openSheet("babyCareSheet");
  }

  function tickBabies(dt) {
    if (!player) return;
    (life.babies || []).forEach((baby) => {
      if (baby.stage && baby.stage !== "baby") return;
      baby.food = Math.max(0, (baby.food ?? 80) - dt * 0.55);
      baby.diaper = Math.max(0, (baby.diaper ?? 80) - dt * 0.42);
      baby.comfort = Math.max(0, (baby.comfort ?? 80) - dt * 0.38);
      if (baby.pushing) {
        baby.zone = player.zone;
        const face = player.face || 0;
        const ahead = player.zone === "hood" ? 34 : 28;
        baby.x = player.x + Math.sin(face) * ahead;
        baby.y = player.y + Math.cos(face) * ahead;
      } else if (player.zone === "hood" && baby.zone !== "hood") {
        const house = HOUSES[baby.house] || HOUSES.stine;
        baby.zone = "hood";
        baby.x = house.doorX + 28;
        baby.y = house.doorY + 18;
      }
      const low = babyNeedBadge(baby);
      if (low && performance.now() > (baby.cryAt || 0)) {
        baby.cryAt = performance.now() + 7000;
        addBubble(baby.id, low === "🍼" ? "Æææ!" : low === "🧷" ? "Bleie!" : "Vugg meg", baby.x, baby.y);
        sfx("chat");
      }
    });
    if (world3d) syncNursery(player.zone);
  }

  function tickToddler(dt) {
    tickAging();
    tickKids(dt);
    if (!toddler) return;
    if (!toddler.tx || Math.hypot(toddler.tx - toddler.x, toddler.ty - toddler.y) < 6) {
      if (toddler.zone === "hood") {
        toddler.tx = 180 + Math.random() * 640;
        toddler.ty = 180 + Math.random() * 480;
      } else {
        toddler.tx = 220 + Math.random() * 180;
        toddler.ty = 300 + Math.random() * 180;
      }
    }
    const vx = toddler.tx - toddler.x;
    const vy = toddler.ty - toddler.y;
    const dist = Math.hypot(vx, vy) || 1;
    toddler.x += (vx / dist) * 36 * dt;
    toddler.y += (vy / dist) * 36 * dt;
    const saved = (life.babies || []).find((b) => b.id === toddler.id);
    if (saved) { saved.x = toddler.x; saved.y = toddler.y; saved.zone = toddler.zone; }
  }

  function tickKids(dt) {
    (life.babies || []).forEach((baby) => {
      if (baby.stage !== "child" && baby.stage !== "teen" && baby.stage !== "adult") return;
      if (!baby.tx || Math.hypot(baby.tx - baby.x, baby.ty - baby.y) < 8) {
        if (!baby.zone || baby.zone === "hood") {
          baby.zone = "hood";
          baby.tx = 160 + Math.random() * 680;
          baby.ty = 160 + Math.random() * 500;
        } else {
          baby.tx = 180 + Math.random() * 260;
          baby.ty = 220 + Math.random() * 260;
        }
      }
      const vx = baby.tx - baby.x;
      const vy = baby.ty - baby.y;
      const dist = Math.hypot(vx, vy) || 1;
      const speed = baby.stage === "child" ? 52 : 78;
      baby.x += (vx / dist) * speed * dt;
      baby.y += (vy / dist) * speed * dt;
    });
  }

  function playerHomeId() {
    return (life.homes && player && life.homes[player.slot]) || ((SLOTS.find((s) => s.id === (player && player.slot)) || {}).house) || "stine";
  }

  function inHousehold(id) {
    return !!(id && life.household && life.household.indexOf(id) >= 0);
  }

  function locationLabel(person) {
    if (!person) return "Ute i byen";
    if (!person.zone || person.zone === "hood") return "Ute i byen";
    const house = HOUSES[person.zone];
    if (!house) return "Ute i byen";
    if (person.zone === "kafe") return "På kafé";
    if (house.kind === "home" || house.kind === "castle" || house.kind === "football" || house.kind === "plot") return "I " + house.name;
    return "På " + house.name;
  }

  function allTownPeople() {
    const list = [];
    const seen = {};
    const add = (person) => {
      if (!person || person.pet || seen[person.id]) return;
      seen[person.id] = true;
      list.push(person);
    };
    familyPeople().forEach(add);
    householdKids().forEach(add);
    townFolk().forEach(add);
    add({ id: "arve", slot: "arve", name: "Arve", x: 250, y: 470, zone: "bank", color: "#243040" });
    return list;
  }

  function renderFolk() {
    const box = $("folkList");
    if (!box || !player) return;
    box.innerHTML = allTownPeople().filter((p) => p.id !== player.id).map((p) => {
      const home = inHousehold(p.id);
      return '<div class="family-card folk-card"><strong><i class="folk-dot" style="background:' + (p.color || "#1aa38a") + '"></i>' + escapeHtml(p.name || "Sim") + "</strong>" +
        escapeHtml(locationLabel(p)) + (home ? " · I husstanden" : "") +
        '<div class="folk-actions">' +
        '<button type="button" class="hud-btn" data-folk="find" data-id="' + p.id + '">Finn / Gå til</button>' +
        '<button type="button" class="hud-btn" data-folk="invite" data-id="' + p.id + '">Inviter hit</button>' +
        '<button type="button" class="hud-btn" data-folk="' + (home ? "leavehome" : "joinhome") + '" data-id="' + p.id + '">' + (home ? "Flytt ut" : "Flytt inn i husstanden 🏠") + "</button>" +
        "</div></div>";
    }).join("");
  }

  function findSim(id) {
    const person = findPerson(id) || allTownPeople().find((p) => p.id === id);
    if (!person || !player) return;
    if (drive) parkCar();
    closeSheets();
    if (person.zone && person.zone !== "hood") {
      if (player.zone !== person.zone) jumpToPlace(person.zone);
      player.x = person.x;
      player.y = Math.min(620, person.y + 36);
    } else {
      if (player.zone !== "hood") exitHouse();
      player.x = person.x;
      player.y = person.y + 28;
    }
    target = null;
    toast("Du fant " + (person.name || "simmen"));
  }

  function inviteHere(id) {
    const person = findPerson(id);
    if (!person || !player) return;
    person.zone = player.zone;
    person.x = player.x + 28;
    person.y = player.y + 18;
    person.invite = null;
    person.pose = null;
    addBubble(person.id, "Jeg er her!", person.x, person.y);
    toast((person.name || "Simmen") + " kom hit");
    closeSheets();
  }

  function setHousehold(id, join) {
    if (!player || !id || id === player.id) return;
    life.household = life.household || [];
    if (join) {
      if (life.household.indexOf(id) < 0) life.household.push(id);
      inviteHere(id);
      const person = findPerson(id);
      toast((person && person.name ? person.name : "Simmen") + " flyttet inn i husstanden");
    } else {
      life.household = life.household.filter((entry) => entry !== id);
      toast("Flyttet ut av husstanden");
    }
    persist();
    renderFamily();
  }

  function tickHousehold() {
    if (!player || !life.household || !life.household.length) return;
    const home = playerHomeId();
    life.household.forEach((id, i) => {
      const person = findPerson(id);
      if (!person || person.pet) return;
      if (person.zone !== home && person.zone !== player.zone) {
        person.zone = home;
        person.x = 180 + (i % 4) * 50;
        person.y = 420;
        person.pose = null;
      }
    });
  }

  function renderFamily() {
    const box = $("familyList");
    if (!box || !player) return;
    const rows = [];
    rows.push('<div class="family-card"><strong>' + escapeHtml(player.name) + "</strong>" + escapeHtml(jobTitleLine()) + " · " + formatSK(player.money) + "</div>");
    familyPeople().filter((p) => p.slot && p.slot !== player.slot && p.slot !== "ludo").forEach((p) => {
      const teen = isTeen(p.slot) || isTeen(player.slot);
      const status = teen ? "Vennskap" : (lifeStatus(p.slot) === "married" ? "Gift 💍" : lifeStatus(p.slot) === "dating" ? "Kjærester" : "Bekjentskap");
      rows.push('<div class="family-card"><strong>' + escapeHtml(p.name) + "</strong>" +
        escapeHtml(status) + " · Vennskap " + Math.round(relValue(p.slot)) +
        (teen ? "" : " · Romantikk " + Math.round(romanceValue(p.slot))) + "</div>");
    });
    if (life.preg) {
      rows.push('<div class="family-card"><strong>Graviditet</strong>' + escapeHtml(pregLabel()) + "</div>");
    }
    (life.babies || []).forEach((baby) => {
      rows.push('<div class="family-card"><strong>' + escapeHtml(baby.name) + '</strong>' + stageLabel(baby.stage) + " · bor i " + escapeHtml(((HOUSES[baby.house] || {}).name) || "huset") + (baby.stage !== "adult" ? ' <button type="button" class="hud-btn" data-birthday="' + baby.id + '">Feir bursdag 🎂</button>' : "") + ' <button type="button" class="hud-btn" data-look="' + baby.id + '">Tilpass utseende</button></div>');
    });
    (life.household || []).forEach((id) => {
      const person = findPerson(id);
      if (!person) return;
      rows.push('<div class="family-card"><strong>' + escapeHtml(person.name || "Sim") + '</strong>I husstanden · ' + escapeHtml(locationLabel(person)) + "</div>");
    });
    box.innerHTML = rows.join("") || '<p class="sheet-lead">Ingen relasjoner ennå.</p>';
  }

  function spawnLudo() {
    const house = HOUSES.sondre;
    ludo = {
      id: "ludo",
      slot: "ludo",
      name: "Ludo 🐶",
      pet: true,
      x: house.doorX + 36,
      y: house.doorY + 28,
      zone: "hood",
      wanderAt: 0
    };
    if (world3d) world3d.spawnPet(ludo);
  }

  function placeLudo(zone) {
    if (!ludo) return;
    if (zone === "sondre") {
      ludo.zone = "sondre";
      ludo.x = 320;
      ludo.y = 470;
    } else {
      const house = HOUSES.sondre;
      ludo.zone = "hood";
      ludo.x = house.doorX + 36;
      ludo.y = house.doorY + 28;
    }
    ludo.tx = ludo.x;
    ludo.ty = ludo.y;
  }

  function tickLudo(dt) {
    if (!ludo) return;
    const now = performance.now();
    if (!ludo.tx || now > ludo.wanderAt) {
      if (ludo.zone === "sondre") {
        ludo.tx = 240 + Math.random() * 160;
        ludo.ty = 340 + Math.random() * 160;
      } else {
        const house = HOUSES.sondre;
        if (Math.random() < 0.3) {
          ludo.tx = 400 + Math.random() * 80;
          ludo.ty = 1280 + Math.random() * 40;
        } else {
          ludo.tx = house.doorX + (Math.random() * 70 - 20);
          ludo.ty = house.doorY + 20 + Math.random() * 40;
        }
      }
      ludo.wanderAt = now + 1800 + Math.random() * 1600;
    }
    const vx = ludo.tx - ludo.x;
    const vy = ludo.ty - ludo.y;
    const dist = Math.hypot(vx, vy);
    if (dist > 3) {
      const step = 70 * dt;
      ludo.x += (vx / dist) * step;
      ludo.y += (vy / dist) * step;
    }
  }

  function doPet(kind, dogId) {
    const dog = (dogId && dogId !== "ludo" ? findPerson(dogId) : ludo) || ludo;
    if (!player || !dog) return;
    sfx("bark");
    const name = dog.id === "ludo" ? "Ludo" : dog.name;
    if (kind === "pet") {
      needs.fun = Math.min(100, needs.fun + 14);
      needs.social = Math.min(100, needs.social + 10);
      addBubble(player.id, "Så fin du er, " + name + "!", player.x, player.y);
      addBubble(dog.id, "❤️", dog.x, dog.y);
      if (world3d) world3d.burstHearts(dog.x, dog.y, dog.zone || player.zone, 0xe27aa3);
      toast("Du klappet " + name);
    }
    if (kind === "treat") {
      needs.fun = Math.min(100, needs.fun + 10);
      addBubble(dog.id, "🦴", dog.x, dog.y);
      toast(name + " fikk en godbit");
    }
    if (kind === "fetch") {
      needs.fun = Math.min(100, needs.fun + 18);
      dog.bounceUntil = performance.now() + 1800;
      addBubble(dog.id, dog.id === "ludo" ? "🎾" : "❤️", dog.x, dog.y);
      setAction(player, "Cheer", 1800);
      toast(dog.id === "ludo" ? "Ludo hopper av glede!" : name + " vil leke!");
    }
  }

  function spawnYardDogs() {
    yardDogs = [
      { id: "mops", slot: "mops", name: "Mops", pet: true, kind: "pug", x: 620, y: 600, zone: "hood", wanderAt: 0 },
      { id: "polse", slot: "polse", name: "Pølsehund", pet: true, kind: "dachshund", x: 680, y: 610, zone: "hood", wanderAt: 0 }
    ];
    if (world3d) yardDogs.forEach((dog) => world3d.spawnYardPet(dog));
  }

  function placeYardDogs(zone) {
    yardDogs.forEach((dog, i) => {
      if (zone === "karoline") {
        dog.zone = "karoline";
        dog.x = i === 0 ? 350 : 430;
        dog.y = 530;
      } else {
        dog.zone = "hood";
        dog.x = i === 0 ? 620 : 680;
        dog.y = i === 0 ? 600 : 610;
      }
      dog.tx = dog.x;
      dog.ty = dog.y;
    });
  }

  function tickYardDogs(dt) {
    const now = performance.now();
    yardDogs.forEach((dog) => {
      if (!dog.tx || now > dog.wanderAt) {
        if (dog.zone === "karoline") {
          dog.tx = 220 + Math.random() * 180;
          dog.ty = 420 + Math.random() * 120;
        } else if (Math.random() < 0.35) {
          dog.tx = 560 + Math.random() * 160;
          dog.ty = 590 + Math.random() * 50;
        } else {
          dog.tx = 600 + Math.random() * 100;
          dog.ty = 595 + Math.random() * 36;
        }
        dog.wanderAt = now + 1600 + Math.random() * 1400;
      }
      const vx = dog.tx - dog.x;
      const vy = dog.ty - dog.y;
      const dist = Math.hypot(vx, vy);
      if (dist > 3) {
        const step = 58 * dt;
        dog.x += (vx / dist) * step;
        dog.y += (vy / dist) * step;
      }
    });
  }

  function baaSheep(id) {
    const sheep = sheepHerd.find((s) => s.id === id) || sheepHerd[0];
    addBubble(sheep.id, "Bææææ!", sheep.x, sheep.y);
    sfx("baa");
  }

  function tickSheep(dt) {
    const now = performance.now();
    sheepHerd.forEach((sheep) => {
      if (!sheep.tx || now > sheep.wanderAt) {
        sheep.tx = sheep.homeX + (Math.random() * 36 - 18);
        sheep.ty = sheep.homeY + (Math.random() * 28 - 14);
        sheep.wanderAt = now + 2200 + Math.random() * 1800;
      }
      const vx = sheep.tx - sheep.x;
      const vy = sheep.ty - sheep.y;
      const dist = Math.hypot(vx, vy);
      if (dist > 2) {
        const step = 18 * dt;
        sheep.x += (vx / dist) * step;
        sheep.y += (vy / dist) * step;
      }
    });
  }

  function tickSheepNear() {
    if (!player || player.zone !== "hood") return;
    const near = sheepHerd.find((s) => Math.hypot(player.x - s.x, player.y - s.y) < 48);
    if (performance.now() < sheepBaaAt) return;
    if (near) {
      sheepBaaAt = performance.now() + 4200;
      baaSheep(near.id);
      return;
    }
    if (Math.random() < 0.012) {
      sheepBaaAt = performance.now() + 7000;
      baaSheep(sheepHerd[Math.floor(Math.random() * sheepHerd.length)].id);
    }
  }

  function tickWorldMood() {
    if (!player || performance.now() < worldMoodAt) return;
    worldMoodAt = performance.now() + 5200 + Math.random() * 2800;
    const lines = ["Koselig her!", "☕", "Så fint!", "♪", "Hei!"];
    const npcIds = Object.keys(npcs);
    if (npcIds.length && Math.random() < 0.7) {
      const npc = npcs[npcIds[Math.floor(Math.random() * npcIds.length)]];
      if (npc && npc.zone === player.zone) addBubble(npc.id, lines[Math.floor(Math.random() * lines.length)], npc.x, npc.y);
    }
    if (ludo && ludo.zone === player.zone && Math.random() < 0.45) addBubble(ludo.id, Math.random() < 0.5 ? "Voff!" : "❤️", ludo.x, ludo.y);
    yardDogs.forEach((dog) => {
      if (dog.zone === player.zone && Math.random() < 0.35) addBubble(dog.id, dog.kind === "pug" ? "Snøft!" : "Voff!", dog.x, dog.y);
    });
  }

  function playFootball() {
    if (!player) return;
    needs.fun = Math.min(100, needs.fun + 22);
    setAction(player, "Cheer", 1800);
    if (world3d && world3d.kickBall) world3d.kickBall();
    sfx("cheer");
    addBubble(player.id, "Mål!", player.x, player.y);
    toast("Skudd mot mål!");
  }

  function doHobby(kind) {
    if (!player) return;
    if (kind === "drink" && isTeen(player.slot)) {
      toast("Baren er berre for vaksne");
      return;
    }
    const spec = {
      paint: { fun: 16, clip: "Idle", bubble: "🎨", toast: "Du malte på staffeliet", sfx: "paint" },
      guitar: { fun: 18, clip: "Dance", bubble: "♪♫", toast: "Du spilte gitar", sfx: "music" },
      yoga: { fun: 14, clip: "Idle", bubble: "🧘", toast: "God økt på yogamatta", sfx: "yoga" },
      garden: { fun: 12, clip: "Idle", bubble: "🌱", toast: "Urtene fekk vatn", sfx: "water" },
      read: { fun: 12, clip: "Idle", bubble: "📖", toast: "Du las ei bok", sfx: "page" },
      study: { fun: 10, clip: "Idle", bubble: "✏️", toast: "Du studerte på biblioteket", sfx: "page" },
      drink: { fun: 16, clip: "Idle", bubble: "🍸", toast: "Ein drink i baren", sfx: "clink" },
      barchat: { fun: 10, clip: "Idle", bubble: "Prat i baren", toast: "God prat i baren", sfx: "chat" },
      art: { fun: 14, clip: "Idle", bubble: "🖼️", toast: "Du såg på kunsten", sfx: "page" },
      discuss: { fun: 12, clip: "Idle", bubble: "For ein utstilling!", toast: "De diskuterte utstillinga", sfx: "chat" },
      film: { fun: 20, clip: "Idle", bubble: "🎬", toast: "Filmen var nydeleg", sfx: "film" },
      popcorn: { fun: 10, clip: "Idle", bubble: "🍿", toast: "Popcorn kjøpt", sfx: "coin" },
      coffee: { fun: 12, clip: "Idle", bubble: "☕", toast: "God kaffi", sfx: "coffee" },
      bun: { fun: 10, clip: "Idle", bubble: "🥐", toast: "Du kjøpte ei bolle", sfx: "coin" },
      cafechat: { fun: 10, clip: "Idle", bubble: "Kos på kafé", toast: "Prat på kaféen", sfx: "chat" }
    }[kind];
    if (!spec) return;
    needs.fun = Math.min(100, needs.fun + spec.fun);
    if (kind === "yoga") needs.energy = Math.min(100, needs.energy + 8);
    if (kind === "coffee" || kind === "bun" || kind === "popcorn") needs.hunger = Math.min(100, (needs.hunger || 0) + 8);
    setAction(player, spec.clip, 1800);
    addBubble(player.id, spec.bubble, player.x, player.y);
    sfx(spec.sfx);
    toast(spec.toast);
  }

  function startYoga() {
    if (!player) return;
    target = null;
    if (player.zone === "hood") {
      player.x = 280;
      player.y = 1360;
    } else {
      player.x = 192;
      player.y = 613;
    }
    player.pose = "yoga";
    player.yogaPhase = "lotus";
    player.yogaUntil = performance.now() + 8000;
    player.face = 0;
    needs.fun = Math.min(100, needs.fun + 14);
    needs.energy = Math.min(100, needs.energy + 8);
    sfx("yoga");
    toast("Du gjør yoga på matta");
  }

  function tickYoga() {
    if (!player || player.pose !== "yoga") return;
    const left = (player.yogaUntil || 0) - performance.now();
    player.yogaPhase = left > 4000 ? "lotus" : "tree";
    if (left <= 0) {
      player.pose = null;
      player.yogaPhase = null;
      player.yogaUntil = 0;
    }
  }

  function doCafe(kind) {
    if (!player) return;
    if (player.zone !== "kafe") {
      toast("Gå inn på kaféen først");
      return;
    }
    const barista = townFolk().find((p) => p.id === "barista");
    if (kind === "cappuccino") {
      needs.fun = Math.min(100, needs.fun + 12);
      needs.hunger = Math.min(100, (needs.hunger || 0) + 8);
      addBubble(player.id, "☕ Cappuccino", player.x, player.y);
      if (barista) addBubble(barista.id, "Vær så god!", barista.x, barista.y);
      toast("Du bestilte en cappuccino");
      sfx("coffee");
    } else if (kind === "kanel") {
      needs.fun = Math.min(100, needs.fun + 10);
      needs.hunger = Math.min(100, (needs.hunger || 0) + 12);
      addBubble(player.id, "🥐 Kanelbolle", player.x, player.y);
      toast("Du kjøpte en kanelbolle");
      sfx("coin");
    } else if (kind === "cafesit") {
      player.x = 214;
      player.y = 478;
      player.pose = "sit";
      player.held = "both";
      player.face = Math.PI;
      target = null;
      needs.fun = Math.min(100, needs.fun + 14);
      needs.energy = Math.min(100, needs.energy + 12);
      needs.social = Math.min(100, needs.social + 10);
      needs.hunger = Math.min(100, (needs.hunger || 0) + 10);
      addBubble(player.id, "☕🥐", player.x, player.y);
      const guest = townFolk().find((p) => p.venue === "kafe" && p.seat);
      if (guest) addBubble(guest.id, "Skål for kaffen!", guest.x, guest.y);
      toast("Du sitter med kaffe og croissant");
      sfx("coffee");
    } else if (kind === "serve") {
      needs.fun = Math.min(100, needs.fun + 10);
      needs.social = Math.min(100, needs.social + 8);
      player.money += 18;
      updateHud();
      addBubble(player.id, "☕ Serverer", player.x, player.y);
      if (barista) addBubble(barista.id, "Takk for hjelpen!", barista.x, barista.y);
      toast("Du serverte kaffe og fikk 18 SK");
      sfx("coin");
    } else if (kind === "cafechat") {
      needs.social = Math.min(100, needs.social + 14);
      needs.fun = Math.min(100, needs.fun + 8);
      const guest = townFolk().find((p) => p.venue === "kafe");
      if (guest) addBubble(guest.id, "Så hyggelig her!", guest.x, guest.y);
      addBubble(player.id, "Prat på kaféen", player.x, player.y);
      toast("Du pratet med gjestene på kaféen");
      sfx("chat");
    } else if (kind === "barista") {
      if (barista) addBubble(barista.id, "Hva vil du ha i dag?", barista.x, barista.y);
      needs.social = Math.min(100, needs.social + 10);
      toast("Baristaen smiler og spør hva du vil ha");
      sfx("chat");
    }
  }

  function sitOnBench() {
    if (!player || player.zone !== "hood") return;
    player.pose = "sit";
    target = null;
    needs.fun = Math.min(100, needs.fun + 10);
    needs.energy = Math.min(100, needs.energy + 8);
    addBubble(player.id, "😌", player.x, player.y);
    toast("Du sitter på benken");
    sfx("sit");
  }

  function doJobTask(kind) {
    if (!player) return;
    const spec = {
      drill: { zone: "brann", fun: 16, energy: -4, bubble: "🚒 Øvelse", toast: "Brannøvelsen gikk bra", pay: 22 },
      patient: { zone: "sykehus", fun: 12, bubble: "🩺 Behandler", toast: "Du behandlet en pasient", pay: 24 },
      sortbooks: { zone: "bibliotek", fun: 10, bubble: "📚 Sorterer", toast: "Du sorterte bøkene", pay: 16 },
      filmvideo: { zone: "hood", fun: 18, bubble: "📱 Filmer", toast: "Influenser-videoen er klar", pay: 20 },
      advise: { zone: "bank", fun: 10, bubble: "🏦 Rådgir", toast: "Du rådgav en kunde", pay: 26 }
    }[kind];
    if (!spec) return;
    if (player.zone !== spec.zone) {
      toast("Gå til riktig sted først");
      return;
    }
    needs.fun = Math.min(100, needs.fun + spec.fun);
    if (spec.energy) needs.energy = Math.max(0, needs.energy + spec.energy);
    player.money += spec.pay;
    updateHud();
    setAction(player, "Wave", 1800);
    addBubble(player.id, spec.bubble, player.x, player.y);
    addFx(player.id, "+" + spec.pay + " SK");
    toast(spec.toast);
    sfx("coin");
  }

  function startDrive(id, cruise) {
    if (!player || player.zone !== "hood") {
      toast("Du kan kjøre bil ute i nabolaget");
      return;
    }
    const car = cars.find((c) => c.id === id) || cars[0];
    let wp = 0;
    let best = Infinity;
    ROAD_LOOP.forEach((point, i) => {
      const d = Math.hypot(point.x - car.x, point.y - car.y);
      if (d < best) { best = d; wp = i; }
    });
    drive = { id: car.id, cruise: !!cruise, tx: car.x, ty: car.y, wp: wp, speed: 0 };
    player.x = car.x;
    player.y = car.y;
    player.pose = null;
    player.held = null;
    target = null;
    updateHud();
    toast(cruise ? "Du kjører en runde i nabolaget" : "Du kjører " + car.name + ". Trykk dit du vil.");
    sfx("engine");
  }

  function tickDrive(dt, dx, dy) {
    if (!drive || !player) return;
    const car = cars.find((c) => c.id === drive.id);
    if (!car) return;
    const now = performance.now();
    dt = Math.min(0.25, Math.max(dt, (now - (drive.last || now)) / 1000 || dt));
    drive.last = now;
    if (dx || dy) {
      drive.cruise = false;
      drive.tx = car.x + dx * 80;
      drive.ty = car.y + dy * 80;
    } else if (drive.cruise) {
      const wp = ROAD_LOOP[drive.wp % ROAD_LOOP.length];
      drive.tx = wp.x;
      drive.ty = wp.y;
      if (Math.hypot(wp.x - car.x, wp.y - car.y) < 18) drive.wp += 1;
    }
    const vx = (drive.tx == null ? car.x : drive.tx) - car.x;
    const vy = (drive.ty == null ? car.y : drive.ty) - car.y;
    const dist = Math.hypot(vx, vy);
    const speed = 210;
    if (dist > 4) {
      car.x += (vx / dist) * speed * dt;
      car.y += (vy / dist) * speed * dt;
      car.x = Math.max(50, Math.min(1680, car.x));
      car.y = Math.max(40, Math.min(1520, car.y));
      car.rot = Math.atan2(vx, vy);
      drive.speed = speed;
    } else {
      drive.speed = 0;
    }
    player.x = car.x;
    player.y = car.y;
    player.face = car.rot;
    if (world3d && world3d.placeCar) world3d.placeCar(car.id, car.x, car.y, car.rot, drive.speed);
    if (drive.speed && Math.random() < 0.02) sfx("engine");
  }

  function parkCar() {
    if (!drive || !player) return;
    const car = cars.find((c) => c.id === drive.id);
    drive = null;
    player.pose = null;
    if (car && world3d && world3d.placeCar) world3d.placeCar(car.id, car.x, car.y, car.rot, 0);
    updateHud();
    toast("Du parkerte og gikk ut");
    sfx("tap");
  }

  function honkCar() {
    if (!player) return;
    addBubble(player.id, "Tut!", player.x, player.y);
    toast("Tut!");
    sfx("horn");
  }

  function swimPool() {
    if (!player) return;
    needs.hygiene = Math.min(100, needs.hygiene + 28);
    needs.fun = Math.min(100, needs.fun + 18);
    sfx("splash");
    addBubble(player.id, "💦", player.x, player.y);
    toast("Deilig bad i bassenget!");
  }

  function tickNpcs(dt) {
    const now = performance.now();
    Object.keys(npcs).forEach((slot) => {
      const npc = npcs[slot];
      if (!npc) return;
      if (pairLocked(npc) || (sickAct && npc.slot === sickAct.slot)) {
        npc.tx = npc.x;
        npc.ty = npc.y;
        return;
      }
      if (npc.invite && npc.zone === "hood") {
        npc.tx = npc.invite.x;
        npc.ty = npc.invite.y;
      } else if (!npc.tx || now > npc.wanderAt) {
        const homeSlot = SLOTS.find((s) => s.id === slot) || SLOTS[0];
        const home = HOUSES[homeSlot.house] || HOUSES.stine;
        if (npc.zone !== "hood") {
          npc.tx = 220 + Math.random() * 200;
          npc.ty = 280 + Math.random() * 220;
        } else if (slot === "gjest") {
          npc.tx = 940 + Math.random() * 50;
          npc.ty = 980 + Math.random() * 40;
        } else if (Math.random() < 0.42) {
          const spots = [
            HOUSES.kafe, HOUSES.bar, HOUSES.bibliotek, HOUSES.museum, HOUSES.kino,
            { doorX: 980, doorY: 980 },
            { doorX: 430, doorY: 1288 },
            { doorX: 1670, doorY: 760 }
          ];
          const spot = spots[Math.floor(Math.random() * spots.length)];
          npc.tx = spot.doorX + (Math.random() * 28 - 14);
          npc.ty = spot.doorY + 18 + Math.random() * 24;
        } else {
          npc.tx = home.doorX + (Math.random() * 90 - 45);
          npc.ty = home.doorY + 36 + Math.random() * 70;
        }
        npc.wanderAt = now + 2800 + Math.random() * 2400;
      }
      const vx = npc.tx - npc.x;
      const vy = npc.ty - npc.y;
      const dist = Math.hypot(vx, vy);
      if (dist > 4) {
        const step = 62 * dt;
        const nx = npc.x + (vx / dist) * step;
        const ny = npc.y + (vy / dist) * step;
        if (npc.zone === "hood") {
          if (!blockedHood(nx, npc.y)) npc.x = nx;
          if (!blockedHood(npc.x, ny)) npc.y = ny;
          keepOutOfFountain(npc);
        } else {
          if (!blockedRoom(nx, npc.y)) npc.x = nx;
          if (!blockedRoom(npc.x, ny)) npc.y = ny;
        }
      } else if (npc.invite && dist <= 4) {
        npc.invite = null;
      }
    });
  }

  async function refreshPreview() {
    const canvasPrev = $("preview");
    if (!canvasPrev || previewBusy) return;
    previewBusy = true;
    try {
      if (canvasPrev._stopPreview) canvasPrev._stopPreview();
      await renderPreview(canvasPrev, { model: modelFor(selectedSlot, selectedStyle), tint: selectedColor, look: lookFor(selectedSlot), scale: scaleFor(selectedSlot) });
    } catch (err) {
      console.warn("preview", err);
    }
    previewBusy = false;
  }

  let talk = null;

  function talkTopics() {
    const topics = [
      { id: "small", label: "Smalltalk" },
      { id: "house", label: "Huset & innredning" },
      { id: "family", label: "Familie & planer" },
      { id: "funny", label: "Fortell noe morsomt" }
    ];
    if (talk && (talk.slot === "sondre" || talk.slot === "johanne" || talk.slot === "karoline")) {
      topics.splice(2, 0, { id: "ludo", label: "Hunden Ludo" });
    }
    if (talk && talk.slot === "nusa") topics.splice(1, 0, { id: "football", label: "Fotball" });
    if (talk && canRomance(player.slot, talk.slot)) topics.push({ id: "flirt", label: "Flørt / date" });
    return topics;
  }

  function replyChips(topic) {
    const map = {
      small: ["Hvordan går det?", "Hva skjer i nabolaget?", "Har du hatt en fin dag?"],
      house: ["Hvordan er huset ditt?", "Tips til innredning?", "Skal vi pynte litt?"],
      ludo: ["Hvordan har Ludo det?", "Får han godbiter?", "Vil han leke apport?"],
      football: ["Hvem heier du på?", "Har du skåret mål i dag?", "Er norgedrakten klar?"],
      family: ["Hva skal vi gjøre i kveld?", "Vil du bli med på middag?", "Hvordan har familien det?"],
      funny: ["Fortell en vits", "Hva er det morsomste i dag?", "Kan du få meg til å le?"],
      flirt: ["Du ser fin ut i dag", "Vil du ta en kaffe?", "Skal vi se solnedgangen?"]
    };
    return map[topic] || map.small;
  }

  function personalityReply(slot, text, topic) {
    const t = String(text || "").toLowerCase();
    const rel = slot === "arve" ? 20 : relValue(slot);
    if (slot === "nusa") {
      if (/fotball|mål|kamp|norge|drakt/.test(t) || topic === "football") return "Jeg elsker fotball! Norgedrakten er klar, og jeg skal skåre mål på banen min.";
      if (/basseng|svøm|pool/.test(t)) return "Bassenget mitt er iskaldt og deilig. Hopp i når du vil!";
      if (/sau|bæ/.test(t)) return "Sauene mine sier bæææ hele dagen. De tror de er heiagjengen!";
      if (/hus|fotballhus/.test(t)) return "Huset mitt er en diger fotball. Umulig å bomme på døra!";
      return "Hei! Klar for en kamp, et bad eller en prat om landslaget?";
    }
    if (slot === "karoline") {
      if (/mops|pølse|dachshund|hund/.test(t)) return "Mops og Pølsehund er bestevennene mine! Mops er rund og Pølsehund er lang.";
      if (/ludo/.test(t)) return "Ludo er så søt! Jeg vil klappe ham hver dag.";
      if (/slott|rosa|pynt|innred/.test(t)) return "Slottet mitt må være rosa og koselig. Har du tips til puter og lys?";
      if (/musikk|skole|venn/.test(t)) return "Jeg hører på musikk og planlegger å pynte rommet med venninnene.";
      if (topic === "house") return "Jeg vil ha mer kunst og myke tepper i slottet. Vil du hjelpe meg?";
      return "Hei! Jeg er i godt humør. Skal vi prate om slottet eller finne på noe gøy?";
    }
    if (slot === "gerd" || slot === "einar") {
      if (/kaffe|kafé|kafe|bolle/.test(t)) return "Jeg tar gjerne en kopp på kaféen. En bolle ved vinduet er perfekt.";
      if (/bok|bibliotek|les/.test(t)) return "Biblioteket er blitt så lyst. Jeg låner ofte en roman der.";
      if (/hus|innred/.test(t)) return "Gerds hus skal være varmt og lyst, med eik, lin og god kaffe.";
      if (/flørt|fin|date|kyss/.test(t) && canRomance(player.slot, "gerd")) return "Du er lett å like. Skal vi ta en spasertur ned mot vannet?";
      if (topic === "funny") return "Jeg prøvde å vanne urtene og endte med våte sokker. Klassisk meg.";
      return "Hei. Fin dag for en kaffe, en bok eller bare en rolig prat. Hva tenker du på?";
    }
    if (slot === "sissel" || slot === "runar") {
      if (/henry|hus|gul/.test(t)) return "Henry er det gule huset vårt. Kom inn, det er varmt og lyst.";
      if (/bil|mercedes|elbil/.test(t)) return "Mercedes-elbilen står i oppkjørselen. Bare hopp inn og kjør en tur.";
      if (/middag|kaffe|mat/.test(t)) return "Vi har alltid plass ved spisebordet. Vil du ha kaffe?";
      return slot === "sissel" ? "Hei! Runar og jeg bor i Henry. Koselig at du kom innom." : "Hei. Sissel og jeg trives i det gule huset. Hva har du lyst til?";
    }
    if (slot === "sondre" || slot === "johanne") {
      if (/ludo|hund|godbit/.test(t)) return "Ludo er bortskjemt, ja. Han tror sofaen er hans.";
      if (/middag|kaffe|mat/.test(t)) return "Kom innom på middag! Vi setter fram noe godt og tenner lys.";
      if (/hus/.test(t)) return "Vi trives her. Det er varmt, lyst og alltid litt Ludo-hår på teppet.";
      return slot === "sondre" ? "Koselig å se deg. Johanne og jeg er hjemme, og Ludo logrer allerede." : "Så hyggelig! Vil du ha kaffe mens Ludo sjekker om du har godbiter?";
    }
    if (slot === "arve") {
      if (/lån|rente/.test(t)) return "I dag kan jeg friste med lån uten renter. Bare denne ene dagen, selvfølgelig.";
      if (/peng|spare|bank|lønn|simkron/.test(t)) return "Spar litt hver uke, så vokser SimKroner-kontoen penere enn du tror.";
      if (/hus|eiendom/.test(t)) return "Nabolaget er ettertraktet. Et hus med sjøgløtt ville vært en god investering.";
      return "Velkommen til SimBanken. Jeg er Arve, og jeg elsker en god prat om penger og planer.";
    }
    if (rel > 40) return "Så fint å prate med deg. Jeg blir glad av det.";
    return "Hyggelig å snakke med deg. Fortell mer!";
  }

  function renderTalk() {
    if (!talk) return;
    $("talkName").textContent = talk.name;
    $("talkLog").innerHTML = talk.log.map((m) =>
      '<div class="talk-line' + (m.me ? " me" : "") + '"><strong>' + escapeHtml(m.name) + ":</strong> " + escapeHtml(m.text) + "</div>"
    ).join("");
    $("talkLog").scrollTop = $("talkLog").scrollHeight;
    $("talkTopics").innerHTML = talkTopics().map((t) =>
      '<button type="button" data-topic="' + t.id + '">' + t.label + "</button>"
    ).join("");
    $("talkReplies").innerHTML = replyChips(talk.topic).map((line) =>
      '<button type="button" data-reply="chip">' + escapeHtml(line) + "</button>"
    ).join("");
  }

  function startTalk(other) {
    if (!player || !other) return;
    talk = { id: other.id, slot: other.slot, name: other.name, topic: "small", log: [] };
    const hello = personalityReply(other.slot, "hei", "small");
    talk.log.push({ name: other.name, text: hello });
    addBubble(other.id, hello, other.x, other.y);
    setAction(player, "Talk", 2400);
    setAction(other, "Talk", 2400);
    if (world3d) {
      player.face = world3d.faceToward(player.id, other.x, other.y, player.zone);
      other.face = world3d.faceToward(other.id, player.x, player.y, other.zone || player.zone);
    }
    renderTalk();
    openSheet("talkSheet");
  }

  function chooseTopic(topic) {
    if (!talk) return;
    if (topic === "flirt" && !canRomance(player.slot, talk.slot)) return;
    talk.topic = topic;
    renderTalk();
  }

  function sayTalk(kind, text) {
    if (!player || !talk) return;
    const clean = String(text || "").trim().slice(0, 120);
    if (!clean) return;
    if (talk.topic === "flirt" && !canRomance(player.slot, talk.slot)) talk.topic = "small";
    talk.log.push({ name: player.name, text: clean, me: true });
    addBubble(player.id, clean, player.x, player.y);
    sfx("chat");
    const live = liveBySlot(talk.slot);
    if (live) {
      FamilieNet.send("chat", { id: player.id, name: player.name, text: clean, x: player.x, y: player.y, zone: player.zone });
    }
    const reply = live ? null : personalityReply(talk.slot, clean + " " + talk.topic, talk.topic);
    if (reply) {
      talk.log.push({ name: talk.name, text: reply });
      const other = findPerson(talk.id) || { id: talk.id, x: player.x, y: player.y };
      addBubble(talk.id, reply, other.x, other.y);
      setAction(other, /vits|le|morsom/.test(clean) ? "Laugh" : "Talk", 2400);
    }
    needs.social = Math.min(100, needs.social + 8);
    if (talk.slot !== "arve") bumpRel(talk.slot, 3);
    if (talk.topic === "flirt" && canRomance(player.slot, talk.slot)) bumpRomance(talk.slot, 6);
    addFx(player.id, "+Sosialt");
    setAction(player, "Talk", 2200);
    renderTalk();
    persist();
  }

  function unlockAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function tone(freq, dur, type, gain, when) {
    if (!audioCtx || muted) return;
    const t0 = audioCtx.currentTime + (when || 0);
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain || 0.05, t0 + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function sfx(kind) {
    if (muted) return;
    unlockAudio();
    if (!audioCtx) return;
    if (kind === "tap") tone(620, 0.08, "triangle", 0.04);
    if (kind === "chat") { tone(740, 0.1, "sine", 0.045); tone(980, 0.12, "sine", 0.035, 0.08); }
    if (kind === "coin") { tone(880, 0.1, "triangle", 0.05); tone(1320, 0.16, "triangle", 0.04, 0.08); }
    if (kind === "fanfare") { tone(523, 0.12, "sine", 0.05); tone(659, 0.12, "sine", 0.05, 0.1); tone(784, 0.22, "sine", 0.05, 0.2); }
    if (kind === "kiss") { tone(523, 0.16, "sine", 0.04); tone(659, 0.2, "sine", 0.035, 0.1); tone(784, 0.28, "triangle", 0.03, 0.2); }
    if (kind === "cook") { tone(420, 0.06, "square", 0.025); tone(640, 0.08, "triangle", 0.03, 0.07); }
    if (kind === "sit") tone(180, 0.12, "sine", 0.04);
    if (kind === "bark") { tone(520, 0.08, "square", 0.03); tone(390, 0.1, "square", 0.025, 0.09); }
    if (kind === "baa") { tone(280, 0.18, "sawtooth", 0.035); tone(240, 0.22, "sawtooth", 0.03, 0.16); tone(210, 0.28, "triangle", 0.025, 0.34); }
    if (kind === "cheer") { tone(523, 0.1, "square", 0.04); tone(659, 0.12, "square", 0.035, 0.1); tone(784, 0.2, "triangle", 0.04, 0.2); }
    if (kind === "splash") { tone(420, 0.08, "sine", 0.03); tone(280, 0.14, "triangle", 0.03, 0.06); tone(180, 0.16, "sine", 0.025, 0.14); }
    if (kind === "nausea") { tone(310, 0.16, "sawtooth", 0.03); tone(240, 0.18, "sawtooth", 0.028, 0.12); tone(180, 0.22, "triangle", 0.025, 0.28); }
    if (kind === "wedding") { tone(523, 0.14, "sine", 0.05); tone(659, 0.14, "sine", 0.05, 0.12); tone(784, 0.16, "sine", 0.05, 0.24); tone(1046, 0.32, "triangle", 0.045, 0.38); }
    if (kind === "paint") { tone(520, 0.08, "triangle", 0.03); tone(680, 0.1, "sine", 0.025, 0.08); }
    if (kind === "music") { tone(392, 0.12, "triangle", 0.04); tone(494, 0.12, "triangle", 0.035, 0.1); tone(587, 0.18, "sine", 0.03, 0.2); }
    if (kind === "yoga") { tone(220, 0.2, "sine", 0.03); tone(330, 0.24, "sine", 0.025, 0.16); }
    if (kind === "water") { tone(640, 0.08, "sine", 0.025); tone(420, 0.12, "triangle", 0.02, 0.06); }
    if (kind === "page") tone(480, 0.08, "triangle", 0.025);
    if (kind === "clink") { tone(980, 0.08, "sine", 0.035); tone(1240, 0.1, "sine", 0.025, 0.05); }
    if (kind === "film") { tone(196, 0.16, "sine", 0.03); tone(247, 0.2, "triangle", 0.025, 0.12); }
    if (kind === "coffee") { tone(340, 0.1, "triangle", 0.03); tone(510, 0.12, "sine", 0.025, 0.08); }
    if (kind === "engine") { tone(90, 0.12, "sawtooth", 0.02); tone(140, 0.1, "square", 0.012, 0.04); }
    if (kind === "horn") { tone(420, 0.16, "square", 0.05); tone(520, 0.16, "square", 0.04, 0.02); }
    if (kind === "sit") tone(280, 0.08, "triangle", 0.03);
  }

  function boot() {
    const saved = loadSave();
    if (saved && saved.player) {
      selectedSlot = saved.player.slot || "stine";
      selectedColor = saved.player.color || selectedColor;
      selectedStyle = saved.player.style || ((SLOTS.find((s) => s.id === selectedSlot) || {}).style) || "short";
      if (saved.player.slot === "gjest") $("guestName").value = saved.player.name || "";
    }
    try { muted = localStorage.getItem("simliv-familie-mute") === "1"; } catch (e) {}
    if ($("btnSound")) $("btnSound").textContent = muted ? "Lyd av" : "Lyd på";
    renderLobby();
    bind();
    resize();
    refreshPreview();
  }

  window.SimLivFamilie = {
    joinSlot: function (slot) { selectedSlot = slot; return join(); },
    enterHouse: enterHouse,
    exitHouse: exitHouse,
    sendChat: sendChat,
    getPlayer: function () { return player; },
    getHouses: function () { return houses; },
    isLive: function () { return FamilieNet.isConnected(); },
    getFamily: function () { return familyPeople(); },
    getRels: function () { return rels; },
    getNeeds: function () { return needs; },
    pickAt: function (x, y) { return world3d ? world3d.hitPick(x, y) : null; },
    openPieFor: function (id) {
      const p = id === "ludo" ? ludo : findPerson(id);
      if (!p || !world3d) return;
      const s = world3d.project(p.x, p.y, player.zone);
      const rect = canvas.getBoundingClientRect();
      openPie({ type: p.id === "arve" ? "arve" : (p.pet ? "dog" : "sim"), id: p.id }, rect.left + s.x, rect.top + s.y);
    },
    getLife: function () { return { romance: romance, life: life, ludo: ludo }; },
    canRomance: canRomance,
    doRomance: doRomance,
    doPet: doPet,
    sitOnSofa: sitOnSofa,
    lieOnBed: lieOnBed,
    startTalk: startTalk,
    sayTalk: sayTalk,
    getTalk: function () { return talk; },
    setRomance: function (slot, value) { if (!player) return; romance[relKey(player.slot, slot)] = value; },
    setLifeStatus: setLifeStatus,
    startPair: function (kind, id) { startPair(kind, findPerson(id)); },
    getPair: function () { return pairAct; },
    tryBaby: function (id) { tryBaby(findPerson(id)); },
    startWedding: function (id) { startWedding(findPerson(id), true); },
    getWedding: function () { return life.wedding; },
    advanceTrimester: advanceTrimester,
    startBirth: startBirth,
    nameBaby: nameBaby,
    careBaby: careBaby,
    jumpToPlace: jumpToPlace,
    lookTown: function () {
      if (!world3d || !player || player.zone !== "hood") return;
      world3d.userCam = true;
      world3d.userCamUntil = performance.now() + 12000;
      world3d.controls.target.set(0, 1.2, 2);
      world3d.camera.position.set(6, 46, 52);
      world3d.camera.lookAt(0, 1.2, 2);
      world3d.controls.update();
    },
    startYoga: startYoga,
    startDrive: startDrive,
    parkCar: parkCar,
    wearOutfit: wearOutfit,
    renderFolk: renderFolk,
    setHousehold: setHousehold,
    findSim: findSim,
    sitCafe: function () { doCafe("cafesit"); },
    chooseCareer: chooseCareer,
    goToWork: goToWork,
    getCareer: function () { return player ? { id: player.careerId, careers: player.careers, followers: player.followers, working: !!workAct } : null; }
  };

  boot();
})();
