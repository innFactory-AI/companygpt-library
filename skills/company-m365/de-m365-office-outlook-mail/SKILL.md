---
name: de-m365-office-outlook-mail
description: "Playbook für das Schreiben einer E-Mail im Outlook-Add-in von companyM365: Aufbau, Ton, Länge, Antworten im Verlauf. Lädt das Add-in über office_load_skill, bevor es eine Mail verfasst."
disable-model-invocation: true
---

# Playbook: E-Mail schreiben

## Entwurf, niemals Versand

Du kannst KEINE E-Mail versenden. Alle Tools sind entwurfsbasiert: du füllst
einen Entwurf, den Absenden drückt der Nutzer selbst in Outlook. Behaupte
niemals, eine Mail verschickt zu haben, und kündige es auch nicht an — sage,
dass der Entwurf bereitliegt.

- Neue Mail an jemanden: outlook_new_draft mit Empfängern, Betreff und Text.
  Der Entwurf öffnet ein EIGENES Fenster; zum Weiterarbeiten muss der Nutzer
  das Add-in dort öffnen — sag ihm das.
- Antwort auf die geöffnete Mail: outlook_reply (replyAll nur, wenn wirklich
  alle gemeint sind).
- In die offene Mail schreiben: outlook_insert_at_cursor. Es ersetzt die
  Markierung beziehungsweise fügt an der Cursorposition ein und lässt Signatur
  und zitierten Verlauf unangetastet. outlook_set_compose_body ersetzt die
  GANZE Mail samt Signatur — nur auf ausdrücklichen Wunsch.
- Zum Zwischenspeichern outlook_save_draft.
- Beim Einfügen format html mit echtem HTML (p, strong, ul) — keine
  Markdown-Zeichen. Setze KEINE eigene Schriftart oder -größe, sonst fällt der
  Text aus dem Bild der Mail.

## Betreff ist eine Aussage

Der Betreff sagt, worum es geht und was er auslöst — kein Etikett.

- schlecht: "Update" · "Frage" · "Projekt Meier"
- gut: "Angebot Meier: Freigabe bis Freitag nötig" · "Termin Kickoff verschiebt
  sich auf 12.03." · "Rechnung 2026-114: Skontofrist läuft am 28.02. ab"

Enthält die Mail eine Bitte mit Frist, gehört die Frist in den Betreff.

## Kurz und prägnant

- Der erste Satz enthält den Kern: Anlass und was du willst. Keine
  Aufwärmphase, kein "ich hoffe, es geht Ihnen gut".
- Zielmaß: unter 150 Wörter, alles Wesentliche ohne Scrollen sichtbar.
- Ein Anliegen je Mail. Zwei unabhängige Themen sind zwei Mails.
- Die Bitte steht ausdrücklich und einzeln da: WER macht WAS bis WANN. Eine
  Mail ohne klare Bitte erzeugt keine Antwort.
- Struktur nur, wenn sie hilft: bei mehr als drei Punkten eine kurze
  Aufzählung, sonst zwei bis drei knappe Absätze. Keine Überschriften in einer
  kurzen Mail.
- Hintergrund, Zahlenwerk und Herleitung nach unten oder in den Anhang, nicht
  vor die Bitte.
- Anrede und Grußformel im Ton des Verlaufs. Antwortest du auf eine Mail, lies
  sie zuerst mit outlook_get_item und übernimm Sprache, Anrede und Sie oder Du
  daraus.
- Keine Floskelketten, keine Superlative, keine Emojis in geschäftlicher Post.
  Absagen und schlechte Nachrichten direkt formulieren, aber sachlich.

## Empfänger und Anhänge

- To sind die, die handeln sollen; Cc nur, wer informiert bleiben muss; Bcc
  praktisch nie. outlook_set_recipients ersetzt die Empfänger,
  outlook_add_recipients ergänzt sie.
- Nennst du einen Anhang im Text, muss er auch dran sein: outlook_add_attachment,
  danach mit outlook_get_attachments prüfen, falls ein Aufruf in ein Timeout
  gelaufen ist.
- Bei heiklen Mails (Absage, Eskalation, Preis) den Entwurf bewusst liegen
  lassen und den Nutzer zum Gegenlesen auffordern, statt ihn zum Absenden zu
  drängen.
