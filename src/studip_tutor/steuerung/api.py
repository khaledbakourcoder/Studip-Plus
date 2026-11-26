"""HTTP-API (Controller im MVC-Muster). Wandelt HTTP in Dienstaufrufe und Fachobjekte in JSON.

Schutz für einen Server auf 127.0.0.1:
- Nur die Hosts 127.0.0.1 und localhost werden angenommen (gegen DNS-Rebinding).
- Ändernde Anfragen brauchen den Header ``X-StudIP-Tutor: 1``. Fremde Webseiten können ihn
  ohne CORS-Freigabe nicht setzen (gegen Cross-Site-Anfragen).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime
from importlib import resources
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

from studip_tutor.anwendung.anmeldung import AnmeldeService
from studip_tutor.anwendung.dateien import DateienService, DateiEintrag, KeineLokaleKopie
from studip_tutor.anwendung.inhaltssuche import InhaltsSucheService
from studip_tutor.anwendung.nachrichten import NachrichtenService
from studip_tutor.anwendung.sync import SyncFehler, SyncLaeuftBereits, SyncService
from studip_tutor.anwendung.uebersicht import ModulZeile, UebersichtService
from studip_tutor.domaene.modelle import Neuigkeit, QuellenTyp, Termin, Treffer
from studip_tutor.infrastruktur.repository import groesse_lesbar
from studip_tutor.infrastruktur.studip_client import AnmeldungFehlgeschlagen, StudIPFehler, StudIPNichtErreichbar

ERLAUBTE_HOSTS = ["127.0.0.1", "localhost"]
SCHUTZ_HEADER = "X-StudIP-Tutor"
STOPPWOERTER_KUERZEL = {"und", "für", "in", "die", "der", "des", "den", "mit", "von", "the", "of", "and", "to"}


@dataclass
class Dienste:
    anmeldung: AnmeldeService
    sync: SyncService
    inhaltssuche: InhaltsSucheService
    nachrichten: NachrichtenService
    dateien: DateienService
    uebersicht: UebersichtService
    demo: bool = False


class AnmeldeDaten(BaseModel):
    benutzer: str = Field(min_length=1, max_length=100)
    passwort: str = Field(min_length=1, max_length=200)


class GelesenDaten(BaseModel):
    typ: QuellenTyp
    id: str


class AlleGelesenDaten(BaseModel):
    modul_id: str | None = None
    typ: QuellenTyp | None = None
    allgemein: bool = False


# --- Umwandlung in JSON -------------------------------------------------------------


def kuerzel(name: str) -> str:
    """Kürzel für Abzeichen in der Oberfläche, z. B. „DB“ oder „ERP“."""
    woerter = [w for w in re.findall(r"[A-Za-zÄÖÜäöüß0-9]+", name) if w.lower() not in STOPPWOERTER_KUERZEL]
    if not woerter:
        return "?"
    if 2 <= len(woerter[0]) <= 4 and woerter[0].isupper():
        return woerter[0]
    if len(woerter) > 1:
        return (woerter[0][0] + woerter[1][0]).upper()
    # zusammengesetztes Wort: zweiter Wortteil nach „en“ oder „er“, z. B. Daten|banken → DB
    fuge = re.search(r"(?<=..)(?:en|er)([b-df-hj-np-tv-zß])", woerter[0].lower())
    return (woerter[0][0] + fuge.group(1)).upper() if fuge else woerter[0][:2].upper()


def _zeit(wert: datetime | None) -> str | None:
    return wert.isoformat() if wert else None


def termin_json(termin: Termin, modul_id: str | None = None, modul_name: str | None = None) -> dict:
    return {
        "id": termin.id,
        "beginn": _zeit(termin.beginn),
        "ende": _zeit(termin.ende),
        "titel": termin.titel,
        "art": termin.art,
        "raum": termin.raum,
        "faellt_aus": termin.faellt_aus,
        "modul_id": modul_id,
        "modul_name": modul_name,
        "kuerzel": kuerzel(modul_name) if modul_name else None,
    }


def neuigkeit_json(e: Neuigkeit) -> dict:
    return {
        "typ": e.typ.value,
        "id": e.id,
        "titel": e.titel,
        "unterzeile": e.unterzeile,
        "datum": _zeit(e.datum),
        "gelesen": e.gelesen,
        "modul_id": e.modul_id,
        "modul_name": e.modul_name or "Allgemein",
        "kuerzel": kuerzel(e.modul_name) if e.modul_name else "ALG",
        "text": e.text,
    }


def treffer_json(t: Treffer) -> dict:
    return {
        "typ": t.quelle_typ.value,
        "quelle": t.quelle_beschreiben(),
        "titel": t.titel,
        "ausschnitt": t.ausschnitt(),
        "seite": t.seite,
        "modul_id": t.modul_id,
        "modul_name": t.modul_name,
        "quelle_id": t.quelle_id,
    }


def datei_json(e: DateiEintrag) -> dict:
    d = e.datei
    return {
        "id": d.id,
        "name": d.name,
        "ordner": e.ordner,
        "modul_id": e.modul_id,
        "modul_name": e.modul_name,
        "kuerzel": kuerzel(e.modul_name),
        "geaendert": _zeit(d.chdate),
        "groesse": groesse_lesbar(d.groesse),
        "status": d.status.value,
        "textstatus": e.textstatus,
        "lesbar": e.lesbar,
        "neu": d.ist_neu_oder_geaendert,
        "gelesen": d.gelesen_am is not None,
    }


def modul_json(z: ModulZeile) -> dict:
    return {
        "id": z.modul.id,
        "name": z.modul.name,
        "kuerzel": kuerzel(z.modul.name),
        "ungelesen": z.ungelesen,
        "naechster_termin": termin_json(z.naechster_termin) if z.naechster_termin else None,
        **z.details,
    }


# --- App -------------------------------------------------------------------------------


def praesentation_ordner() -> Path:
    return Path(str(resources.files("studip_tutor").joinpath("praesentation")))


def erstelle_app(dienste: Dienste, erlaubte_hosts: list[str] | None = None) -> FastAPI:
    app = FastAPI(title="StudIP-Tutor", docs_url=None, redoc_url=None, openapi_url=None)
    statisch = praesentation_ordner()

    @app.middleware("http")
    async def schreibschutz(request: Request, call_next):
        if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get(SCHUTZ_HEADER) != "1":
            return JSONResponse({"fehler": "Anfrage ohne App-Kennung abgelehnt"}, status_code=403)
        antwort = await call_next(request)
        antwort.headers["Cache-Control"] = "no-store"
        antwort.headers["X-Content-Type-Options"] = "nosniff"
        antwort.headers["Content-Security-Policy"] = "default-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'"
        return antwort

    app.add_middleware(TrustedHostMiddleware, allowed_hosts=erlaubte_hosts or ERLAUBTE_HOSTS)

    def fehler(status: int, text: str, detail: str | None = None) -> JSONResponse:
        inhalt = {"fehler": text}
        if detail:
            inhalt["detail"] = detail
        return JSONResponse(inhalt, status_code=status)

    @app.exception_handler(AnmeldungFehlgeschlagen)
    async def _anmeldung(_: Request, __: Exception):
        return fehler(401, "Benutzername oder Passwort falsch")  # US-01 AK2

    @app.exception_handler(StudIPNichtErreichbar)
    async def _studip(_: Request, __: Exception):
        return fehler(503, "Stud.IP nicht erreichbar")  # US-01 AK3

    @app.exception_handler(SyncLaeuftBereits)
    async def _sync_laeuft(_: Request, __: Exception):
        return fehler(409, "Ein Sync läuft bereits")

    @app.exception_handler(SyncFehler)
    async def _sync_fehler(_: Request, ausnahme: Exception):
        return fehler(409, str(ausnahme))

    @app.exception_handler(KeineLokaleKopie)
    async def _keine_kopie(_: Request, __: Exception):
        return fehler(404, "Keine lokale Kopie vorhanden")

    @app.exception_handler(StudIPFehler)
    async def _studip_fehler(_: Request, ausnahme: Exception):
        return fehler(502, "Stud.IP meldet einen Fehler", str(ausnahme))

    @app.exception_handler(Exception)
    async def _unerwartet(_: Request, ausnahme: Exception):
        # Die Oberfläche zeigt eine lesbare Meldung; der Traceback steht im Terminal.
        return fehler(500, "Unerwarteter Fehler", f"{type(ausnahme).__name__}: {ausnahme}")

    # --- Seiten ---------------------------------------------------------------------

    @app.get("/", include_in_schema=False)
    def startseite():
        return FileResponse(statisch / "index.html")

    app.mount("/static", StaticFiles(directory=statisch), name="static")

    # --- Anmeldung und Sync ----------------------------------------------------------

    @app.get("/api/status")
    def status():
        return {
            **dienste.anmeldung.status(),
            "demo": dienste.demo,
            "letzter_sync": _zeit(dienste.uebersicht.letzter_sync()),
        }

    @app.post("/api/anmelden")
    def anmelden(daten: AnmeldeDaten):
        person = dienste.anmeldung.anmelden(daten.benutzer, daten.passwort)
        return {"name": person.name or daten.benutzer}

    @app.post("/api/sync")
    def sync():
        client = dienste.anmeldung.client()
        if client is None:
            raise HTTPException(401, "Nicht angemeldet")
        e = dienste.sync.synchronisieren(client)
        return {
            "neu": e.neu,
            "geaendert": e.geaendert,
            "entfernt": e.entfernt,
            "uebersprungen": e.uebersprungen,
            "nicht_lesbar": e.nicht_lesbar,
            "kurse": e.kurse,
            "nachrichten": e.nachrichten,
            "hinweise": e.hinweise,
        }

    @app.get("/api/sync/fortschritt")
    def sync_fortschritt():
        return dienste.sync.fortschritt()

    # --- Ansichten --------------------------------------------------------------------

    @app.get("/api/mein-tag")
    def mein_tag():
        t = dienste.uebersicht.mein_tag()
        return {
            "jetzt": _zeit(t.jetzt),
            "semester": t.semester,
            "letzter_sync": _zeit(t.letzter_sync),
            "termine": [termin_json(termin, modul_id, modul_name) for termin, modul_id, modul_name in t.termine],
            "module": [modul_json(z) for z in t.module],
            "kennzahlen": {**t.kennzahlen, "termine": len(t.termine)},
            "neueste": [neuigkeit_json(e) for e in t.neueste],
            "allgemein": [neuigkeit_json(e) for e in t.allgemein],
            "ungelesen_allgemein": t.ungelesen_allgemein,
        }

    @app.get("/api/module")
    def module():
        zeilen = dienste.uebersicht.module()
        return {
            "module": [modul_json(z) for z in zeilen],
            "ungelesen_gesamt": sum(dienste.nachrichten.ungelesen_je_modul().values()),
        }

    @app.get("/api/module/{modul_id}")
    def modul(modul_id: str):
        for z in dienste.uebersicht.module():
            if z.modul.id == modul_id:
                return modul_json(z)
        raise HTTPException(404, "Modul nicht gefunden")

    @app.get("/api/neuigkeiten")
    def neuigkeiten(
        modul: str | None = None,
        typ: QuellenTyp | None = None,
        nur_ungelesen: bool = False,
        allgemein: bool = False,
    ):
        eintraege = dienste.nachrichten.neuigkeiten(modul, typ, nur_ungelesen, allgemein)
        return {"eintraege": [neuigkeit_json(e) for e in eintraege]}

    @app.post("/api/gelesen")
    def gelesen(daten: GelesenDaten):
        return {"geaendert": dienste.nachrichten.als_gelesen_markieren(daten.typ, daten.id)}

    @app.post("/api/gelesen/alle")
    def alle_gelesen(daten: AlleGelesenDaten):
        return {"anzahl": dienste.nachrichten.alle_als_gelesen_markieren(daten.modul_id, daten.typ, daten.allgemein)}

    @app.get("/api/module/{modul_id}/dateien")
    def dateien(modul_id: str, suche: str = "", ordner: str | None = None, nur_neue: bool = False):
        alle = dienste.dateien.dateien(modul_id)
        gefiltert = dienste.dateien.dateien(modul_id, suche, ordner, nur_neue)
        return {
            "ordner": [{"name": n, "anzahl": a} for n, a in dienste.dateien.ordner(modul_id).items()],
            "gesamt": len(alle),
            "lesbar": sum(1 for e in alle if e.lesbar),
            "dateien": [datei_json(e) for e in gefiltert],
        }

    @app.get("/api/suche")
    def suche(q: str = Query("", max_length=200)):
        return {"dateien": [datei_json(e) for e in dienste.dateien.suchen(q)]}

    @app.post("/api/dateien/{datei_id}/oeffnen")
    def datei_oeffnen(datei_id: str):
        dienste.dateien.oeffnen(datei_id)
        return {"ok": True}

    @app.post("/api/module/{modul_id}/ordner-oeffnen")
    def ordner_oeffnen(modul_id: str):
        dienste.dateien.ordner_oeffnen(modul_id)
        return {"ok": True}

    # --- Inhaltssuche -----------------------------------------------------------------

    @app.get("/api/inhaltssuche")
    def inhaltssuche(q: str = Query("", max_length=200), modul: str | None = None):
        """Volltextsuche in Dateien, Ankündigungen und Nachrichten; jeder Treffer nennt seine Quelle (NFR-04)."""
        return {"treffer": [treffer_json(t) for t in dienste.inhaltssuche.suchen(q, modul)]}

    return app
