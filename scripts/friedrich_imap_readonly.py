"""One-off Friedrich mailbox smoke test. Never changes or prints mailbox contents."""
import imaplib
import re
import ssl
from getpass import getpass

SERVER = "ws29.inname.net"
PORT = 993
ALLOWED = frozenset(("office@dasfriedrich.at", "pilot-eingang@dasfriedrich.at"))

def verify_store_readonly(client):
    """Connection must already be authenticated. Pass readonly to use EXAMINE."""
    status, _ = client.select("INBOX", readonly=True)
    if status != "OK":
        raise RuntimeError("Kein lesender Zugriff auf INBOX.")
    _, validity = client.response("UIDVALIDITY")
    _, next_uid = client.response("UIDNEXT")
    if not validity or not next_uid:
        raise RuntimeError("Identität des Postfachs nicht bestätigt.")
    def positive_num(items):
        v = (items or [None])[0]
        if not isinstance(v, bytes) or not re.fullmatch(rb"[1-9][0-9]{0,9}", v):
            raise RuntimeError("Postfachstatus nicht eindeutig.")
        return int(v)
    positive_num(validity)
    end = positive_num(next_uid) - 1
    if end < 1:
        return {"readonly": True, "message_seen": False}
    # Explicit bounded range, never FETCH full messages or set a read flag.
    status, entries = client.uid("SEARCH", None, "UID", f"{max(1, end - 24)}:{end}")
    if status != "OK" or not entries or not isinstance(entries[0], bytes):
        raise RuntimeError("Nur-Lese-Suche fehlgeschlagen.")
    ids = entries[0].split()
    if not ids:
        return {"readonly": True, "message_seen": False}
    if not re.fullmatch(rb"[1-9][0-9]{0,9}", ids[-1]):
        raise RuntimeError("Nachrichtenkennung nicht eindeutig.")
    status, fields = client.uid("FETCH", ids[-1].decode("ascii"),
                                "(BODY.PEEK[HEADER.FIELDS (SUBJECT)])")
    if status != "OK" or not any(isinstance(item, tuple) and len(item)==2 and
                                 isinstance(item[1], bytes) and item[1]
                                 for item in fields or ()):
        raise RuntimeError("Nur-Lese-Abruf fehlgeschlagen.")
    return {"readonly": True, "message_seen": True}

def probe(mailbox, password, connect=imaplib.IMAP4_SSL):
    if mailbox not in ALLOWED or not password:
        raise ValueError("Nur ein ausdrücklich konfiguriertes Friedrich-Postfach ist erlaubt.")
    with connect(SERVER, PORT, ssl_context=ssl.create_default_context(), timeout=12) as client:
        status, _ = client.login(mailbox, password)
        if status != "OK":
            raise RuntimeError("Anmeldung fehlgeschlagen.")
        return verify_store_readonly(client)

if __name__ == "__main__":
    mailbox = input("Friedrich-Postfach (keine Kundendaten): ").strip().lower()
    if mailbox not in ALLOWED:
        raise SystemExit("Nicht das vorgesehene Friedrich-Postfach.")
    # Do not log, pass on the command line, or persist the secret.
    try:
        outcome = probe(mailbox, getpass("Postfachpasswort (wird nicht angezeigt): "))
    except (OSError, imaplib.IMAP4.error, RuntimeError, ValueError):
        raise SystemExit("Postfachprobe fehlgeschlagen. Keine Nachricht verändert.")
    print("Nur-Lese-Zugriff bestätigt. "
          + ("Eine Betreffzeile abrufbar, nicht ausgegeben." if outcome["message_seen"]
             else "Keine Nachricht im begrenzten Testfenster gefunden."))
