#!/usr/bin/env python3
"""Spike: Stud.IP-Daten live abfragen und als lokales Dashboard anzeigen.

Fragt über die Stud.IP-JSON:API die Kurse des aktuellen Semesters ab, je Kurs
den Ordnerbaum mit Dateien, die Lehrenden, die Termine und die Ankündigungen,
dazu den Posteingang mit den Nachrichtentexten. Daraus entstehen statische
HTML-Seiten im Stil des Entwurfs "Arbeitsplatz hell" in ./out/.

Das Passwort wird nur im Speicher gehalten. Mit --merken wird es im
Schlüsselbund des Betriebssystems abgelegt (benötigt das Paket "keyring").
Die Seiten laden nichts aus dem Internet nach.
"""

from __future__ import annotations

import argparse
import datetime as dt
import getpass
import html
import json
import os
import re
import sys
import webbrowser
from pathlib import Path
from urllib.parse import urljoin

import requests

try:
    import keyring
except ImportError:
    keyring = None

BASE_URL = "https://elearning.hs-flensburg.de/jsonapi.php/v1/"
KEYRING_SERVICE = "studip-tutor"
OUT_DIR = Path(__file__).resolve().parent / "out"
MAX_FILE_SIZE = 50 * 1024 * 1024
SUPPORTED_MIME = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
    "text/plain",
}
LECTURER_PERMISSIONS = {"dozent", "tutor"}
WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]
STOPWORDS = {"und", "für", "in", "die", "der", "des", "den", "mit", "von", "the", "of", "and", "to"}


class ApiError(Exception):
    """Ein Endpunkt hat mit einem Fehlerstatus geantwortet."""

    def __init__(self, status: int, path: str):
        super().__init__(f"HTTP {status} bei {path}")
        self.status = status


class StudIP:
    """Minimaler Lese-Client für die Stud.IP-JSON:API mit Basic Auth."""

    def __init__(self, username: str, password: str, dump_dir: Path | None = None):
        self._session = requests.Session()
        self._session.auth = (username, password)
        self._session.headers["Accept"] = "application/vnd.api+json"
        self._dump_dir = dump_dir
        self.request_count = 0

    def get(self, path: str, params: dict | None = None) -> dict:
        response = self._session.get(urljoin(BASE_URL, path), params=params, timeout=30)
        self.request_count += 1
        if response.status_code == 401:
            raise SystemExit("Anmeldung fehlgeschlagen: Benutzername oder Passwort falsch.")
        if not response.ok:
            raise ApiError(response.status_code, path.split("?")[0])
        data = response.json()
        if self._dump_dir:
            name = re.sub(r"[^A-Za-z0-9]+", "_", path.split("?")[0]).strip("_")[-80:]
            target = self._dump_dir / f"{self.request_count:03d}_{name}.json"
            target.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
        return data

    def get_all(self, path: str, params: dict | None = None, max_pages: int = 50) -> list[dict]:
        """Lädt alle Seiten einer Liste, indem es links.next folgt."""
        data = self.get(path, params)
        items = list(data.get("data", []))
        pages = 1
        while data.get("links", {}).get("next") and pages < max_pages:
            data = self.get(data["links"]["next"])
            items.extend(data.get("data", []))
            pages += 1
        return items


# --- Hilfsfunktionen -------------------------------------------------------

def parse_time(value) -> dt.datetime | None:
    if not value:
        return None
    try:
        return dt.datetime.fromisoformat(str(value)).astimezone()
    except ValueError:
        return None


def rel_id(resource: dict, name: str) -> str | None:
    data = (resource.get("relationships", {}).get(name) or {}).get("data")
    return data.get("id") if isinstance(data, dict) else None


def first(attrs: dict, *keys):
    for key in keys:
        if attrs.get(key) not in (None, ""):
            return attrs[key]
    return None


def e(value) -> str:
    return html.escape(str(value), quote=True)


def html_to_text(value) -> str:
    """Macht aus Stud.IP-HTML lesbaren Text. Bilder, Skripte und Links fallen weg."""
    if not value:
        return ""
    text = re.sub(r"(?is)<(script|style)\b.*?</\1>|<!--.*?-->", "", str(value))
    text = re.sub(r"(?i)<br\s*/?>|</(p|div|h[1-6]|tr|ul|ol)>", "\n", text)
    text = re.sub(r"(?i)<li\b[^>]*>", "\n• ", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = html.unescape(text).replace("\xa0", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


# --- Abfragen --------------------------------------------------------------

def current_semester(semesters: list[dict], now: dt.datetime) -> dict | None:
    for semester in semesters:
        if semester["attributes"].get("is-current"):
            return semester
    for semester in semesters:
        start = parse_time(semester["attributes"].get("start"))
        end = parse_time(semester["attributes"].get("end"))
        if start and end and start <= now <= end:
            return semester
    return None


def is_in_semester(course: dict, semesters_by_id: dict, current: dict) -> bool:
    """Ein Kurs ist aktiv, wenn das aktuelle Semester in seinem Zeitraum liegt."""
    start = semesters_by_id.get(rel_id(course, "start-semester"))
    if start is None:
        return False
    if parse_time(start["attributes"]["start"]) > parse_time(current["attributes"]["start"]):
        return False
    end_id = rel_id(course, "end-semester")
    if end_id is None:
        return True  # unbegrenzter Kurs
    end = semesters_by_id.get(end_id)
    return end is not None and parse_time(end["attributes"]["end"]) >= parse_time(current["attributes"]["end"])


def load_files(api: StudIP, course: dict) -> tuple[list[dict], list[dict], set[str]]:
    """Liefert Ordner und Dateien eines Kurses und die Besitzer seiner Ordner."""
    if "folders" not in course.get("relationships", {}):
        return [], [], set()  # Dateibereich im Kurs deaktiviert
    folders, files, owners = [], [], set()
    for folder in api.get_all(f"courses/{course['id']}/folders"):
        attrs = folder["attributes"]
        if attrs.get("folder-type") == "HomeworkFolder" or not attrs.get("is-readable", True):
            continue
        owner = rel_id(folder, "owner")
        if owner:
            owners.add(owner)
        folders.append({
            "id": folder["id"],
            "name": attrs.get("name") or "Ordner",
            "parent": rel_id(folder, "parent"),
            "type": attrs.get("folder-type", ""),
        })
        count = (folder.get("relationships", {}).get("file-refs") or {}).get("meta", {}).get("count")
        if count == 0:
            continue
        for ref in api.get_all(f"folders/{folder['id']}/file-refs"):
            a = ref["attributes"]
            files.append({
                "id": ref["id"],
                "name": a.get("name", "?"),
                "description": html_to_text(a.get("description")),
                "folder": attrs.get("name", ""),
                "folder_id": folder["id"],
                "mkdate": parse_time(a.get("mkdate")),
                "chdate": parse_time(a.get("chdate")),
                "size": a.get("filesize") or 0,
                "mime": a.get("mime-type", ""),
                "downloadable": a.get("is-downloadable", True),
            })
    return folders, files, owners


def load_lecturers(api: StudIP, course: dict) -> dict[str, str]:
    """Liefert die Lehrenden eines Kurses als Nutzer-ID mit Rolle (dozent oder tutor)."""
    people = {}
    for member in api.get_all(f"courses/{course['id']}/memberships", {"page[limit]": 100}, max_pages=10):
        permission = member.get("attributes", {}).get("permission")
        if permission in LECTURER_PERMISSIONS:
            people[rel_id(member, "user") or member["id"].split("_")[-1]] = permission
    return people


def load_names(api: StudIP, user_ids: set[str], names: dict[str, str | None]) -> None:
    """Ergänzt fehlende Namen über users/{id}. Nicht sichtbare Profile bleiben leer."""
    for user_id in sorted(user_ids - names.keys()):
        try:
            names[user_id] = first(api.get(f"users/{user_id}")["data"]["attributes"], "formatted-name", "username")
        except ApiError:
            names[user_id] = None


def to_event(resource: dict, course_title: str | None) -> dict | None:
    a = resource.get("attributes", {})
    start = parse_time(first(a, "start", "begin", "start-date"))
    if start is None:
        return None
    label = first(a, "title", "summary", "categories") or ""
    return {
        "start": start,
        "end": parse_time(first(a, "end", "end-date")),
        "title": course_title or first(a, "title", "summary") or "Termin",
        "label": ", ".join(map(str, label)) if isinstance(label, list) else str(label),
        "room": first(a, "location", "room") or "",
        "info": first(a, "location", "room", "description") or "",
        "cancelled": bool(first(a, "is-cancelled", "cancelled", "canceled")),
    }


def load_course_events(api: StudIP, course: dict, warnings: list[str]) -> list[dict]:
    title = course["attributes"].get("title")
    try:
        resources = api.get_all(f"courses/{course['id']}/events", max_pages=10)
    except ApiError as error:
        warnings.append(f"Termine von {title} nicht lesbar ({error}).")
        return []
    events = [ev for ev in (to_event(r, title) for r in resources) if ev]
    return sorted(events, key=lambda ev: ev["start"])


def load_today_events(api: StudIP, user_id: str, modules: list[dict], today: dt.date, warnings: list[str]) -> list[dict]:
    events = []
    try:
        for resource in api.get_all(f"users/{user_id}/events", max_pages=10):
            event = to_event(resource, None)
            if event and event["start"].date() == today:
                events.append(event)
    except ApiError as error:
        warnings.append(f"Persönlicher Kalender nicht lesbar ({error}), nutze Kurstermine.")
    if not events:
        events = [ev for m in modules for ev in m["events"] if ev["start"].date() == today]
    return sorted(events, key=lambda ev: ev["start"])


def load_news(api: StudIP, course: dict, warnings: list[str]) -> list[dict]:
    """Ankündigungen eines Kurses. Ist der Bereich abgeschaltet, gibt es keine."""
    try:
        resources = api.get_all(f"courses/{course['id']}/news", max_pages=5)
    except ApiError as error:
        if error.status not in (403, 404):
            warnings.append(f"Ankündigungen von {course['attributes'].get('title')} nicht lesbar ({error}).")
        return []
    news = []
    for resource in resources:
        a = resource.get("attributes", {})
        news.append({
            "title": a.get("title") or "Ankündigung",
            "text": html_to_text(first(a, "content", "body")),
            "date": parse_time(first(a, "publication-start", "mkdate", "chdate")),
        })
    return news


def load_messages(api: StudIP, user_id: str, since: dt.datetime) -> list[dict]:
    """Lädt den Posteingang seitenweise, bis die Nachrichten älter als `since` sind."""
    params = {"page[limit]": 50, "include": "sender"}
    try:
        data = api.get(f"users/{user_id}/inbox", params)
    except ApiError:
        params.pop("include")
        data = api.get(f"users/{user_id}/inbox", params)
    messages, names, pages = [], {}, 0
    while True:
        for user in data.get("included", []):
            if user.get("type") == "users":
                names[user["id"]] = first(user.get("attributes", {}), "formatted-name", "username")
        for message in data.get("data", []):
            a = message.get("attributes", {})
            sender = message.get("relationships", {}).get("sender") or {}
            sender_id = rel_id(message, "sender")
            messages.append({
                "subject": a.get("subject") or "(ohne Betreff)",
                "body": html_to_text(first(a, "message", "content", "body")),
                "sent": parse_time(first(a, "mkdate", "date")),
                "read": bool(a.get("is-read")),
                "sender_id": sender_id,
                "sender": names.get(sender_id) or (sender.get("meta") or {}).get("name") or "Stud.IP",
            })
        pages += 1
        oldest = min((m["sent"] for m in messages if m["sent"]), default=None)
        next_link = data.get("links", {}).get("next")
        if not next_link or pages >= 5 or (oldest and oldest < since):
            break
        data = api.get(next_link)
    return [m for m in messages if not m["sent"] or m["sent"] >= since]


# --- Darstellung -----------------------------------------------------------

STYLE = """
:root{--bg:#ECEFF3;--card:#FFFFFF;--line:#D8DDE4;--line2:#E3E7EC;--text:#14171C;--muted:#5A6270;--soft:#3D4450;--chip:#EEF0F4;--field:#C9D0D9;--accent:#2E3FD9;--warn:#C2410C;--sans:"Segoe UI",system-ui,sans-serif;--mono:Consolas,"Cascadia Mono","Courier New",monospace}
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:var(--bg);color:var(--text);font-family:var(--sans);font-size:15px;line-height:1.5;font-variant-numeric:tabular-nums}
a{color:var(--text);text-decoration-thickness:1px;text-underline-offset:3px}a:hover{color:var(--accent)}
.app{display:flex;gap:10px;height:100vh;padding:10px;overflow:hidden}
.panel{min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden}
.left{flex:0 0 280px}.main{flex:1 1 auto}.right{flex:0 0 380px}
.brand{display:flex;align-items:center;gap:8px;min-height:50px;padding:6px 14px 0;font-size:16px;font-weight:800;text-decoration:none}
.logo{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:6px;background:var(--accent);color:#fff;font-size:13px;font-weight:800}
.left nav{flex:1 1 auto;min-height:0;overflow-y:auto;padding:6px 8px}
.chats{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.chats a{display:flex;align-items:center;gap:10px;min-height:52px;padding:6px 8px;border-radius:8px;text-decoration:none}
.chats a:hover{background:#F5F7FA}
.chats a[aria-current]{background:color-mix(in srgb,var(--accent) 9%,#fff)}
.badge{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:8px;background:var(--chip);font-family:var(--mono);font-size:11px}
[aria-current] .badge,.head .badge{background:var(--accent);color:#fff}
.chats .label{min-width:0}
.name{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[aria-current] .name{font-weight:700}
.meta{display:block;font-size:12px;color:var(--muted)}
.hot{color:var(--warn);font-weight:600}
.new{color:var(--accent);font-weight:600}
.status{margin:0;padding:10px 14px;border-top:1px solid var(--line2);font-size:12px;color:var(--muted)}
.head{flex:none;display:flex;align-items:center;gap:12px;padding:14px 24px;border-bottom:1px solid var(--line2)}
.head .badge{width:38px;height:38px;border-radius:9px;font-size:12px}
.head div{min-width:0}
h1{margin:0;font-size:20px;font-weight:700;line-height:1.2}
.head p{margin:0;font-size:13px;color:var(--muted)}
.scroll{flex:1 1 auto;min-height:0;overflow-y:auto;padding:4px 24px 24px}
.col{max-width:720px;margin:0 auto}
.msg{display:flex;gap:12px;padding:22px 0;border-bottom:1px solid var(--line2)}
.msg:last-child{border-bottom:0}
.msg:target{background:color-mix(in srgb,var(--accent) 5%,#fff)}
.avatar{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:8px;background:var(--chip);font-size:12px;font-weight:800}
.msg .body{flex:1 1 auto;min-width:0}
.from{margin:0;font-size:12px;color:var(--muted)}
.msg h2{margin:4px 0 0;font-size:17px;font-weight:700;line-height:1.4}
.text{margin:6px 0 0;font-size:15px;line-height:1.65;white-space:pre-line;overflow-wrap:anywhere}
.facts{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 16px;margin:10px 0 0;font-size:14px}
.facts dt{color:var(--muted)}.facts dd{margin:0;overflow-wrap:anywhere}
.more{margin-top:8px}
.more>summary{display:inline-flex;align-items:center;gap:6px;min-height:36px;color:var(--accent);font-size:14px;font-weight:600}
.events{list-style:none;margin:8px 0 0;padding:0;font-size:14px}
.events li{display:grid;grid-template-columns:170px minmax(0,1fr);gap:12px;padding:6px 0;border-top:1px solid var(--line2)}
.events li:first-child{border-top:0}
.events .d{color:var(--soft)}
.cancel{color:var(--muted);text-decoration:line-through}
.composer{flex:none;padding:12px 24px 16px}
.composer div{max-width:720px;margin:0 auto;padding:12px 14px;border:1px solid var(--field);border-radius:12px;font-size:15px;color:var(--muted)}
.tabs{flex:none;display:flex;gap:2px;padding:8px;border-bottom:1px solid var(--line2)}
.tabs button{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:0 8px;border:0;border-radius:8px;background:transparent;color:var(--muted);font:inherit;font-size:13px;white-space:nowrap;cursor:pointer}
.tabs button[aria-selected=true]{background:var(--chip);color:var(--text);font-weight:700}
.tabs .n{font-size:12px;font-weight:700;color:var(--accent)}
.pane{flex:1 1 auto;min-height:0;overflow-y:auto;padding:8px 16px 18px}
.pane[hidden]{display:none}
h3{margin:16px 0 2px;font-size:13px;font-weight:600;color:var(--muted)}
.pane>h3:first-child{margin-top:6px}
.list{list-style:none;margin:0;padding:0}
.list li{padding:10px 0;border-top:1px solid var(--line2)}
.list li:first-child{border-top:0}
.row{display:flex;justify-content:space-between;gap:10px}
.row .t{min-width:0;font-size:14px;overflow-wrap:anywhere}
.row .t a{text-decoration:none}
.unread .t{font-weight:700}
.when{flex:none;display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--muted)}
.dot{width:7px;height:7px;border-radius:50%;background:var(--accent)}
.sub{display:block;font-size:12px;font-weight:400;color:var(--muted)}
.empty{margin:8px 0;font-size:13px;color:var(--muted)}
summary{list-style:none;cursor:pointer}summary::-webkit-details-marker{display:none}
.mailbody>summary{display:block}
.mailbody .text{font-size:14px}
.search{width:100%;min-height:40px;margin-top:4px;padding:0 12px;border:1px solid var(--field);border-radius:8px;color:var(--text);font:inherit;font-size:14px}
.tree{margin-top:6px;font-size:14px}
.tree summary{display:flex;align-items:center;gap:8px;min-height:40px;font-weight:600}
.chev{display:inline-block;width:10px;color:var(--muted);transition:transform .15s}
details[open]>summary .chev{transform:rotate(90deg)}
.cnt{margin-left:auto;font-size:12px;font-weight:400;color:var(--muted)}
.tree ul{list-style:none;margin:0 0 6px 4px;padding:0 0 0 14px;border-left:1px solid var(--line2);font-size:13px}
.file{display:flex;justify-content:space-between;gap:10px;padding:5px 0}
.file>span:first-child{min-width:0;overflow-wrap:anywhere}
.file .info{flex:none;font-size:12px;color:var(--muted)}
.file.skip>span:first-child{color:var(--muted)}
.file[hidden],.tree details[hidden]{display:none}
.drop{margin:12px 0 0;padding:14px;border:1px dashed var(--field);border-radius:8px;font-size:13px;text-align:center;color:var(--muted)}
.note{margin:10px 0 0;font-size:12px;color:var(--muted)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
"""

SCRIPT = """
document.querySelectorAll('[role=tablist]').forEach(function (list) {
  var tabs = Array.prototype.slice.call(list.querySelectorAll('[role=tab]'));
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) {
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        document.getElementById(t.getAttribute('aria-controls')).hidden = t !== tab;
      });
    });
  });
});
var search = document.querySelector('.search');
if (search) {
  var tree = document.querySelector('.tree');
  var folders = Array.prototype.slice.call(tree.querySelectorAll('details'));
  folders.forEach(function (d) { d.dataset.open = d.open ? '1' : ''; });
  search.addEventListener('input', function () {
    var q = search.value.trim().toLowerCase();
    tree.querySelectorAll('.file').forEach(function (li) { li.hidden = q !== '' && li.dataset.q.indexOf(q) < 0; });
    folders.forEach(function (d) {
      var hit = q === '' || d.querySelector('.file:not([hidden])') !== null;
      d.hidden = !hit;
      d.open = q === '' ? d.dataset.open === '1' : hit;
    });
    document.getElementById('kein-treffer').hidden = q === '' || tree.querySelector('.file:not([hidden])') !== null;
  });
}
"""


def fmt_when(value: dt.datetime | None, now: dt.datetime) -> str:
    if value is None:
        return "–"
    if value.date() == now.date():
        return f"heute {value:%H:%M}"
    if value.date() == now.date() - dt.timedelta(days=1):
        return "gestern"
    return f"{value:%d.%m.}"


def fmt_long(value: dt.datetime | None) -> str:
    return f"{WEEKDAYS[value.weekday()]} {value:%d.%m.%Y, %H:%M}" if value else "ohne Datum"


def fmt_span(ev: dict) -> str:
    end = f"–{ev['end']:%H:%M}" if ev["end"] else ""
    return f"{WEEKDAYS[ev['start'].weekday()]} {ev['start']:%d.%m.}, {ev['start']:%H:%M}{end}"


def fmt_size(size: int) -> str:
    if size >= 1024 * 1024:
        return f"{size / 1024 / 1024:.1f} MB".replace(".", ",")
    return f"{max(1, round(size / 1024))} KB"


def badge_code(title: str) -> str:
    """Kürzel für die Chatliste, z. B. "ERP" oder "SE"."""
    words = [w for w in re.findall(r"[A-Za-zÄÖÜäöüß0-9]+", title) if w.lower() not in STOPWORDS]
    if not words:
        return "?"
    if 2 <= len(words[0]) <= 4 and words[0].isupper():
        return words[0]
    return (words[0][0] + words[1][0]).upper() if len(words) > 1 else words[0][:2].upper()


def initials(name: str) -> str:
    words = [w for w in name.split() if not w.endswith(".")]
    if not words:
        return "?"
    return (words[0][0] + (words[-1][0] if len(words) > 1 else "")).upper()


def module_page(module: dict) -> str:
    return f"modul-{module['id']}.html"


def recent_files(files: list[dict], since: dt.datetime) -> list[dict]:
    return sorted((f for f in files if f["chdate"] and f["chdate"] >= since), key=lambda f: f["chdate"], reverse=True)


def file_kind(f: dict) -> str:
    suffix = Path(f["name"]).suffix.lstrip(".").upper()
    return suffix or (f["mime"].split("/")[-1].upper() if f["mime"] else "Datei")


def skip_reason(f: dict) -> str | None:
    """Warum eine Datei nicht als Text übernommen wird, sonst None."""
    if not f["downloadable"]:
        return "nicht herunterladbar"
    if f["size"] > MAX_FILE_SIZE:
        return "größer als 50 MB"
    if f["mime"] not in SUPPORTED_MIME:
        return "Dateityp nicht unterstützt"
    return None


def left_sidebar(modules: list[dict], active: str, events: list[dict], general_unread: int, since: dt.datetime, stats: dict) -> str:
    def item(href, code, title, meta, is_active):
        current = ' aria-current="page"' if is_active else ""
        return (
            f'<li><a href="{href}" title="{e(title)}"{current}><span class="badge" aria-hidden="true">{e(code)}</span>'
            f'<span class="label"><span class="name">{e(title)}</span><span class="meta">{meta}</span></span></a></li>'
        )

    tag_meta = f"{len(events)} Termine" + (f' · <span class="hot">{general_unread} ungelesen</span>' if general_unread else "")
    items = [item("index.html", "TAG", "Mein Tag", tag_meta, active == "index")]
    for module in modules:
        parts = []
        new = len(recent_files(module["files"], since))
        unread = sum(1 for m in module["messages"] if not m["read"])
        if new:
            parts.append(f"{new} neu")
        if unread:
            parts.append(f'<span class="hot">{unread} ungelesen</span>')
        items.append(item(module_page(module), badge_code(module["title"]), module["title"], " · ".join(parts) or "–", active == module["id"]))
    return (
        '<aside class="panel left" aria-label="Chats">'
        '<a class="brand" href="index.html"><span class="logo" aria-hidden="true">S</span>StudIP-Tutor</a>'
        f'<nav aria-label="Chats"><ul class="chats">{"".join(items)}</ul></nav>'
        f'<p class="status">Stand {e(stats["time"])} · Live-Daten · Modell nicht angebunden<br>'
        f'{stats["requests"]} Anfragen · {stats["files"]} Dateien</p></aside>'
    )


def main_panel(code: str, heading: str, subline: str, entries: str, placeholder: str) -> str:
    return (
        f'<header class="head"><span class="badge" aria-hidden="true">{e(code)}</span>'
        f'<div><h1>{e(heading)}</h1><p>{e(subline)}</p></div></header>'
        f'<div class="scroll"><div class="col">{entries}</div></div>'
        f'<div class="composer"><div>{e(placeholder)}</div></div>'
    )


def entry(avatar: str, sender_html: str, inner: str, anchor: str = "") -> str:
    ident = f' id="{anchor}"' if anchor else ""
    return (
        f'<article class="msg"{ident}><span class="avatar" aria-hidden="true">{e(avatar)}</span>'
        f'<div class="body"><p class="from">{sender_html}</p>{inner}</div></article>'
    )


def side_panel(label: str, tabs: list[tuple[str, str, int, str]]) -> str:
    buttons, panes = [], []
    for i, (key, title, count, body) in enumerate(tabs):
        badge = f'<span class="n">{count}</span>' if count else ""
        buttons.append(
            f'<button type="button" role="tab" id="tab-{key}" aria-controls="pane-{key}" '
            f'aria-selected="{"true" if i == 0 else "false"}">{e(title)}{badge}</button>'
        )
        panes.append(f'<div class="pane" role="tabpanel" id="pane-{key}" aria-labelledby="tab-{key}"{"" if i == 0 else " hidden"}>{body}</div>')
    return f'<aside class="panel right" aria-label="{e(label)}"><div class="tabs" role="tablist">{"".join(buttons)}</div>{"".join(panes)}</aside>'


def page(title: str, left: str, main: str, right: str) -> str:
    return (
        f'<!doctype html><html lang="de"><head><meta charset="utf-8"><title>{e(title)} – StudIP-Tutor (Spike)</title>'
        '<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="style.css"></head>'
        f'<body><div class="app">{left}<main class="panel main">{main}</main>{right}</div><script src="app.js"></script></body></html>'
    )


def update_list(items: list[dict], now: dt.datetime) -> str:
    """Liste für "Neu": Dateien, Nachrichten und Ankündigungen, neueste zuerst."""
    if not items:
        return '<p class="empty">Nichts Neues.</p>'
    rows = []
    for it in sorted(items, key=lambda it: it["when"] or now, reverse=True):
        title = f'<a href="{it["href"]}">{e(it["title"])}</a>' if it.get("href") else e(it["title"])
        sr = '<span class="sr">Ungelesen: </span>' if it["fresh"] else ""
        dot = '<span class="dot" aria-hidden="true"></span>' if it["fresh"] else ""
        rows.append(
            f'<li class="{"unread" if it["fresh"] else ""}"><div class="row"><span class="t">{sr}{title}</span>'
            f'<span class="when">{e(fmt_when(it["when"], now))}{dot}</span></div><span class="sub">{e(it["sub"])}</span></li>'
        )
    return f'<ul class="list">{"".join(rows)}</ul>'


def mail_list(messages: list[dict], now: dt.datetime) -> str:
    """Nachrichten mit aufklappbarem Text, neueste zuerst."""
    if not messages:
        return '<p class="empty">Keine Nachrichten.</p>'
    rows = []
    for m in sorted(messages, key=lambda m: m["sent"] or now, reverse=True):
        unread = not m["read"]
        head = (
            f'<span class="row"><span class="t">{"<span class=sr>Ungelesen: </span>" if unread else ""}{e(m["subject"])}</span>'
            f'<span class="when">{e(fmt_when(m["sent"], now))}{"<span class=dot aria-hidden=true></span>" if unread else ""}</span></span>'
            f'<span class="sub">{e(m["sender"])}</span>'
        )
        body = f'<p class="text">{e(m["body"])}</p>' if m["body"] else '<p class="empty">Kein Text.</p>'
        rows.append(f'<li class="{"unread" if unread else ""}"><details class="mailbody"><summary>{head}</summary>{body}</details></li>')
    return f'<ul class="list">{"".join(rows)}</ul>'


def event_list(events: list[dict], with_title: bool = False) -> str:
    rows = []
    for ev in events:
        parts = (ev["title"] if with_title else "", ev["label"] if ev["label"] != ev["title"] else "", ev["room"])
        what = " · ".join(p for p in parts if p) or "Termin"
        cls = ' class="cancel"' if ev["cancelled"] else ""
        state = " · fällt aus" if ev["cancelled"] else ""
        rows.append(f'<li{cls}><span class="d">{e(fmt_span(ev))}</span><span>{e(what)}{state}</span></li>')
    return f'<ul class="events">{"".join(rows)}</ul>'


def folder_tree(module: dict) -> tuple[list[dict], list[dict]]:
    """Baut aus der flachen Ordnerliste einen Baum. Der Hauptordner des Kurses entfällt."""
    nodes = {f["id"]: dict(f, children=[], files=[]) for f in module["folders"]}
    roots, top_files = [], []
    for node in nodes.values():
        parent = nodes.get(node["parent"])
        (parent["children"] if parent else roots).append(node)
    for f in module["files"]:
        node = nodes.get(f["folder_id"])
        (node["files"] if node else top_files).append(f)
    top = []
    for node in roots:
        if node["type"] == "RootFolder":
            top.extend(node["children"])
            top_files.extend(node["files"])
        else:
            top.append(node)
    return top, top_files


def count_files(node: dict) -> int:
    return len(node["files"]) + sum(count_files(c) for c in node["children"])


def file_item(f: dict, since: dt.datetime, now: dt.datetime) -> str:
    reason = skip_reason(f)
    detail = f"{file_kind(f)} · {fmt_size(f['size'])}" + (f" · nicht übernommen: {reason}" if reason else "")
    if f["description"]:
        detail += f" · {f['description'][:120]}"
    if f["chdate"] and f["chdate"] >= since:
        when = '<span class="new">neu</span>' if f["mkdate"] and f["mkdate"] >= since else '<span class="new">geändert</span>'
    else:
        when = e(fmt_when(f["chdate"], now))
    return (
        f'<li class="file{" skip" if reason else ""}" data-q="{e(f["name"].lower())}">'
        f'<span>{e(f["name"])}<span class="sub">{e(detail)}</span></span><span class="info">{when}</span></li>'
    )


def folder_html(node: dict, since: dt.datetime, now: dt.datetime) -> str:
    total = count_files(node)
    if not total:
        return ""
    has_new = any(f["chdate"] and f["chdate"] >= since for f in node["files"])
    inner = "".join(folder_html(c, since, now) for c in sorted(node["children"], key=lambda c: c["name"].lower()))
    inner += "".join(file_item(f, since, now) for f in sorted(node["files"], key=lambda f: f["name"].lower()))
    return (
        f'<details{" open" if has_new else ""}><summary><span class="chev" aria-hidden="true">›</span>{e(node["name"])}'
        f'<span class="cnt">{total}</span></summary><ul>{inner}</ul></details>'
    )


def module_main(module: dict, semester: dict, now: dt.datetime) -> str:
    files = module["files"]
    readable = sum(1 for f in files if not skip_reason(f))
    folder_count = len({f["folder_id"] for f in files})
    latest = max(files, key=lambda f: f["chdate"] or now - dt.timedelta(days=9999), default=None)

    facts = [("Nummer", module["number"]), ("Untertitel", module["subtitle"]), ("Ort", module["location"]),
             ("Lehrende", ", ".join(module["people"]["dozent"])), ("Tutor:innen", ", ".join(module["people"]["tutor"])),
             ("Semester", semester["attributes"].get("title", ""))]
    if files:
        facts.append(("Dateien", f"{len(files)} in {folder_count} Ordnern, davon {readable} als Text nutzbar"))
    if latest and latest["chdate"]:
        facts.append(("Zuletzt geändert", f"{latest['name']} ({fmt_long(latest['chdate'])})"))
    overview = '<h2>Überblick</h2><dl class="facts">' + "".join(f"<dt>{e(k)}</dt><dd>{e(v)}</dd>" for k, v in facts if v) + "</dl>"
    if module["description"]:
        overview += f'<details class="more"><summary>Beschreibung anzeigen</summary><p class="text">{e(module["description"])}</p></details>'
    entries = [entry("i", "Stud.IP · Überblick ohne KI", overview)]

    events = module["events"]
    if events:
        upcoming = [ev for ev in events if (ev["end"] or ev["start"]) >= now]
        text = f"{len(events)} Termine im Semester, {len(events) - len(upcoming)} davon vorbei."
        inner = f'<h2>Termine</h2><p class="text">{e(text)}</p>'
        if upcoming:
            inner += event_list(upcoming[:5])
        if len(events) > 5 or len(upcoming) < len(events):
            inner += f'<details class="more"><summary>Alle {len(events)} Termine anzeigen</summary>{event_list(events)}</details>'
        entries.append(entry("i", "Stud.IP · Termine", inner))

    feed = [("n", i, n["date"], n) for i, n in enumerate(module["news"])] + [("m", i, m["sent"], m) for i, m in enumerate(module["messages"])]
    for kind, i, when, item in sorted(feed, key=lambda x: x[2] or now, reverse=True):
        if kind == "n":
            inner = f'<h2>{e(item["title"])}</h2><p class="text">{e(item["text"] or "Kein Text.")}</p>'
            entries.append(entry("i", f"Ankündigung · {e(fmt_long(when))}", inner, f"n-{i}"))
        else:
            unread = ' · <span class="new">ungelesen</span>' if not item["read"] else ""
            inner = f'<h2>{e(item["subject"])}</h2><p class="text">{e(item["body"] or "Kein Text.")}</p>'
            entries.append(entry(initials(item["sender"]), f"E-Mail · {e(item['sender'])} · {e(fmt_long(when))}{unread}", inner, f"m-{i}"))
    if not feed:
        entries.append(entry("i", "Stud.IP", '<p class="text">Keine Ankündigungen und keine Nachrichten der Lehrenden in diesem Semester.</p>'))

    subline = " · ".join(p for p in (module["number"], ", ".join(module["people"]["dozent"][:2]), semester["attributes"].get("title", "")) if p)
    placeholder = f"Frag etwas zu {module['title']} … (Tutor im Spike noch nicht angebunden, EP-04)"
    return main_panel(badge_code(module["title"]), module["title"], subline, "".join(entries), placeholder)


def module_side(module: dict, now: dt.datetime, since: dt.datetime, days: int) -> str:
    files = module["files"]
    updates = [
        {"title": f["name"], "when": f["chdate"], "fresh": True,
         "sub": f"{'Neue' if f['mkdate'] and f['mkdate'] >= since else 'Geänderte'} Datei in {f['folder']}"}
        for f in recent_files(files, since)
    ]
    updates += [
        {"title": m["subject"], "when": m["sent"], "fresh": not m["read"], "sub": f"E-Mail von {m['sender']}", "href": f"#m-{i}"}
        for i, m in enumerate(module["messages"]) if m["sent"] and m["sent"] >= since
    ]
    updates += [
        {"title": n["title"], "when": n["date"], "fresh": True, "sub": "Ankündigung", "href": f"#n-{i}"}
        for i, n in enumerate(module["news"]) if n["date"] and n["date"] >= since
    ]
    today = [ev for ev in module["events"] if ev["start"].date() == now.date()]
    aktuell = ""
    if today:
        aktuell += "<h3>Heute</h3>" + event_list(today)
    aktuell += (
        '<h3>Fristen</h3><p class="empty">Im Spike ist keine Fristen-Quelle angebunden (US-12, US-14).</p>'
        f'<h3>Neu in den letzten {days} Tagen</h3>{update_list(updates, now)}'
    )

    top, top_files = folder_tree(module)
    tree = "".join(folder_html(n, since, now) for n in sorted(top, key=lambda n: n["name"].lower()))
    if top_files:
        tree += '<ul style="border:0;padding:0;margin:0">' + "".join(file_item(f, since, now) for f in sorted(top_files, key=lambda f: f["name"].lower())) + "</ul>"
    if files:
        readable = sum(1 for f in files if not skip_reason(f))
        dateien = (
            f'<input type="search" class="search" aria-label="Dateien in {e(module["title"])} durchsuchen" placeholder="Dateien suchen">'
            f'<p class="note">{readable} von {len(files)} Dateien werden als Text übernommen. Grau: Video, zu groß oder Typ nicht unterstützt.</p>'
            f'<div class="tree">{tree}</div><p class="empty" id="kein-treffer" hidden>Keine Datei gefunden.</p>'
        )
    else:
        dateien = '<p class="empty">Keine Dateien oder Dateibereich deaktiviert.</p>'

    arbeit = (
        f'<h3>Deine Dateien zu {e(module["title"])}</h3>'
        '<p class="drop">Dateien hierher ziehen</p>'
        '<p class="note">Ein normaler Ordner auf deinem Rechner. Der Tutor liest alle Dateien darin mit. '
        'Im Spike noch nicht angebunden (US-18).</p>'
    )
    return side_panel(f"Modul {module['title']}", [
        ("aktuell", "Aktuell", len(updates), aktuell),
        ("dateien", "Dateien", 0, dateien),
        ("arbeit", "Arbeitsbereich", 0, arbeit),
    ])


def render(modules, general, events, warnings, semester, days, now, stats) -> Path:
    since = now - dt.timedelta(days=days)
    general_unread = sum(1 for m in general if not m["read"])
    all_new = [dict(f, module=m) for m in modules for f in recent_files(m["files"], since)]
    all_unread = general_unread + sum(1 for m in modules for msg in m["messages"] if not msg["read"])

    # Mein Tag
    if events:
        upcoming = [ev for ev in events if (ev["end"] or ev["start"]) >= now]
        nxt = f" Als Nächstes: {upcoming[0]['title']} um {upcoming[0]['start']:%H:%M}." if upcoming else " Alle sind schon vorbei."
        day = f"Heute stehen {len(events)} Termine an.{nxt}"
    else:
        day = "Heute stehen keine Termine an."
    summary = (
        f"{day} In den letzten {days} Tagen kamen {len(all_new)} Dateien in "
        f"{sum(1 for m in modules if recent_files(m['files'], since))} Modulen neu dazu oder wurden geändert. "
        f"Du hast {all_unread} ungelesene Nachrichten, davon {general_unread} ohne Modul."
    )
    entries = entry("i", f"Stud.IP · {now:%H:%M} · Zusammenfassung ohne KI", f'<p class="text">{e(summary)}</p>')
    if all_new:
        rows = "".join(
            f'<li><div class="row"><span class="t">{e(f["name"])}</span><span class="when">{e(fmt_when(f["chdate"], now))}</span></div>'
            f'<span class="sub"><a href="{module_page(f["module"])}">{e(f["module"]["title"])}</a> · {e(f["folder"])}</span></li>'
            for f in sorted(all_new, key=lambda f: f["chdate"], reverse=True)
        )
        entries += entry("i", "Stud.IP · Neue und geänderte Dateien", f'<h2>Neu in den letzten {days} Tagen</h2><ul class="list">{rows}</ul>')
    if warnings:
        entries += entry("!", "Hinweise zur Abfrage", '<ul class="text">' + "".join(f"<li>{e(w)}</li>" for w in warnings) + "</ul>")

    today_html = event_list(events, with_title=True) if events else '<p class="empty">Heute keine Termine.</p>'
    right = side_panel("Heute und allgemeine Nachrichten", [
        ("heute", "Heute", len(events), today_html),
        ("post", "Post", general_unread, mail_list(general, now)
         + '<p class="note">Nachrichten der Lehrenden stehen beim jeweiligen Modul.</p>'),
    ])
    weekday = WEEKDAYS[now.weekday()]
    subline = f"{weekday} {now:%d.%m.%Y} · {semester['attributes'].get('title', '')} · Live-Daten ohne KI"
    (OUT_DIR / "index.html").write_text(
        page("Mein Tag", left_sidebar(modules, "index", events, general_unread, since, stats),
             main_panel("TAG", "Mein Tag", subline, entries, "Frag etwas zu deinem Tag … (Tutor im Spike noch nicht angebunden)"), right),
        encoding="utf-8",
    )

    # Ein Chat pro Modul
    for module in modules:
        (OUT_DIR / module_page(module)).write_text(
            page(module["title"], left_sidebar(modules, module["id"], events, general_unread, since, stats),
                 module_main(module, semester, now), module_side(module, now, since, days)),
            encoding="utf-8",
        )

    (OUT_DIR / "style.css").write_text(STYLE.strip() + "\n", encoding="utf-8")
    (OUT_DIR / "app.js").write_text(SCRIPT.strip() + "\n", encoding="utf-8")
    return OUT_DIR / "index.html"


# --- Ablauf ----------------------------------------------------------------

def read_password(username: str, remember: bool) -> str:
    if keyring:
        stored = keyring.get_password(KEYRING_SERVICE, username)
        if stored:
            return stored
    password = getpass.getpass("Stud.IP-Passwort (Eingabe bleibt unsichtbar): ")
    if remember:
        if keyring:
            keyring.set_password(KEYRING_SERVICE, username, password)
            print("Passwort im Schlüsselbund des Betriebssystems gespeichert.")
        else:
            print("Hinweis: Paket 'keyring' fehlt, das Passwort wird nicht gespeichert.")
    return password


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Stud.IP-Daten live abfragen und als lokales Dashboard anzeigen.")
    parser.add_argument("--user", help="Stud.IP-Benutzername (sonst Umgebungsvariable STUDIP_USER oder Abfrage)")
    parser.add_argument("--tage", type=int, default=7, help="Zeitraum für Neuigkeiten in Tagen (Standard: 7)")
    parser.add_argument("--merken", action="store_true", help="Passwort im Schlüsselbund speichern (Paket keyring nötig)")
    parser.add_argument("--dump", action="store_true", help="Rohe API-Antworten nach out/raw/ schreiben")
    parser.add_argument("--kein-browser", action="store_true", help="Ergebnis nicht automatisch im Browser öffnen")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    username = args.user or os.environ.get("STUDIP_USER") or input("Stud.IP-Benutzername: ").strip()
    password = read_password(username, args.merken)

    OUT_DIR.mkdir(exist_ok=True)
    (OUT_DIR / ".gitignore").write_text("*\n", encoding="utf-8")
    dump_dir = None
    if args.dump:
        dump_dir = OUT_DIR / "raw"
        dump_dir.mkdir(exist_ok=True)

    api = StudIP(username, password, dump_dir)
    now = dt.datetime.now().astimezone()
    warnings: list[str] = []

    print("Lade Nutzerkonto, Semester und Kurse …")
    user_id = api.get("users/me")["data"]["id"]
    semesters = api.get_all("semesters")
    semester = current_semester(semesters, now)
    if semester is None:
        raise SystemExit("Kein aktuelles Semester gefunden.")
    by_id = {s["id"]: s for s in semesters}
    courses = [c for c in api.get_all(f"users/{user_id}/courses") if is_in_semester(c, by_id, semester)]
    print(f"{len(courses)} Kurse im {semester['attributes'].get('title')}.")

    modules = []
    for course in courses:
        a = course["attributes"]
        title = a.get("title", "Kurs")
        print(f"  {title}")
        folders, files, owners = [], [], set()
        try:
            folders, files, owners = load_files(api, course)
        except ApiError as error:
            warnings.append(f"Dateien von {title} nicht lesbar ({error}).")
        try:
            lecturers = load_lecturers(api, course)
        except ApiError as error:
            warnings.append(f"Teilnehmende von {title} nicht lesbar ({error}), nutze Ordnerbesitzer als Lehrende.")
            lecturers = {owner: "dozent" for owner in owners}
        modules.append({
            "id": course["id"],
            "title": title,
            "number": a.get("course-number") or "",
            "subtitle": a.get("subtitle") or "",
            "location": a.get("location") or "",
            "description": html_to_text(a.get("description")),
            "folders": folders,
            "files": files,
            "lecturers": lecturers,
            "events": load_course_events(api, course, warnings),
            "news": load_news(api, course, warnings),
            "messages": [],
        })

    print("Lade Termine, Nachrichten und Namen der Lehrenden …")
    events = load_today_events(api, user_id, modules, now.date(), warnings)
    general, names = [], {}
    try:
        for message in load_messages(api, user_id, parse_time(semester["attributes"]["start"])):
            if message["sender_id"]:
                names.setdefault(message["sender_id"], message["sender"])
            targets = [m for m in modules if message["sender_id"] in m["lecturers"]]
            for module in targets:
                module["messages"].append(message)
            if not targets:
                general.append(message)
    except ApiError as error:
        warnings.append(f"Posteingang nicht lesbar ({error}).")
    load_names(api, {uid for m in modules for uid in m["lecturers"]}, names)
    for module in modules:
        module["people"] = {
            role: sorted(names[uid] for uid, perm in module["lecturers"].items() if perm == role and names.get(uid))
            for role in LECTURER_PERMISSIONS
        }

    stats = {"time": f"{now:%H:%M}", "requests": api.request_count, "files": sum(len(m["files"]) for m in modules)}
    index = render(modules, general, events, warnings, semester, args.tage, now, stats)
    print(f"{api.request_count} Anfragen. Dashboard: {index}")
    for warning in warnings:
        print(f"Hinweis: {warning}")
    if not args.kein_browser:
        webbrowser.open(index.as_uri())


if __name__ == "__main__":
    try:
        main()
    except requests.ConnectionError:
        sys.exit("Stud.IP nicht erreichbar. Netzverbindung prüfen.")
    except KeyboardInterrupt:
        sys.exit("Abgebrochen.")
