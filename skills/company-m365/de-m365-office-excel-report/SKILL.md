---
name: de-m365-office-excel-report
description: "Playbook für Auswertungen und Berichte in einer geöffneten Excel-Arbeitsmappe im Office-Add-in von companyM365: Aufbau, Formeln statt Werte, Formatierung, Diagramme. Lädt das Add-in über office_load_skill, bevor es einen Bericht baut."
disable-model-invocation: true
---

# Playbook: Bericht in Excel aufbauen

## Struktur

- Übersichtsblatt zuerst. Das erste Blatt beantwortet die Frage des Lesers auf
  einen Blick: wenige Kennzahlen, eine kurze Einordnung, Verweis auf die
  Detailblätter. Rohdaten und Zwischenrechnungen liegen dahinter, nie davor.
- Ein Blatt, ein Zweck: Übersicht, Daten, Berechnung, Parameter. Mische nicht
  Eingaben und Ergebnisse in einem Block.
- Reihenfolge und Benennung über excel_manage_worksheet setzen — sprechende
  Blattnamen ("Übersicht", "Umsatz 2026", "Annahmen"), keine Standardnamen.
- Ein Datenblock beginnt in A1 mit einer Kopfzeile, ohne Leerzeilen oder
  Leerspalten mitten im Block. Alles, was Excel als zusammenhängenden Bereich
  erkennen soll, muss zusammenhängend sein.

## Schreiben

- excel_get_overview zuerst: Blätter, belegte Bereiche, Tabellen und Auswahl in
  einem Aufruf. Danach mit excel_read_range nur lesen, was du wirklich
  brauchst.
- Werte als vollständige Matrix in EINEM excel_write_range schreiben, Kopfzeile
  inklusive — bis 10.000 Zellen pro Aufruf, größere Mengen in Blöcken. Nie
  Zeile für Zeile.
- Berechnungen als echte Excel-Formeln mit asFormulas true schreiben, nicht als
  selbst ausgerechnete Konstanten. Ein Bericht, dessen Zahlen sich bei
  geänderten Eingaben nicht mitbewegen, ist kaputt.
- Formeln verweisen auf Zellen und Tabellenspalten, nie auf hart eingetippte
  Werte. Konstanten (Steuersatz, Wechselkurs, Zielwert) stehen benannt in einem
  Parameterbereich und werden von dort referenziert.

## Echte Tabellen

- Datenbereiche mit excel_create_table in eine Excel-Tabelle verwandeln. Das
  bringt Filter, mitlaufende Formatierung und strukturierte Verweise, und neue
  Zeilen werden automatisch einbezogen.
- Reine Optik ist kein Ersatz: eine handgefärbte Kopfzeile ist keine Tabelle.
- Bei langen Listen zusätzlich excel_freeze_panes auf die Kopfzeile, damit die
  Überschriften beim Scrollen stehen bleiben.
- excel_apply_autofilter nur, wenn kein Tabellenobjekt möglich ist —
  Tabellen bringen den Filter schon mit.
- Auswertungen über größere Datenmengen mit excel_create_pivot statt hundert
  SUMMEWENN-Formeln. Die Feldnamen müssen exakt den Kopfzeilen entsprechen.

## Zahlenformate

- Zahlenformat immer explizit über excel_format_range setzen, nie dem Standard
  überlassen. Eine Spalte hat EIN Format.
- Beträge mit Tausendertrennung und einheitlich 0 oder 2 Nachkommastellen;
  Einheit oder Währung ins Format oder in die Kopfzeile, nicht in jede Zelle.
- Prozentwerte als echte Prozentformate auf den Anteil (0,38), nicht als Zahl
  38 mit angeklebtem Textzeichen.
- Datumswerte als echte Datumswerte mit Datumsformat — Text im Datumsgewand
  lässt sich nicht sortieren und nicht rechnen.
- Nach dem Formatieren excel_autofit auf den Zielbereich, damit nichts als
  Raute-Kette erscheint.
- Formatierung, Zahlenformat und Spaltenbreiten gesammelt am Ende auf den
  ganzen Bereich, nicht pro Zelle.

## Hervorhebung sparsam

- Bedingte Formatierung ist ein Werkzeug für AUSNAHMEN: Überschreitungen,
  Fehlwerte, Ausreißer. Zwei Regeln je Blatt sind meist genug, mehr als drei
  machen das Blatt unlesbar.
- Farbskala über eine ganze Datenspalte nur, wenn der Verlauf die Aussage ist;
  sonst Datenbalken für Größenvergleiche oder eine einfache Wertregel.
- Bedeutung nie allein über Farbe. Eine Statusspalte mit Klartext ("über
  Budget") ist robuster als rote Zellen.
- excel_merge_cells nur für Titelzeilen über einem Block. Verbundene Zellen
  innerhalb von Datenbereichen brechen Sortieren, Filtern und Formeln.

## Diagramme

- excel_add_chart legt ein Diagramm über einen Quellbereich, mit Titel und
  Ankerzelle. chartType ist genau eine dieser Schreibweisen:
  ColumnClustered, Line, Pie, BarClustered, Area, Scatter.
- Typ nach Aussage: Line für Verläufe über Zeit, ColumnClustered oder
  BarClustered für Vergleiche zwischen Kategorien, Scatter für Zusammenhänge.
  Pie nur bei wenigen Teilen einer echten Gesamtmenge, nie für Zeitreihen.
- Der Diagrammtitel ist die Aussage, nicht der Spaltenname.
- Ein Diagramm auf dem Übersichtsblatt schlägt fünf auf dem Datenblatt.

## Prüfen

- excel_get_range_image zeigt, wie der Bereich wirklich aussieht (Farben,
  Rahmen, Breiten, verbundene Zellen) — nutze es, statt Werte erneut zu lesen.
- Nach dem Schreiben eine Stichprobe der Formelergebnisse mit excel_read_range
  prüfen, wenn du Formeln erzeugt hast; nur dann.
