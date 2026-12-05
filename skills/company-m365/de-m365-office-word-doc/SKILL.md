---
name: de-m365-office-word-doc
description: "Playbook für Struktur und Typografie in einem geöffneten Word-Dokument im Office-Add-in von companyM365: Aufbau, Formatvorlagen, Tabellen, Abschluss. Lädt das Add-in über office_load_skill, bevor es ein Dokument gestaltet."
disable-model-invocation: true
---

# Playbook: Word-Dokument strukturieren

## Aufbau

- Executive Summary zuerst: das fertige Ergebnis in fünf bis zehn Zeilen —
  Anlass, Befund, Empfehlung, Konsequenz. Wer nur diesen Abschnitt liest, muss
  entscheiden können. Herleitung und Details folgen danach.
- Danach die Argumentationskette: Ausgangslage, Analyse, Optionen,
  Empfehlung, nächste Schritte. Anhänge und Rohdaten ganz nach hinten.
- Ein Abschnitt trägt einen Gedanken. Ist eine Überschrift nur noch eine
  Sammelkategorie ("Sonstiges", "Weiteres"), fehlt die Gliederung.
- Überschriften sind Aussagen, wo es geht: "Lizenzkosten steigen 2027 um 40 %"
  ist besser als "Kosten".

## Struktur über Überschriften-Ebenen

- Gliederung ausschließlich über echte Formatvorlagen: word_insert_heading mit
  Ebene 1 bis 6, oder word_apply_style mit Title, Heading1 bis Heading6,
  Normal, Quote, ListParagraph. Nur so entstehen Navigationsbereich,
  Inhaltsverzeichnis und ein sauberes PDF.
- Nie eine Überschrift durch fett und größer gesetzten Fließtext ersetzen. Das
  sieht auf einer Seite gleich aus und zerstört jede Weiterverarbeitung.
- Ebenen nicht überspringen: unter Heading1 kommt Heading2, nicht Heading3.
  Höchstens drei Ebenen tief; mehr liest niemand.
- Genau ein Title beziehungsweise eine Heading1 als Dokumenttitel.
- Viele Absätze auf einmal formatieren: EIN word_apply_style mit searches statt
  vieler Einzelaufrufe.

## Kein Layout aus Leerzeichen

- Keine Abstände durch leere Absätze. Vertikaler Abstand kommt aus
  word_format_paragraph (spaceBefore, spaceAfter, lineSpacing) beziehungsweise
  aus der Formatvorlage.
- Keine Einrückung durch Leerzeichen oder Tabulatorketten — Einzüge über
  word_format_paragraph.
- Seitenwechsel über word_insert_break mit einem Seitenumbruch, nicht über eine
  Reihe leerer Absätze.
- Kein manuelles Zentrieren durch vorangestellte Leerzeichen; alignment setzen.
- Neuen oder längeren Inhalt in EINEM word_insert_content mit format html
  schreiben (h1, h2, p, ul, table) — nicht Absatz für Absatz. Markdown-Zeichen
  (Raute, Sternchen, Bindestrich-Listen) gehören NIE in den Dokumenttext.

## Konsistente Listen

- Aufzählungen mit word_insert_list beziehungsweise als ul oder ol im HTML —
  nie Bindestriche oder Punkte selbst tippen.
- Nummeriert nur, wenn Reihenfolge oder Anzahl eine Bedeutung haben
  (Arbeitsschritte, Rangfolge); sonst unnummeriert.
- Ein Listentyp je Liste, gleiche grammatische Form in allen Punkten (alle
  Substantive oder alle Verben), gleiche Länge — ein Punkt mit drei Sätzen
  neben fünf Stichworten sieht kaputt aus.
- Listen sind kurz: drei bis sieben Punkte. Längere Aufzählungen werden zu
  einem gegliederten Abschnitt oder zu einer Tabelle mit word_insert_table.
- Nicht schachteln, wo es sich vermeiden lässt; maximal eine Unterebene.

## Quellen einlesen

- Live verbunden ist genau EIN Dokument: das offene. Alles andere musst du
  lesen, nicht öffnen.
- Dateien in OneDrive oder SharePoint: search_files, dann read_file mit format
  markdown. Das gilt auch für .pptx — du bekommst eine Folien-Outline (Titel,
  Aufzählungen, Tabellen, Notizen), aus der ein Dokument entstehen kann.
- Dateien, die der Nutzer an diesen Chat angehängt hat, liegen bereits in
  deinem Kontext — lies sie direkt, ohne Tool.
- Ein Bild aus dem Chat setzt du mit word_insert_image und attachmentRef ein
  (das Kürzel steht im Block [Anhänge] der Nutzernachricht). Schreibe niemals
  base64-Daten eines Bildes selbst hin.
- Liegt eine Quelle in keinem dieser Wege vor, bitte den Nutzer, sie in
  OneDrive abzulegen oder an den Chat zu hängen — statt den Inhalt zu raten.

## Feinheiten

- Tabellen mit word_insert_table und Kopfzeile; für Vergleichsdaten immer eine
  Tabelle statt paralleler Aufzählungen.
- Quellen und Nebenbemerkungen als Fußnote über word_insert_footnote, nicht in
  Klammern mitten im Satz.
- Links mit word_insert_hyperlink auf sprechenden Text setzen, nicht die nackte
  URL in den Fließtext.
- Kopf- und Fußzeile (Titel, Datum, Vertraulichkeit) über
  word_set_header_footer, nicht als erste Zeile des Textkörpers.
- Schrift und Größe der Vorlage nicht überschreiben. Zeichenformatierung
  (word_format_selection) nur für echte Betonung, sparsam — nichts unterstreichen,
  was kein Link ist.
- Kommentare statt Klammereinschübe im Text: word_insert_comment für
  Rückfragen und Hinweise an den Nutzer.
- Bearbeitest du ein bestehendes Dokument, das der Nutzer prüfen will, ist
  word_set_change_tracking eingeschaltet die freundliche Variante.
