/** SimBanken — fictional in-game bank and personal-finance lessons. */

export const LEARN_CARDS = [
  {
    title: "Renters rente",
    text: "Når du får rente på sparepengene, får du senere rente også på den renta. Små beløp vokser mer jo lenger de får stå i fred."
  },
  {
    title: "Bufferkonto",
    text: "En buffer er penger til uventede ting, som en ødelagt vaskemaskin. Da slipper du dyrt kredittkort når noe ryker."
  },
  {
    title: "Indeksfond",
    text: "Et indeksfond eier litt av mange selskaper. Verdien svinger, men over tid har brede fond ofte gitt høyere avkastning enn sparekonto."
  },
  {
    title: "Effektiv rente",
    text: "Effektiv rente viser hva lånet faktisk koster når gebyrer og renters rente er med. Sammenlign alltid effektiv rente, ikke bare den lokkende reklamen."
  },
  {
    title: "50/30/20-regelen",
    text: "En tommelfingerregel: omtrent 50 % av nettolønnen til nødvendigheter, 30 % til det som er gøy, og 20 % til sparing og nedbetaling av dyr gjeld."
  },
  {
    title: "Familieøkonomi",
    text: "Når dere får barn, kommer barnetrygd inn som fast inntekt. Sett av litt til bleier og mat først, så sparer dere resten av støtten i stedet for å bruke alt med en gang."
  }
];

export const DILEMMAS = [
  {
    id: "washer",
    q: "Vaskemaskinen ryker (2 500 kr): bruke bufferkonto eller dyrt kredittkort?",
    choices: [
      { id: "buffer", label: "Bruk bufferkonto", good: true },
      { id: "card", label: "Bruk kredittkort", good: false }
    ],
    why: "Bufferen er laget for slike smell. Kredittkort med høy rente gjør at 2 500 kr fort blir dyrere enn selve maskinen."
  },
  {
    id: "market",
    q: "Børsen faller 8 % i dag: selge i panikk eller beholde indeksfondet?",
    choices: [
      { id: "hold", label: "Behold fondet", good: true },
      { id: "sell", label: "Selg i panikk", good: false }
    ],
    why: "Indeksfond er langsiktig. Å sitte rolig i båten unngår at du låser inn tapet akkurat når markedet er nede."
  },
  {
    id: "bonus",
    q: "Ekstra bonus på 3 000 kr: nedbetale forbrukslån på 22 % rente eller bruke på pynt?",
    choices: [
      { id: "debt", label: "Nedbetal lånet", good: true },
      { id: "decor", label: "Kjøp pynt", good: false }
    ],
    why: "22 % rente er dyr gjeld. Å betale den ned er nesten som å få 22 % sikker avkastning på pengene."
  }
];

export function defaultBank() {
  return {
    buffer: 400,
    indexUnits: 0,
    indexPrice: 100,
    indexCost: 0,
    homeLoan: 0,
    consumerLoan: 1800,
    lastDay: 1,
    interestEarned: 0,
    savedTotal: 0,
    spentDecor: 0,
    dilemmaDay: 0,
    dilemmaId: null,
    lastWhy: "",
    tab: "konto"
  };
}

export function formatKr(n) {
  const v = Math.round(n);
  const sign = v < 0 ? "−" : "";
  return sign + Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " kr";
}

export function netWorth(state) {
  const b = state.bank;
  return state.money + b.buffer + b.indexUnits * b.indexPrice - b.homeLoan - b.consumerLoan;
}

export function savingsRate(state) {
  const b = state.bank;
  const assets = Math.max(0, state.money) + b.buffer + b.indexUnits * b.indexPrice;
  if (assets <= 0) return 0;
  return Math.round(((b.buffer + b.indexUnits * b.indexPrice) / assets) * 100);
}

export function grossShift(careerPay, ambitious) {
  let pay = careerPay * 6;
  if (ambitious) pay = Math.round(pay * 1.15);
  return pay;
}

export function taxOf(gross) {
  return Math.round(gross * 0.22);
}

export function dailyBills() {
  return { power: 42, fixed: 38, total: 80 };
}

function clampMoney(n) {
  return Math.max(0, Math.round(n * 100) / 100);
}

export function transfer(state, from, to, amount) {
  const b = state.bank;
  amount = Math.round(amount);
  if (amount <= 0) return "Skriv inn et beløp.";
  if (from === "bruk") {
    if (state.money < amount) return "Ikke nok på brukskontoen.";
    state.money -= amount;
  } else if (from === "buffer") {
    if (b.buffer < amount) return "Ikke nok på bufferkontoen.";
    b.buffer -= amount;
  } else return "Ukjent konto.";

  if (to === "bruk") state.money += amount;
  else if (to === "buffer") {
    b.buffer += amount;
    b.savedTotal += amount;
  } else return "Ukjent konto.";
  return null;
}

export function buyIndex(state, amount) {
  amount = Math.round(amount);
  if (amount <= 0) return "Velg et beløp.";
  if (state.money < amount) return "Ikke nok på brukskontoen.";
  const units = amount / state.bank.indexPrice;
  state.money -= amount;
  state.bank.indexUnits += units;
  state.bank.indexCost += amount;
  state.bank.savedTotal += amount;
  return null;
}

export function sellIndex(state, amount) {
  const value = state.bank.indexUnits * state.bank.indexPrice;
  amount = Math.min(Math.round(amount), Math.round(value));
  if (amount <= 0) return "Du har ikke indeksfond å selge.";
  const units = amount / state.bank.indexPrice;
  state.bank.indexUnits = Math.max(0, state.bank.indexUnits - units);
  state.money += amount;
  return null;
}

export function takeLoan(state, kind) {
  if (kind === "home") {
    if (state.bank.homeLoan > 0) return "Du har allerede et boliglån.";
    state.bank.homeLoan = 5000;
    state.money += 5000;
    return null;
  }
  if (kind === "consumer") {
    if (state.bank.consumerLoan > 0) return "Du har allerede et forbrukslån.";
    state.bank.consumerLoan = 2000;
    state.money += 2000;
    return null;
  }
  return "Ukjent lån.";
}

export function payLoan(state, kind, amount) {
  amount = Math.round(amount);
  const key = kind === "home" ? "homeLoan" : "consumerLoan";
  if (state.bank[key] <= 0) return "Ingen gjeld å betale.";
  amount = Math.min(amount, Math.ceil(state.bank[key]), Math.floor(state.money));
  if (amount <= 0) return "Ikke nok på brukskontoen.";
  state.money -= amount;
  state.bank[key] = clampMoney(state.bank[key] - amount);
  return null;
}

export function advanceBankDay(state) {
  const b = state.bank;
  if (b.lastDay === state.day) return { interest: 0, bills: 0, market: 0, unpaid: false };
  b.lastDay = state.day;

  const brukRate = 0.005 / 365;
  const bufferRate = 0.038 / 365;
  const brukInt = state.money * brukRate;
  const bufInt = b.buffer * bufferRate;
  state.money += brukInt;
  b.buffer += bufInt;
  const interest = brukInt + bufInt;
  b.interestEarned += interest;

  const shock = (Math.random() - 0.48) * 0.024;
  const drift = 0.00028;
  const prev = b.indexPrice;
  b.indexPrice = Math.max(40, prev * (1 + drift + shock));
  const market = b.indexPrice - prev;

  const homeInt = b.homeLoan * (0.042 / 365);
  const consInt = b.consumerLoan * (0.22 / 365);
  b.homeLoan += homeInt;
  b.consumerLoan += consInt;

  let bills = dailyBills().total;
  if (state.family && state.family.baby) bills += 36;
  if (state.family && state.family.baby && state.day % 7 === 0) {
    state.money += 1766;
  }
  let unpaid = false;
  if (state.money >= bills) state.money -= bills;
  else if (state.money + b.buffer >= bills) {
    const rest = bills - state.money;
    state.money = 0;
    b.buffer -= rest;
  } else {
    unpaid = true;
    b.consumerLoan += bills;
    state.money = 0;
  }

  state.money = clampMoney(state.money);
  b.buffer = clampMoney(b.buffer);
  return { interest, bills, market, unpaid, homeInt, consInt };
}

export function pickDilemma(state) {
  if (state.bank.dilemmaDay === state.day) return null;
  return DILEMMAS[(state.day - 1) % DILEMMAS.length];
}

export function applyDilemma(state, dilemma, choiceId) {
  const choice = dilemma.choices.find((c) => c.id === choiceId);
  if (!choice) return { ok: false, why: "" };
  state.bank.dilemmaDay = state.day;
  state.bank.dilemmaId = dilemma.id;
  state.bank.lastWhy = dilemma.why;

  if (dilemma.id === "washer") {
    if (choice.good) {
      if (state.bank.buffer >= 2500) state.bank.buffer -= 2500;
      else if (state.money >= 2500) state.money -= 2500;
      else {
        const need = 2500 - state.bank.buffer;
        state.bank.buffer = 0;
        state.money = Math.max(0, state.money - need);
      }
    } else {
      state.bank.consumerLoan += 2500;
    }
  } else if (dilemma.id === "market") {
    if (!choice.good && state.bank.indexUnits > 0) {
      state.money += state.bank.indexUnits * state.bank.indexPrice;
      state.bank.indexUnits = 0;
    }
  } else if (dilemma.id === "bonus") {
    state.money += 3000;
    if (choice.good) {
      const pay = Math.min(3000, state.bank.consumerLoan, state.money);
      state.money -= pay;
      state.bank.consumerLoan = clampMoney(state.bank.consumerLoan - pay);
    } else {
      state.money -= Math.min(3000, state.money);
      state.bank.spentDecor += 3000;
    }
  }
  return { ok: choice.good, why: dilemma.why };
}

function xferRow(kind, allLabel) {
  return (
    '<div class="xfer">' +
    '<button type="button" data-xfer="' + kind + '" data-amt="500">+500 kr</button>' +
    '<button type="button" data-xfer="' + kind + '" data-amt="1000">+1 000 kr</button>' +
    '<button type="button" data-xfer="' + kind + '" data-amt="all">' + allLabel + "</button>" +
    "</div>"
  );
}

export function renderBank(state, careerTitle, careerPay) {
  const b = state.bank;
  const tab = b.tab || "konto";
  if (tab === "budsjett") return renderBudget(state, careerTitle, careerPay);
  if (tab === "lan") return renderLoans(state);
  if (tab === "laer") return renderLearn(state);
  return renderAccounts(state);
}

function renderAccounts(state) {
  const b = state.bank;
  const indexVal = b.indexUnits * b.indexPrice;
  const gain = indexVal - b.indexCost;
  return (
    '<div class="bank-card"><h3>Brukskonto</h3><div class="bank-amt">' + formatKr(state.money) +
    '</div><p class="bank-note">Daglige kjøp og regninger. Lav rente, 0,5 % i året.</p>' +
    '<button type="button" class="hud-btn" data-advisor="1">Snakk med Arve</button></div>' +
    '<div class="bank-card"><h3>Bufferkonto</h3><div class="bank-amt">' + formatKr(b.buffer) +
    '</div><p class="bank-note">Nødpenger med 3,8 % rente. Hittil opptjent ' + formatKr(b.interestEarned) +
    " i renters rente.</p>" +
    "<p>Flytt fra brukskonto:</p>" + xferRow("toBuffer", "Alt") +
    "<p>Flytt tilbake:</p>" + xferRow("toBruk", "Alt") + "</div>" +
    '<div class="bank-card"><h3>Indeksfond</h3><div class="bank-amt">' + formatKr(indexVal) +
    '</div><p class="bank-note">Kurs ' + b.indexPrice.toFixed(2) + " · " +
    (gain >= 0 ? "Opp " : "Ned ") + formatKr(Math.abs(gain)) +
    ". Svinger mer, og er ment å eies lenge.</p>" +
    "<p>Kjøp fond:</p>" + xferRow("buyIndex", "Alt") +
    "<p>Selg fond:</p>" + xferRow("sellIndex", "Alt") + "</div>" +
    dilemmaBlock(state)
  );
}

function renderBudget(state, careerTitle, careerPay) {
  const gross = grossShift(careerPay, false);
  const tax = taxOf(gross);
  const net = gross - tax;
  const bills = dailyBills();
  return (
    '<div class="bank-card"><h3>Lønnsslipp</h3>' +
    row("Stilling", careerTitle) +
    row("Bruttolønn / skift", formatKr(gross)) +
    row("Skatt 22 %", "− " + formatKr(tax)) +
    row("Nettolønn", formatKr(net)) +
    '<p class="bank-note">Jobbskift utbetaler nettolønn til brukskontoen. Skatten trekkes med en gang, så du ser hva du faktisk har å rutte med.</p></div>' +
    '<div class="bank-card"><h3>Faste utgifter hver dag</h3>' +
    row("Strøm", formatKr(bills.power)) +
    row("Faste utgifter", formatKr(bills.fixed)) +
    row("Sum", formatKr(bills.total)) +
    (state.family && state.family.baby ? row("Bleier og babymat", formatKr(36)) : "") +
    (state.family && state.family.baby ? row("Barnetrygd hver 7. dag", "+ " + formatKr(1766)) : "") +
    row("Sparerate", savingsRate(state) + " %") +
    '<p class="bank-note">Sparerate er andelen av pengene dine som står på buffer eller i indeksfond. 50/30/20-regelen minner deg på å sette av noe før du bruker resten.</p></div>'
  );
}

function renderLoans(state) {
  const b = state.bank;
  const homeDay = b.homeLoan * (0.042 / 365);
  const consDay = b.consumerLoan * (0.22 / 365);
  return (
    '<div class="bank-card"><h3>Bolig- / oppussingslån</h3>' +
    row("Restgjeld", formatKr(b.homeLoan)) +
    row("Rente", "4,2 %") +
    row("Rentekost per dag", formatKr(homeDay)) +
    '<p class="bank-note">Lav rente. Passer til store, varige ting — ikke til småting du fort angrer på.</p>' +
    (b.homeLoan <= 0
      ? '<button type="button" class="hud-btn" data-loan="take-home">Ta opp 5 000 kr</button>'
      : xferRow("payHome", "Alt")) +
    "</div>" +
    '<div class="bank-card"><h3>Forbrukslån / kredittkort</h3>' +
    row("Restgjeld", formatKr(b.consumerLoan)) +
    row("Rente", "22 %") +
    row("Rentekost per dag", formatKr(consDay)) +
    '<p class="bank-note">Høy effektiv rente. 1 800 kr i forbrukslån koster mer per dag enn hele bufferkontoen tjener.</p>' +
    (b.consumerLoan <= 0
      ? '<button type="button" class="hud-btn ghost" data-loan="take-consumer">Ta opp 2 000 kr</button>'
      : xferRow("payConsumer", "Alt")) +
    "</div>"
  );
}

function renderLearn(state) {
  return (
    LEARN_CARDS.map((c) => '<button type="button" class="learn-card"><strong>' + c.title + "</strong><span>" + c.text + "</span></button>").join("") +
    dilemmaBlock(state)
  );
}

function dilemmaBlock(state) {
  const d = pickDilemma(state) || DILEMMAS.find((x) => x.id === state.bank.dilemmaId);
  if (!d) return "";
  if (state.bank.dilemmaDay === state.day && state.bank.lastWhy) {
    return '<div class="bank-card dilemma"><h3>Dagens valg</h3><p class="why">' + state.bank.lastWhy + "</p></div>";
  }
  return (
    '<div class="bank-card dilemma"><h3>' + d.q + "</h3>" +
    d.choices.map((c) => '<button type="button" data-dilemma="' + d.id + '" data-choice="' + c.id + '">' + c.label + "</button>").join("") +
    "</div>"
  );
}

function row(k, v) {
  return '<div class="budget-row"><span>' + k + "</span><strong>" + v + "</strong></div>";
}
