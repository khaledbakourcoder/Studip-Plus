"""Stud.IP-Client gegen aufgezeichnete JSON:API-Antworten (ohne Netz)."""

from datetime import datetime, timezone

import httpx
import pytest

from studip_tutor.infrastruktur.studip_client import (
    AnmeldungFehlgeschlagen,
    StudIPClient,
    StudIPNichtErreichbar,
    html_zu_text,
)

BASIS = "https://studip.test/jsonapi.php/v1/"


def client(routen: dict, gesehen: list | None = None) -> StudIPClient:
    """Antwortet je Pfad (ohne Abfrageparameter) mit dem hinterlegten JSON."""

    def behandeln(anfrage: httpx.Request) -> httpx.Response:
        if gesehen is not None:
            gesehen.append(anfrage)
        pfad = anfrage.url.path.split("/v1/", 1)[1]
        seite = anfrage.url.params.get("page[offset]")
        schluessel = f"{pfad}?{seite}" if seite else pfad
        if schluessel not in routen:
            return httpx.Response(404, json={"errors": [{"status": "404"}]})
        status, daten = routen[schluessel] if isinstance(routen[schluessel], tuple) else (200, routen[schluessel])
        return httpx.Response(status, json=daten)

    return StudIPClient("nutzer", "test-passwort", BASIS, transport=httpx.MockTransport(behandeln))


def test_nutzer_und_basic_auth():
    gesehen = []
    c = client({"users/me": {"data": {"id": "u1", "attributes": {"formatted-name": "Alex Beispiel"}}}}, gesehen)
    person = c.nutzer()
    assert (person.id, person.name) == ("u1", "Alex Beispiel")
    assert gesehen[0].headers["Authorization"].startswith("Basic ")


def test_falsches_passwort():
    """US-01 AK2."""
    with pytest.raises(AnmeldungFehlgeschlagen):
        client({"users/me": (401, {"errors": []})}).nutzer()


def test_nicht_erreichbar():
    """US-01 AK3."""

    def kaputt(anfrage):
        raise httpx.ConnectError("keine Verbindung", request=anfrage)

    c = StudIPClient("n", "p", BASIS, transport=httpx.MockTransport(kaputt))
    with pytest.raises(StudIPNichtErreichbar):
        c.nutzer()


def test_paginierung_folgt_links_next():
    routen = {
        "users/u1/courses": {"data": [{"id": "k1", "attributes": {"title": "A"}, "relationships": {"folders": {}}}],
                             "links": {"next": f"{BASIS}users/u1/courses?page[offset]=30&page[limit]=30"}},
        "users/u1/courses?30": {"data": [{"id": "k2", "attributes": {"title": "B", "course-number": "4711"},
                                          "relationships": {"start-semester": {"data": {"id": "s1"}}}}], "links": {}},
    }
    kurse = client(routen).kurse("u1")
    assert [k.id for k in kurse] == ["k1", "k2"]
    assert kurse[0].dateibereich_aktiv and not kurse[1].dateibereich_aktiv  # US-04 AK3
    assert (kurse[1].nummer, kurse[1].start_semester_id, kurse[1].end_semester_id) == ("4711", "s1", None)


def test_paginierung_mit_pfad_ab_der_wurzel():
    """Stud.IP liefert links.next als „/jsonapi.php/v1/…“; der Pfad darf nicht doppelt an die Basis gehängt werden."""
    gesehen = []
    routen = {
        "semesters": {"data": [{"id": "s1", "attributes": {"title": "SoSe", "start": "2026-04-01T00:00:00+02:00", "end": "2026-09-30T23:59:59+02:00"}}],
                      "links": {"next": "/jsonapi.php/v1/semesters?page[offset]=30&page[limit]=30"}},
        "semesters?30": {"data": [{"id": "s2", "attributes": {"title": "WiSe", "start": "2026-10-01T00:00:00+02:00", "end": "2027-03-31T23:59:59+02:00",
                                                              "is-current": True}}], "links": {}},
    }
    semester = client(routen, gesehen).semester()
    assert [s.id for s in semester] == ["s1", "s2"]
    assert [a.url.path for a in gesehen] == ["/jsonapi.php/v1/semesters", "/jsonapi.php/v1/semesters"]


def test_ordner_und_dateien():
    routen = {
        "courses/k1/folders": {"data": [
            {"id": "root", "attributes": {"name": "Kurs", "folder-type": "RootFolder"}, "relationships": {}},
            {"id": "abg", "attributes": {"name": "Abgaben", "folder-type": "HomeworkFolder"},
             "relationships": {"parent": {"data": {"id": "root"}}, "file-refs": {"meta": {"count": 3}}}},
        ]},
        "folders/root/file-refs": {"data": [{"id": "r1", "attributes": {
            "name": "Blatt 5.pdf", "chdate": "2026-10-28T13:05:00+01:00", "filesize": 420000, "mime-type": "application/pdf",
            "is-downloadable": True}, "relationships": {"file": {"data": {"id": "f1"}}, "terms-of-use": {"data": {"id": "SELFMADE_NONPUB"}}}}]},
    }
    c = client(routen)
    ordner = c.ordner("k1")
    assert [(o.id, o.eltern_id, o.ist_abgabeordner, o.datei_anzahl) for o in ordner] == [("root", None, False, None), ("abg", "root", True, 3)]
    datei = c.dateien("root")[0]
    assert (datei.datei_id, datei.groesse, datei.nutzungsbedingung) == ("f1", 420000, "SELFMADE_NONPUB")
    assert datei.chdate == datetime(2026, 10, 28, 12, 5, tzinfo=timezone.utc)


def test_nachrichten_mit_absender_und_text():
    routen = {
        "users/u1/inbox": {
            "data": [
                {"id": "m1", "attributes": {"subject": "Hinweis", "message": "<p>Erste Zeile<br>zweite &amp; letzte</p>",
                                            "mkdate": "2026-10-28T10:00:00+00:00", "is-read": False},
                 "relationships": {"sender": {"data": {"type": "users", "id": "p1"}}}},
                {"id": "m0", "attributes": {"subject": "Alt", "message": "x", "mkdate": "2026-01-01T10:00:00+00:00", "is-read": True},
                 "relationships": {"sender": {"data": {"type": "users", "id": "p1"}}}},
            ],
            "included": [{"type": "users", "id": "p1", "attributes": {"formatted-name": "Prof. Dr. Jansen"}}],
        }
    }
    nachrichten = client(routen).nachrichten("u1", datetime(2026, 9, 1, tzinfo=timezone.utc))
    assert [n.id for n in nachrichten] == ["m1"]  # nur seit Semesterbeginn (US-16 AK1)
    assert nachrichten[0].absender_name == "Prof. Dr. Jansen"
    assert nachrichten[0].inhalt == "Erste Zeile\nzweite & letzte"
    assert not nachrichten[0].in_studip_gelesen


def test_ankuendigungen_abgeschaltet_ergibt_leere_liste():
    assert client({}).ankuendigungen("k1") == []


def test_lehrende_nur_dozent_und_tutor():
    routen = {"courses/k1/memberships": {"data": [
        {"id": "k1_p1", "attributes": {"permission": "dozent"}, "relationships": {"user": {"data": {"id": "p1"}}}},
        {"id": "k1_p2", "attributes": {"permission": "autor"}, "relationships": {"user": {"data": {"id": "p2"}}}},
        {"id": "k1_p3", "attributes": {"permission": "tutor"}},
    ]}}
    assert client(routen).lehrende("k1") == [("p1", "dozent"), ("p3", "tutor")]


def test_client_liest_nur():
    """Der Client sendet ausschließlich GET-Anfragen (06-mvp.md: Stud.IP wird nur gelesen)."""
    gesehen = []
    c = client({"users/me": {"data": {"id": "u1", "attributes": {}}}, "semesters": {"data": []}}, gesehen)
    c.nutzer()
    c.semester()
    c.ankuendigungen("k1")
    assert {a.method for a in gesehen} == {"GET"}


def test_html_zu_text_entfernt_skripte_und_bilder():
    text = html_zu_text('<script>alert(1)</script><p>Hallo <img src="http://x/y.png"><b>Welt</b></p><ul><li>A</li><li>B</li></ul>')
    assert text == "Hallo Welt\n\n• A\n• B"
