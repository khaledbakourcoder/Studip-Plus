// Weboberfläche (View im MVC-Muster). Alle Inhalte aus Stud.IP werden als Text eingefügt, nie als HTML.
"use strict";

const zustand = {
  status: null,
  module: [],
  neuFilter: { typ: "", modul: "", nurUngelesen: false },
  dateiFilter: {},
};

// --- Hilfen ----------------------------------------------------------------------------

async function api(pfad, optionen = {}) {
  const methode = optionen.method || "GET";
  const kopf = { Accept: "application/json" };
  if (methode !== "GET") {
    kopf["X-StudIP-Tutor"] = "1";
    kopf["Content-Type"] = "application/json";
  }
  const antwort = await fetch(pfad, {
    method: methode,
    headers: kopf,
    body: optionen.body === undefined ? undefined : JSON.stringify(optionen.body),
  });
  let daten = null;
  try {
    daten = await antwort.json();
  } catch {
    daten = null;
  }
  if (!antwort.ok) {
    let text = (daten && (daten.fehler || daten.detail)) || `Fehler ${antwort.status}`;
    if (Array.isArray(text)) text = "Eingabe ungültig";
    else if (daten && daten.fehler && typeof daten.detail === "string" && antwort.status !== 503) text = `${daten.fehler} (${daten.detail})`;
    const fehler = new Error(text);
    fehler.status = antwort.status;
    fehler.detail = daten && typeof daten.detail === "string" ? daten.detail : "";
    throw fehler;
  }
  return daten;
}

function el(tag, attribute = {}, ...kinder) {
  const knoten = document.createElement(tag);
  for (const [name, wert] of Object.entries(attribute || {})) {
    if (wert === null || wert === undefined || wert === false) continue;
    if (name.startsWith("on")) knoten.addEventListener(name.slice(2), wert);
    else if (name === "class") knoten.className = wert;
    else knoten.setAttribute(name, wert === true ? "" : String(wert));
  }
  for (const kind of kinder.flat(Infinity)) {
    if (kind === null || kind === undefined || kind === false) continue;
    knoten.append(kind instanceof Node ? kind : document.createTextNode(String(kind)));
  }
  return knoten;
}

function symbol(...pfade) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const d of pfade) {
    const pfad = document.createElementNS(ns, "path");
    pfad.setAttribute("d", d);
    svg.append(pfad);
  }
  return svg;
}

const enc = encodeURIComponent;
const TYP_NAME = { DATEI: "Datei", ANKUENDIGUNG: "Ankündigung", NACHRICHT: "E-Mail" };

function gleicherTag(a, b) {
  return a.toDateString() === b.toDateString();
}
function uhr(d) {
  return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}
function kurzdatum(d) {
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}
function wann(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const jetzt = new Date();
  if (gleicherTag(d, jetzt)) return "heute " + uhr(d);
  const gestern = new Date(jetzt);
  gestern.setDate(jetzt.getDate() - 1);
  if (gleicherTag(d, gestern)) return "gestern";
  return kurzdatum(d);
}
function langesDatum(d) {
  return d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
}
function terminText(t) {
  if (!t) return "–";
  const d = new Date(t.beginn);
  const heute = new Date();
  const tag = gleicherTag(d, heute) ? "heute" : d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
  return `${tag} ${uhr(d)}`;
}
function gruppeVon(iso) {
  const d = new Date(iso);
  const jetzt = new Date();
  if (gleicherTag(d, jetzt)) return "Heute";
  const gestern = new Date(jetzt);
  gestern.setDate(jetzt.getDate() - 1);
  if (gleicherTag(d, gestern)) return "Gestern";
  const montag = new Date(jetzt);
  montag.setHours(0, 0, 0, 0);
  montag.setDate(montag.getDate() - ((montag.getDay() + 6) % 7));
  return d >= montag ? "Diese Woche" : "Älter";
}

let hinweisZeit = null;
function hinweis(text, fehler = false) {
  const box = document.getElementById("hinweis");
  box.textContent = text;
  box.classList.toggle("fehler-hinweis", fehler);
  box.hidden = false;
  clearTimeout(hinweisZeit);
  hinweisZeit = setTimeout(() => (box.hidden = true), fehler ? 7000 : 4000);
}

function kopfzeile(titel, unterzeile, { kuerzel = null, rechts = null } = {}) {
  return el(
    "header",
    { class: "kopf" },
    el("div", { class: "kopf-links" }, kuerzel ? el("span", { class: "abzeichen voll", "aria-hidden": "true" }, kuerzel) : null,
      el("div", {}, el("h1", {}, titel), unterzeile ? el("p", {}, unterzeile) : null)),
    rechts,
  );
}

function karte(titel, inhalt, rechts = null, id = null) {
  const kopfId = id || "k-" + Math.random().toString(36).slice(2);
  return el("section", { class: "karte", "aria-labelledby": kopfId },
    el("div", { class: "karte-kopf" }, el("h2", { id: kopfId }, titel), rechts), inhalt);
}

async function dateiOeffnen(id) {
  try {
    await api(`/api/dateien/${enc(id)}/oeffnen`, { method: "POST" });
    hinweis("Datei wird mit dem Standardprogramm geöffnet.");
  } catch (fehler) {
    hinweis(fehler.message, true);
  }
}

// --- Navigation --------------------------------------------------------------------------

async function navigationLaden() {
  const [daten, status] = await Promise.all([api("/api/module"), api("/api/status")]);
  zustand.module = daten.module;
  zustand.status = status;
  document.getElementById("zahl-neu").textContent = daten.ungelesen_gesamt || "";
  document.getElementById("modulliste").replaceChildren(
    ...daten.module.map((m) =>
      el("li", {}, el("a", { href: `#/modul/${enc(m.id)}`, "data-modul": m.id, title: m.name },
        el("span", { class: "abzeichen", "aria-hidden": "true" }, m.kuerzel),
        el("span", { class: "wachsen" }, el("span", { class: "modulname" }, m.name),
          el("span", { class: "modulmeta" }, m.ungelesen ? `${m.ungelesen} neu` : "nichts Neues")))),
    ),
  );
  document.getElementById("stand").textContent = status.letzter_sync ? `Stand ${wann(status.letzter_sync)}` : "Noch nicht synchronisiert";
  navigationMarkieren();
}

function navigationMarkieren() {
  const teile = location.hash.replace(/^#\/?/, "").split("/");
  const ansicht = teile[0] === "neuigkeiten" ? "neuigkeiten" : teile[0] === "dateien" ? "dateien" : teile[0] === "modul" ? "" : "tag";
  for (const a of document.querySelectorAll(".ansichten a")) {
    if (a.dataset.ansicht === ansicht) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  for (const a of document.querySelectorAll(".modulliste a")) {
    if (teile[0] === "modul" && a.dataset.modul === decodeURIComponent(teile[1] || "")) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

async function zeigen() {
  const teile = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const inhalt = document.getElementById("inhalt");
  navigationMarkieren();
  try {
    if (teile[0] === "neuigkeiten") await neuigkeitenZeigen(inhalt);
    else if (teile[0] === "dateien") await dateienZeigen(inhalt, teile[1]);
    else if (teile[0] === "modul" && teile[1]) await modulZeigen(inhalt, teile[1]);
    else await meinTagZeigen(inhalt);
  } catch (fehler) {
    inhalt.replaceChildren(el("div", { class: "leer" }, el("p", {}, `Fehler: ${fehler.message}`)));
  }
}

function fortschrittZeigen(f) {
  const box = document.getElementById("fortschritt");
  const knopf = document.getElementById("sync");
  box.hidden = !f.laeuft;
  knopf.disabled = f.laeuft;
  knopf.classList.toggle("laeuft", f.laeuft);
  if (!f.laeuft) return;
  const balken = document.getElementById("fortschritt-balken");
  let text = "Sync läuft: Anmeldung bei Stud.IP …";
  if (f.phase === "kurse") text = "Sync läuft: Kurse werden geladen …";
  if (f.phase === "aufbereiten") text = `Dateien werden neu aufbereitet: ${f.kurs_nr} von ${f.kurse_gesamt}`;
  if (f.phase === "kurs") text = `Sync läuft: Kurs ${f.kurs_nr} von ${f.kurse_gesamt} · ${f.kurs}`;
  if (f.phase === "nachrichten") text = "Sync läuft: Nachrichten werden geladen …";
  if (f.dateien_geladen) text += ` · ${f.dateien_geladen} ${f.dateien_geladen === 1 ? "Datei" : "Dateien"} geladen`;
  document.getElementById("fortschritt-text").textContent = text;
  if (f.kurse_gesamt) {
    balken.max = f.kurse_gesamt + 1; // +1 für die Nachrichten am Ende
    balken.value = f.phase === "nachrichten" ? f.kurse_gesamt : Math.max(0, f.kurs_nr - 1);
  } else {
    balken.removeAttribute("value"); // unbestimmt
  }
}

// Fragt den Stand ab, bis der Sync fertig ist. Neue Kurse erscheinen dabei sofort in der Modulliste.
// ``auftragOffen`` verhindert, dass die Abfrage endet, bevor der Server den Sync überhaupt begonnen hat.
async function fortschrittVerfolgen(auftragOffen = () => false) {
  let letzterKurs = -1;
  for (;;) {
    let f;
    try {
      f = await api("/api/sync/fortschritt");
    } catch {
      await new Promise((weiter) => setTimeout(weiter, 2000));
      continue;
    }
    const offen = auftragOffen();
    fortschrittZeigen(offen && !f.laeuft ? { ...f, laeuft: true, phase: "anmelden", kurs_nr: 0, kurse_gesamt: 0, dateien_geladen: 0 } : f);
    if (f.kurs_nr !== letzterKurs) {
      letzterKurs = f.kurs_nr;
      await navigationLaden();
      const ansicht = location.hash.replace(/^#\/?/, "");
      if (ansicht === "" && !document.activeElement.closest(".suchfeld")) await zeigen();
    }
    if (!f.laeuft && !offen) return f;
    await new Promise((weiter) => setTimeout(weiter, 1500));
  }
}

async function synchronisieren() {
  const knopf = document.getElementById("sync");
  if (knopf.disabled) return;
  fortschrittZeigen({ laeuft: true, phase: "anmelden", kurs_nr: 0, kurse_gesamt: 0, dateien_geladen: 0 });
  let offen = true;
  const auftrag = api("/api/sync", { method: "POST" });
  auftrag.then(() => (offen = false), () => (offen = false));
  const verfolgung = fortschrittVerfolgen(() => offen);
  try {
    const e = await auftrag;
    const teile = [`${e.neu} neu`, `${e.geaendert} geändert`, `${e.uebersprungen} übersprungen`];
    if (e.nicht_lesbar) teile.push(`${e.nicht_lesbar} nicht lesbar`);
    hinweis(`Sync fertig: ${e.kurse} Kurse, ${teile.join(", ")}.${e.hinweise.length ? " Hinweise: " + e.hinweise.join(" ") : ""}`);
  } catch (fehler) {
    if (fehler.status === 409) {
      hinweis("Ein Sync läuft bereits, der Fortschritt wird angezeigt.");
    } else {
      hinweis(`Sync fehlgeschlagen: ${fehler.message}`, true);
    }
  }
  await verfolgung;
  await navigationLaden();
  await zeigen();
}

// Läuft beim Öffnen der Seite schon ein Sync (z. B. nach einem Neuladen), zeigt die Seite seinen Fortschritt.
async function laufendenSyncVerfolgen() {
  const f = await api("/api/sync/fortschritt");
  if (!f.laeuft) return;
  const ende = await fortschrittVerfolgen();
  hinweis(ende.phase === "fertig" ? "Sync fertig." : `Sync abgebrochen: ${ende.fehler}`, ende.phase !== "fertig");
  await navigationLaden();
  await zeigen();
}

// --- Bausteine ---------------------------------------------------------------------------

function eintrag(e, { modulZeigen = true, nachAenderung = null } = {}) {
  const li = el("li", { class: "eintrag" + (e.gelesen ? "" : " ungelesen") });
  const textBlock = el("div", { class: "eintrag-text", hidden: true }, e.text || "Kein Text.",
    e.typ === "DATEI" ? el("div", {}, el("button", { type: "button", class: "link", onclick: () => dateiOeffnen(e.id) }, "Datei öffnen")) : null);
  const punkt = e.gelesen ? null : el("span", { class: "punkt", "aria-hidden": "true" });
  const knopf = e.gelesen ? null : el("button", { type: "button", class: "link klein", onclick: () => markieren() }, "Als gelesen markieren");
  async function markieren() {
    if (e.gelesen) return;
    try {
      await api("/api/gelesen", { method: "POST", body: { typ: e.typ, id: e.id } });
    } catch (fehler) {
      hinweis(fehler.message, true);
      return;
    }
    e.gelesen = true;
    li.classList.remove("ungelesen");
    if (punkt) punkt.remove();
    if (knopf) knopf.remove();
    sr.remove();
    navigationLaden();
    if (nachAenderung) nachAenderung();
  }
  const sr = el("span", { class: "sr" }, e.gelesen ? "" : "Ungelesen: ");
  const kopf = el("button", {
    type: "button", class: "eintrag-kopf", "aria-expanded": "false",
    onclick: () => {
      const oeffnen = textBlock.hidden;
      textBlock.hidden = !oeffnen;
      kopf.setAttribute("aria-expanded", String(oeffnen));
      if (oeffnen) markieren(); // Öffnen markiert als gelesen (US-16 AK5)
    },
  },
  modulZeigen ? el("span", { class: "abzeichen", "aria-hidden": "true", title: e.modul_name }, e.kuerzel) : null,
  el("span", { class: "eintrag-mitte" },
    el("span", { class: "eintrag-art" }, TYP_NAME[e.typ] + (modulZeigen ? ` · ${e.modul_name}` : "")),
    el("span", { class: "eintrag-titel" }, sr, e.titel),
    el("span", { class: "eintrag-unter" }, e.unterzeile)),
  el("span", { class: "eintrag-zeit" }, wann(e.datum), punkt));
  li.append(kopf, textBlock);
  if (knopf) li.append(knopf);
  return li;
}

function terminliste(termine) {
  if (!termine.length) return el("p", { class: "leise" }, "Heute keine Veranstaltungen.");
  const jetzt = new Date();
  return el("ol", { class: "liste" }, termine.map((t) => {
    const beginn = new Date(t.beginn);
    const ende = t.ende ? new Date(t.ende) : beginn;
    const laeuft = beginn <= jetzt && jetzt <= ende && !t.faellt_aus;
    const vorbei = ende < jetzt;
    return el("li", { class: "termin" + (laeuft ? " laeuft" : "") + (vorbei ? " vorbei" : "") },
      el("span", { class: "zeit" }, `${uhr(beginn)}–${uhr(ende)}`),
      el("span", {},
        el("b", {}, t.modul_name || t.titel, " ", laeuft ? el("span", { class: "marke-text" }, "läuft") : null,
          t.faellt_aus ? el("span", { class: "ausfall" }, " fällt aus") : null),
        el("span", { class: "unter" }, [t.art, t.raum].filter(Boolean).join(" · "))));
  }));
}

// Trefferliste der Inhaltssuche: zu jedem Treffer die Quelle (Datei und Seite, Ankündigung oder Nachricht) und ein Ausschnitt.
function trefferListe(treffer) {
  if (!treffer.length) return el("p", { class: "leise" }, "Keine Treffer in Dateien, Ankündigungen und Nachrichten.");
  return el("ol", { class: "treffer" }, treffer.map((t) =>
    el("li", { class: "treffer-eintrag" },
      el("p", { class: "quelle" },
        t.typ === "DATEI" && t.quelle_id
          ? el("button", { type: "button", title: "Datei öffnen", onclick: () => dateiOeffnen(t.quelle_id) }, t.quelle)
          : t.quelle),
      el("p", { class: "ausschnitt" }, t.ausschnitt))));
}

function fehlerKnoten(fehler) {
  return el("p", { class: "fehlertext" }, `${fehler.message}.`);
}

// --- Ansicht: Mein Tag -------------------------------------------------------------------

async function meinTagZeigen(inhalt) {
  const t = await api("/api/mein-tag");
  const unterzeile = `${langesDatum(new Date())}${t.semester ? " · " + t.semester : ""}`;
  if (!t.module.length) {
    inhalt.replaceChildren(kopfzeile("Mein Tag", unterzeile), el("div", { class: "scroll" },
      el("div", { class: "leer" }, el("p", {}, "Noch keine Daten aus Stud.IP."),
        el("button", { type: "button", class: "primaer", onclick: synchronisieren }, "Jetzt synchronisieren"))));
    return;
  }

  const ergebnis = el("div", { hidden: true });
  const eingabe = el("input", { type: "text", "aria-label": "Dateien und Inhalte durchsuchen, über alle Module", placeholder: "Dateien und Inhalte durchsuchen, über alle Module, z. B. „Normalform“", maxlength: "200" });
  const suchknopf = el("button", { type: "submit", class: "primaer" }, "Suchen");
  const suche = el("form", {
    class: "suchfeld", role: "search",
    onsubmit: async (ereignis) => {
      ereignis.preventDefault();
      const frage = eingabe.value.trim();
      if (!frage) return;
      suchknopf.disabled = true;
      ergebnis.hidden = false;
      ergebnis.replaceChildren(el("div", { class: "ergebnis" }, el("p", { class: "leise" }, "Suche in allen Modulen …")));
      const [dateien, inhalte] = await Promise.allSettled([
        api(`/api/suche?q=${enc(frage)}`),
        api(`/api/inhaltssuche?q=${enc(frage)}`),
      ]);
      suchknopf.disabled = false;
      const dateiListe = dateien.status === "fulfilled" && dateien.value.dateien.length
        ? el("ul", { class: "liste" }, dateien.value.dateien.map((d) =>
          el("li", { class: "zeile" }, el("span", { class: "abzeichen klein", "aria-hidden": "true" }, d.kuerzel),
            el("span", { class: "wachsen" }, el("button", { type: "button", class: "dateiname titel", onclick: () => dateiOeffnen(d.id) }, d.name),
              el("span", { class: "unter" }, `${d.modul_name} · ${d.ordner} · ${d.textstatus}`)),
            el("a", { class: "link", href: `#/dateien/${enc(d.modul_id)}` }, "Im Modul zeigen"))))
        : el("p", { class: "leise" }, "Keine Datei mit diesem Namen.");
      ergebnis.replaceChildren(el("section", { class: "ergebnis", "aria-label": "Ergebnis" },
        el("div", { class: "karte-kopf" }, el("strong", {}, `„${frage}“ in allen Modulen`),
          el("button", { type: "button", class: "link", onclick: () => (ergebnis.hidden = true) }, "Schließen")),
        el("h3", {}, "Dateien"), dateiListe,
        el("h3", {}, "Inhalte"), inhalte.status === "fulfilled" ? trefferListe(inhalte.value.treffer) : fehlerKnoten(inhalte.reason)));
    },
  }, symbol("M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M20 20l-4-4"), eingabe, suchknopf);

  const k = t.kennzahlen;
  const zuNeuigkeiten = (typ) => (ereignis) => {
    ereignis.preventDefault();
    Object.assign(zustand.neuFilter, { typ, modul: "", nurUngelesen: true });
    location.hash = "#/neuigkeiten";
  };
  const kennzahlen = el("div", { class: "kennzahlen" },
    el("a", { class: "kennzahl", href: "#/" }, el("span", {}, "Termine heute"), el("b", {}, k.termine),
      el("span", {}, t.termine.length ? `nächster: ${terminText(t.termine.find((x) => new Date(x.ende || x.beginn) >= new Date()))}` : "freier Tag")),
    el("a", { class: "kennzahl", href: "#/neuigkeiten", onclick: zuNeuigkeiten("DATEI") }, el("span", {}, "Neue Dateien"), el("b", {}, k.dateien), el("span", {}, "ungelesen, alle Module")),
    el("a", { class: "kennzahl", href: "#/neuigkeiten", onclick: zuNeuigkeiten("ANKUENDIGUNG") }, el("span", {}, "Ankündigungen"), el("b", {}, k.ankuendigungen), el("span", {}, "ungelesen")),
    el("a", { class: "kennzahl", href: "#/neuigkeiten", onclick: zuNeuigkeiten("NACHRICHT") }, el("span", {}, "Nachrichten"), el("b", {}, k.nachrichten), el("span", {}, "ungelesen")));

  const neuListe = t.neueste.length
    ? el("ul", { class: "liste" }, t.neueste.map((e) => eintrag(e, { nachAenderung: () => zeigen() })))
    : el("p", { class: "leise" }, "Alles gelesen.");
  const allgemein = t.allgemein.length
    ? el("ul", { class: "liste" }, t.allgemein.map((e) => eintrag(e, { modulZeigen: false })))
    : el("p", { class: "leise" }, "Keine allgemeinen Nachrichten.");
  const module = el("ul", { class: "liste" }, t.module.map((m) =>
    el("li", { class: "zeile" }, el("span", { class: "abzeichen klein", "aria-hidden": "true" }, m.kuerzel),
      el("span", { class: "wachsen titel" }, m.name),
      el("span", { class: "fest" }, m.ungelesen ? `${m.ungelesen} neu` : "nichts Neues"),
      el("span", { class: "fest" }, terminText(m.naechster_termin)),
      el("a", { class: "link", href: `#/modul/${enc(m.id)}` }, "Modul öffnen"))));

  inhalt.replaceChildren(
    kopfzeile("Mein Tag", unterzeile),
    el("div", { class: "scroll" }, el("div", { class: "seite" },
      suche, ergebnis, kennzahlen,
      el("div", { class: "raster" },
        el("div", { class: "spalte" },
          karte("Heute", terminliste(t.termine)),
          karte("Allgemeine Nachrichten", allgemein, el("a", { class: "link", href: "#/neuigkeiten", onclick: (ereignis) => {
            ereignis.preventDefault();
            Object.assign(zustand.neuFilter, { typ: "", modul: "ALLGEMEIN", nurUngelesen: false });
            location.hash = "#/neuigkeiten";
          } }, "Alle anzeigen"))),
        el("div", { class: "spalte" },
          karte("Neu in deinen Modulen", neuListe, el("a", { class: "link", href: "#/neuigkeiten" }, "Alle Neuigkeiten")),
          karte("Module", module))),
      el("p", { class: "fussnote" }, "Gelesen gilt nur in der App. In Stud.IP ändert sich nichts."))),
  );
}

// --- Ansicht: Neuigkeiten ----------------------------------------------------------------

async function neuigkeitenZeigen(inhalt) {
  const f = zustand.neuFilter;
  if (!zustand.module.length) await navigationLaden();
  const basis = new URLSearchParams();
  if (f.modul === "ALLGEMEIN") basis.set("allgemein", "true");
  else if (f.modul) basis.set("modul", f.modul);
  const gefiltert = new URLSearchParams(basis);
  if (f.typ) gefiltert.set("typ", f.typ);
  if (f.nurUngelesen) gefiltert.set("nur_ungelesen", "true");
  const [alle, daten] = await Promise.all([api(`/api/neuigkeiten?${basis}`), api(`/api/neuigkeiten?${gefiltert}`)]);
  const neuZeichnen = () => neuigkeitenZeigen(inhalt);

  const anzahl = (typ) => alle.eintraege.filter((e) => !e.gelesen && (!typ || e.typ === typ)).length;
  const chips = el("div", { class: "chips", role: "group", "aria-label": "Art filtern" },
    [["", "Alle"], ["NACHRICHT", "Nachrichten"], ["ANKUENDIGUNG", "Ankündigungen"], ["DATEI", "Dateien"]].map(([typ, name]) =>
      el("button", { type: "button", class: "chip", "aria-pressed": String(f.typ === typ), onclick: () => { f.typ = typ; neuZeichnen(); } },
        name, anzahl(typ) ? el("small", {}, anzahl(typ)) : null)));
  const auswahl = el("select", { class: "feld", "aria-label": "Modul", onchange: (ereignis) => { f.modul = ereignis.target.value; neuZeichnen(); } },
    el("option", { value: "" }, "Alle Module"),
    zustand.module.map((m) => el("option", { value: m.id, selected: f.modul === m.id }, m.name)),
    el("option", { value: "ALLGEMEIN", selected: f.modul === "ALLGEMEIN" }, "Allgemein (ohne Modul)"));
  const nurUngelesen = el("label", { class: "schalter" },
    el("input", { type: "checkbox", checked: f.nurUngelesen, onchange: (ereignis) => { f.nurUngelesen = ereignis.target.checked; neuZeichnen(); } }),
    "Nur ungelesene");
  const sichtbarUngelesen = daten.eintraege.some((e) => !e.gelesen);
  const alleKnopf = sichtbarUngelesen
    ? el("button", { type: "button", class: "sekundaer", onclick: async () => {
      const r = await api("/api/gelesen/alle", { method: "POST", body: {
        modul_id: f.modul && f.modul !== "ALLGEMEIN" ? f.modul : null, typ: f.typ || null, allgemein: f.modul === "ALLGEMEIN" } });
      hinweis(`${r.anzahl} Einträge als gelesen markiert.`);
      await navigationLaden();
      neuZeichnen();
    } }, "Alle als gelesen markieren")
    : null;

  const gruppen = new Map([["Heute", []], ["Gestern", []], ["Diese Woche", []], ["Älter", []]]);
  for (const e of daten.eintraege) gruppen.get(gruppeVon(e.datum)).push(e);
  const liste = daten.eintraege.length
    ? [...gruppen].filter(([, eintraege]) => eintraege.length).map(([name, eintraege]) =>
      el("section", { class: "gruppe" }, el("h2", {}, name), el("ul", { class: "liste" }, eintraege.map((e) => eintrag(e)))))
    : el("p", { class: "leer" }, "Keine Einträge für diesen Filter.");

  inhalt.replaceChildren(
    kopfzeile("Neuigkeiten", "Nachrichten, Ankündigungen und neue Dateien aus allen Modulen · gelesen gilt nur in der App", { rechts: alleKnopf }),
    el("div", { class: "leiste" }, chips, auswahl, nurUngelesen),
    el("div", { class: "scroll" }, el("div", { class: "seite schmal" }, liste)),
  );
}

// --- Ansicht: Dateien --------------------------------------------------------------------

async function dateienZeigen(inhalt, modulId) {
  if (!zustand.module.length) await navigationLaden();
  const modul = zustand.module.find((m) => m.id === modulId) || zustand.module[0];
  if (!modul) {
    inhalt.replaceChildren(kopfzeile("Dateien", ""), el("p", { class: "leer" }, "Noch keine Module. Bitte zuerst synchronisieren."));
    return;
  }
  const f = (zustand.dateiFilter[modul.id] ||= { suche: "", ordner: null, nurNeue: false });
  const zaehler = el("span", { class: "rechts" });
  const koerper = el("div", { class: "zweiteilig" });
  const unterzeile = el("p", {});

  async function laden() {
    const p = new URLSearchParams({ suche: f.suche, nur_neue: String(f.nurNeue) });
    if (f.ordner) p.set("ordner", f.ordner);
    const d = await api(`/api/module/${enc(modul.id)}/dateien?${p}`);
    unterzeile.textContent = `Lokale Kopien aus Stud.IP · ${d.lesbar} von ${d.gesamt} Dateien durchsuchbar`;
    zaehler.textContent = `${d.dateien.length} von ${d.gesamt} Dateien · ${f.ordner || "alle Ordner"}`;
    const ordner = el("nav", { class: "ordnerliste", "aria-label": `Ordner in ${modul.name}` },
      el("button", { type: "button", class: "ordner", "aria-pressed": String(!f.ordner), onclick: () => { f.ordner = null; laden(); } },
        el("strong", {}, "Alle Ordner"), el("small", {}, d.gesamt)),
      d.ordner.map((o) => el("button", { type: "button", class: "ordner", "aria-pressed": String(f.ordner === o.name), onclick: () => { f.ordner = o.name; laden(); } },
        symbol("M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"), o.name, el("small", {}, o.anzahl))));
    const zeilen = d.dateien.length
      ? d.dateien.map((x) => el("div", { class: "tzeile", role: "row" },
        el("span", { role: "cell" }, el("button", { type: "button", class: "dateiname" + (x.lesbar ? "" : " grau"), title: "Lokale Kopie öffnen", onclick: () => dateiOeffnen(x.id) },
          x.neu ? el("strong", {}, x.name) : x.name)),
        el("span", { role: "cell", class: "grau" }, x.ordner),
        el("span", { role: "cell" }, wann(x.geaendert)),
        el("span", { role: "cell", class: "grau" }, x.groesse),
        el("span", { role: "cell", class: x.neu ? "betont" : x.lesbar ? "" : "grau" }, x.textstatus)))
      : el("p", { class: "leer" }, "Keine Datei gefunden.");
    koerper.replaceChildren(ordner, el("div", { class: "tabelle", role: "table", "aria-label": `Dateien in ${modul.name}` },
      el("div", { class: "tzeile tkopf", role: "row" }, ["Name", "Ordner", "Geändert", "Größe", "Inhalt"].map((s) => el("span", { role: "columnheader" }, s))),
      zeilen,
      el("p", { class: "fussnote" }, "Grau: Der Inhalt der Datei ist nicht durchsuchbar, z. B. bei Videos, Scans ohne Text oder nicht unterstützten Typen. Ein Klick öffnet die lokale Kopie.")));
  }

  let warten = null;
  const suche = el("input", { type: "search", class: "feld", value: f.suche, placeholder: `In ${modul.name} suchen`, "aria-label": `Dateien in ${modul.name} durchsuchen`,
    oninput: (ereignis) => { f.suche = ereignis.target.value; clearTimeout(warten); warten = setTimeout(laden, 200); } });
  const nurNeue = el("label", { class: "schalter" }, el("input", { type: "checkbox", checked: f.nurNeue, onchange: (ereignis) => { f.nurNeue = ereignis.target.checked; laden(); } }), "Nur neue und geänderte");
  const reiter = el("nav", { class: "reiter", "aria-label": "Modul wählen" }, zustand.module.map((m) =>
    el("a", { href: `#/dateien/${enc(m.id)}`, "aria-current": m.id === modul.id ? "page" : null },
      el("span", { class: "abzeichen klein", "aria-hidden": "true" }, m.kuerzel), m.name)));
  const kopf = el("header", { class: "kopf" },
    el("div", { class: "kopf-links" }, el("span", { class: "abzeichen voll", "aria-hidden": "true" }, modul.kuerzel),
      el("div", {}, el("h1", {}, `Dateien · ${modul.name}`), unterzeile)),
    el("div", { class: "knopfreihe" },
      el("a", { class: "primaer", href: `#/modul/${enc(modul.id)}` }, `Zum Modul ${modul.name}`),
      el("button", { type: "button", class: "sekundaer", onclick: async () => {
        try { await api(`/api/module/${enc(modul.id)}/ordner-oeffnen`, { method: "POST" }); } catch (fehler) { hinweis(fehler.message, true); }
      } }, "Ordner öffnen")));
  inhalt.replaceChildren(kopf, reiter, el("div", { class: "leiste" }, suche, nurNeue, zaehler), koerper);
  await laden();
}

// --- Ansicht: Modul mit Inhaltssuche -----------------------------------------------------

async function modulZeigen(inhalt, modulId) {
  const m = await api(`/api/module/${enc(modulId)}`);
  const unterzeile = [m.nummern.join(", "), m.lehrende.join(", "), m.semester].filter(Boolean).join(" · ");
  const ergebnisse = el("div", { class: "verlauf-innen", "aria-live": "polite" },
    el("div", { class: "leer" },
      el("p", {}, `In ${m.name} suchen.`),
      el("p", { class: "klein" }, "Die Suche durchsucht Material, Ankündigungen und Nachrichten dieses Moduls und nennt zu jedem Treffer die Quelle.")));
  const verlauf = el("div", { class: "verlauf" }, ergebnisse);

  const eingabe = el("input", { type: "search", maxlength: "200", placeholder: `In ${m.name} suchen …`, "aria-label": `Inhalte von ${m.name} durchsuchen` });
  const suchknopf = el("button", { type: "submit", class: "primaer" }, "Suchen");
  const formular = el("form", { class: "suchfeld modulsuche", role: "search", onsubmit: async (ereignis) => {
    ereignis.preventDefault();
    const anfrage = eingabe.value.trim();
    if (!anfrage || suchknopf.disabled) return;
    suchknopf.disabled = true;
    ergebnisse.replaceChildren(el("p", { class: "leise" }, "Suche …"));
    try {
      const d = await api(`/api/inhaltssuche?q=${enc(anfrage)}&modul=${enc(modulId)}`);
      ergebnisse.replaceChildren(el("h3", { class: "leise" }, `${d.treffer.length} Treffer für „${anfrage}“`), trefferListe(d.treffer));
    } catch (fehler) {
      ergebnisse.replaceChildren(fehlerKnoten(fehler));
    }
    suchknopf.disabled = false;
    verlauf.scrollTop = 0;
  } }, symbol("M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M20 20l-4-4"), eingabe, suchknopf);

  // Seitenleiste: Aktuell und Dateien
  const leisteInhalt = el("div", { class: "leisten-inhalt" });
  let reiter = "aktuell";
  const tabAktuell = el("button", { type: "button", role: "tab", onclick: () => { reiter = "aktuell"; leisteZeichnen(); } }, "Aktuell", el("span", { class: "zahl" }, m.ungelesen || ""));
  const tabDateien = el("button", { type: "button", role: "tab", onclick: () => { reiter = "dateien"; leisteZeichnen(); } }, "Dateien");
  async function leisteZeichnen() {
    tabAktuell.setAttribute("aria-selected", String(reiter === "aktuell"));
    tabDateien.setAttribute("aria-selected", String(reiter === "dateien"));
    if (reiter === "aktuell") {
      const d = await api(`/api/neuigkeiten?modul=${enc(modulId)}`);
      const ungelesen = d.eintraege.filter((e) => !e.gelesen).length;
      tabAktuell.lastChild.textContent = ungelesen || "";
      leisteInhalt.replaceChildren(
        el("div", { class: "karte-kopf" }, el("h2", { class: "nav-titel" }, "Neu und ungelesen zuerst"),
          ungelesen ? el("button", { type: "button", class: "link", onclick: async () => {
            await api("/api/gelesen/alle", { method: "POST", body: { modul_id: modulId } });
            await navigationLaden();
            leisteZeichnen();
          } }, "Alle als gelesen") : null),
        d.eintraege.length
          ? el("ul", { class: "liste" }, [...d.eintraege].sort((a, b) => Number(a.gelesen) - Number(b.gelesen))
            .map((e) => eintrag(e, { modulZeigen: false, nachAenderung: leisteZeichnen })))
          : el("p", { class: "leise" }, "Nichts Neues."));
    } else {
      const d = await api(`/api/module/${enc(modulId)}/dateien`);
      leisteInhalt.replaceChildren(
        el("ul", { class: "liste" }, d.dateien.slice(0, 15).map((x) =>
          el("li", { class: "zeile" }, el("span", { class: "wachsen" },
            el("button", { type: "button", class: "dateiname titel" + (x.lesbar ? "" : " grau"), onclick: () => dateiOeffnen(x.id) }, x.name),
            el("span", { class: "unter" }, `${x.ordner} · ${x.textstatus}`))))),
        el("a", { class: "link", href: `#/dateien/${enc(modulId)}` }, `Alle ${d.gesamt} Dateien von ${m.name}`));
    }
  }

  inhalt.replaceChildren(
    kopfzeile(m.name, unterzeile, { kuerzel: m.kuerzel }),
    el("div", { class: "modul" },
      el("section", { class: "chat", "aria-label": `Suche in ${m.name}` }, formular, verlauf),
      el("aside", { class: "seitenleiste", "aria-label": `Modul ${m.name}` }, el("div", { class: "tabs", role: "tablist" }, tabAktuell, tabDateien), leisteInhalt)),
  );
  await leisteZeichnen();
  eingabe.focus();
}

// --- Anmeldung und Start -------------------------------------------------------------------

async function anmelden(ereignis) {
  ereignis.preventDefault();
  const formular = ereignis.target;
  const fehler = document.getElementById("anmeldefehler");
  const knopf = document.getElementById("anmeldeknopf");
  fehler.textContent = "";
  knopf.disabled = true;
  try {
    await api("/api/anmelden", { method: "POST", body: { benutzer: formular.benutzer.value.trim(), passwort: formular.passwort.value } });
    formular.passwort.value = "";
    document.getElementById("anmeldung").hidden = true;
    await navigationLaden();
    await zeigen();
    synchronisieren(); // Module erscheinen nach und nach, der Fortschritt steht unten links
  } catch (e) {
    fehler.textContent = e.message;
  } finally {
    knopf.disabled = false;
    knopf.textContent = "Anmelden";
  }
}

async function start() {
  document.getElementById("anmeldeformular").addEventListener("submit", anmelden);
  document.getElementById("sync").addEventListener("click", synchronisieren);
  window.addEventListener("hashchange", zeigen);
  try {
    zustand.status = await api("/api/status");
  } catch (fehler) {
    document.getElementById("inhalt").replaceChildren(el("p", { class: "leer" }, `Server nicht erreichbar: ${fehler.message}`));
    return;
  }
  document.getElementById("demohinweis").hidden = !zustand.status.demo;
  if (!zustand.status.angemeldet) {
    document.getElementById("anmeldung").hidden = false;
    return;
  }
  await navigationLaden();
  await zeigen();
  laufendenSyncVerfolgen();
}

document.addEventListener("DOMContentLoaded", start);
