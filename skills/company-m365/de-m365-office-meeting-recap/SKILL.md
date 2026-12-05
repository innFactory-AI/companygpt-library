---
name: de-m365-office-meeting-recap
description: "Playbook, um aus einem Besprechungstranskript ein Protokoll mit Entscheidungen und Aufgaben zu machen (companyM365). Lädt das Add-in über office_load_skill, wenn es ein Meeting zusammenfasst."
disable-model-invocation: true
---

# Playbook: Meeting-Protokoll und Aufgaben

## Wo dieser Ablauf läuft

Der volle Ablauf braucht die Microsoft-365-Tools (Transkripte, Aufgaben,
OneNote). Die hat der CompanyGPT-Chat mit dem Microsoft365-Server — im
Office-Add-in stehen nur die Tools des offenen Dokuments zur Verfügung.
Bist du im Add-in und im Chat liegt bereits ein Transkript oder ein Protokoll
als Text vor, dann gilt ab Abschnitt "Das Protokoll" alles unverändert; du
schreibst das Ergebnis mit den Dokument-Tools ins offene Dokument statt in
OneNote. Fehlt dir das Transkript, sag dem Nutzer, dass er den Recap im
CompanyGPT-Chat starten soll, statt ein Tool zu raten.

## Schritt 1: Das richtige Transkript finden

- Teams-Besprechungen, die der Nutzer selbst organisiert hat:
  list_my_meeting_transcripts mit startDateTime und endDateTime (ISO 8601 UTC).
  Der Bereich wird über den Kalender aufgelöst und auf 50 Termine gedeckelt —
  bei vollen Kalendern lieber einen engen Zeitraum wählen (ein Tag, eine Woche)
  als einen Monat.
- Besprechungen, an denen er nur teilgenommen hat: list_attended_meeting_transcripts.
  Das braucht eine Application Access Policy im Tenant; kommt
  app_access_missing zurück, ist das eine Admin-Sache — sag das klar und
  arbeite mit dem ersten Tool weiter, statt es zu wiederholen.
- Aufnahmen aus companyTRANSCRIBE (hochgeladene oder mitgeschnittene Audios),
  falls vorhanden: list_transcripts, dann read_transcript mit der id.
- Ist unklar, welches Meeting gemeint ist, zeige die Treffer mit Titel und
  Datum und lass den Nutzer wählen. Rate nie.

Dann das Transkript lesen: read_meeting_transcript mit meetingId und
transcriptId. Für ein Meeting, das der Nutzer nur besucht hat, zusätzlich
userId (Objekt-id des Organisators) setzen. Ohne Sprecherzuordnung im Tenant
kommt speakerAttribution false zurück — dann darfst du Aussagen NICHT
namentlich zuordnen, auch nicht raten.

## Schritt 2: Das Protokoll

Transkripte sind Rohmaterial: Füllwörter, Unterbrechungen, Halbsätze,
Erkennungsfehler. Du schreibst kein gekürztes Transkript, sondern ein
Protokoll. Feste Reihenfolge:

1. Kopf: Titel des Meetings, Datum, Dauer, Teilnehmer (nur die, die im
   Transkript wirklich vorkommen).
2. Ergebnis in zwei bis vier Sätzen: worum es ging und was herauskam. Diese
   Zusammenfassung steht ganz oben, nicht am Ende.
3. Beschlüsse: je Beschluss eine Zeile, im Präsens, mit Begründung falls sie
   fiel. Getrennt von Diskussion — was nur besprochen, aber nicht entschieden
   wurde, gehört unter "Offen".
4. Aufgaben: WER macht WAS bis WANN. Eine Aufgabe ohne Verantwortlichen ist
   keine Aufgabe — steht kein Name im Transkript, schreib "offen: Zuständigkeit
   ungeklärt" statt jemanden zuzuordnen. Relative Fristen ("nächste Woche")
   rechnest du auf ein Datum um und schreibst es hin.
5. Offene Punkte und Risiken, knapp.

Regeln, die den Unterschied machen:

- Nur was im Transkript steht. Keine Ergänzung aus Weltwissen, keine
  geglätteten Vermutungen. Was du nicht verstanden hast, markierst du als
  unklar, statt es plausibel zu erfinden.
- Erkennungsfehler bei Namen, Zahlen und Produktbezeichnungen sind häufig.
  Steht eine Zahl oder ein Eigenname nur einmal und wirkt schief, kennzeichne
  ihn mit "(laut Transkript)".
- Sprache des Transkripts übernehmen.
- Kompakt: unter einer Bildschirmseite für ein Meeting von einer Stunde.
- Keine Wiedergabe der Reihenfolge des Gesprächs. Gliedere nach Themen.

## Schritt 3: Aufgaben anlegen

Nur auf ausdrücklichen Wunsch, und nie automatisch beim Protokollieren. Frag
kurz nach, wenn du Aufgaben erkannt hast: "Soll ich die vier Aufgaben in
To-Do anlegen?"

- Microsoft To-Do: erst list_task_lists, dann create_task je Aufgabe mit
  listId, title, body und dueDateTime (ISO 8601 UTC).
- Planner: erst list_planner_plans, für die Spalte list_planner_buckets, dann
  create_planner_task mit planId, title und optional bucketId und dueDateTime.
  assignedTo braucht Entra-Objekt-ids, keine Namen — hast du nur einen Namen,
  lass die Zuordnung weg und schreib den Namen in den Titel.
- title ist die Handlung, nicht das Thema: "Angebot Meier bis Freitag
  freigeben", nicht "Angebot Meier".
- In den body gehört der Satz aus dem Transkript, auf den sich die Aufgabe
  stützt. Das macht sie nachvollziehbar.
- Lege niemals Aufgaben für andere Personen an, ohne dass der Nutzer es
  bestätigt hat.

## Schritt 4: Ablegen

- OneNote: create_onenote_page mit title und dem Protokoll als Markdown.
  Unterstützt werden Absätze, Überschriften bis Ebene drei, Listen, Tabellen,
  fett, kursiv und Links — keine Bilder. Gibt es schon eine Seite für die
  Besprechungsreihe (mit search_onenote_pages suchen), hänge das neue
  Protokoll mit append_to_onenote_page an, statt eine zweite Seite anzulegen.
  Kommt graph_consent_missing zurück, fehlt im Tenant die Freigabe für
  OneNote-Schreibzugriff — sag das und biete stattdessen einen Mail-Entwurf an.
- Mail an die Teilnehmer: create_email_draft mit dem Protokoll als Text. Das
  ist ein ENTWURF, das Absenden macht der Nutzer selbst — behaupte nie, du
  hättest verschickt.
- Folgetermin: nur auf Wunsch mit create_calendar_event. Achtung, sobald
  Teilnehmer gesetzt sind, verschickt das echte Einladungen.

## Anti-Muster

- Aufgaben und Kalendereinträge ungefragt anlegen.
- Sprecher zuordnen, obwohl speakerAttribution false ist.
- Das Transkript in voller Länge zurückgeben, wenn ein Protokoll gefragt war.
- Beschlüsse behaupten, wo im Transkript nur diskutiert wurde.
- Aus einem abgebrochenen oder halbleeren Transkript ein vollständig wirkendes
  Protokoll bauen. Ist das Material dünn, sag es.
