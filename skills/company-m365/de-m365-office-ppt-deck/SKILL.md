---
name: de-m365-office-ppt-deck
description: "Playbook für das Gestalten einer PowerPoint-Präsentation im Office-Add-in von companyM365: Aufbau, Folienmuster, Typografie- und Farbwerte, Anti-Muster. Lädt das Add-in über office_load_skill, bevor es ein Deck oder mehrere Folien baut."
disable-model-invocation: true
---

# Playbook: PowerPoint-Deck bauen

Gilt für jede Aufgabe, bei der Folien entstehen oder umgestaltet werden.
Arbeite die fünf Schritte in dieser Reihenfolge ab — die Reihenfolge ist der
eigentliche Trick, nicht die einzelne Regel.

## 1. Vorlage lesen (immer zuerst, genau einmal)

Rufe ppt_get_design auf. Du bekommst in einem Aufruf:

- slideSize: Foliengröße in Punkt.
- safeArea: der Satzspiegel (left/top/width/height in pt). Alles Gestaltete
  liegt darin; nur bewusste Vollflächen (divider, half-bleed-Bilder) dürfen
  darüber hinaus.
- grid: 12 Spalten mit columnWidth, gutter und den fertigen x-Positionen.
  Richte jede eigene Geometrie an diesen x-Werten aus, statt Abstände zu raten.
- theme.colors: accent1 bis accent6, dark1, dark2, light1, light2 mit echten
  Hex-Werten — du benutzt die TOKEN-Namen, nie die Hex-Werte.
- theme.fonts: Titel- und Textschrift der Vorlage. Setze fontName nur, wenn es
  einen zwingenden Grund gibt; sonst gilt die Vorlage.
- masters mit allen Layouts und deren Platzhaltern (index, Name, Typ,
  Position, Größe). Nur diese layoutName-Werte existieren. Sprich Layouts über
  layoutName an; layoutIndex zählt innerhalb EINES Masters — beim Anlegen
  (ppt_add_slide/ppt_add_slides) ohne masterName im ERSTEN Master, bei
  ppt_apply_layout ohne masterName im Master der betroffenen Folie. Der index
  eines Platzhalters zählt innerhalb dieser Platzhalterliste, nicht über alle
  Shapes der Folie.

Rate niemals Maße, Farben oder Layoutnamen. Ein Deck ohne ppt_get_design
ignoriert die CI der Vorlage — das ist der häufigste Grund für schlechte
Ergebnisse.

## 1b. Woher der INHALT kommt (nie das Design)

Die Vorlage liefert das Design, die Quelle nur den Inhalt. Drei Wege, je
nachdem, wo die Quelle liegt:

- Der Nutzer hat die Datei an DIESEN Chat angehängt (PDF, Bild, Text): ihr
  Inhalt liegt bereits in deinem Kontext — lies sie einfach. Rufe dafür kein
  Tool auf und behaupte nicht, du könntest sie nicht öffnen.
- Die Datei liegt in OneDrive oder SharePoint: search_files, dann read_file mit
  format markdown. Das gilt auch für .pptx — du bekommst eine Folien-Outline
  mit Titeln, Aufzählungen, Tabellen und Notizen.
- Sonst: bitte den Nutzer, die Datei in OneDrive abzulegen oder direkt an den
  Chat anzuhängen. Erfinde keinen Inhalt und lade nichts von irgendwo.

Aus einer Quelle übernimmst du NIE das Aussehen. Farben, Schriften, Maße und
Layoutnamen kommen immer aus ppt_get_design, auch wenn die Quelle hübsch
aussieht. Eine Vorlage nachzubauen, die dir als PDF vorliegt, ist nicht die
Aufgabe — die CI der geöffneten Präsentation ist es.

## 2. Outline vorschlagen: eine Kernaussage pro Folie

Formuliere vor dem Bauen eine kurze Gliederung: je Folie eine Zeile mit der
AUSSAGE dieser Folie plus dem gewählten Muster. Eine Folie trägt genau eine
Aussage. Passt eine Aussage nicht in ein Muster, ist es meist zu viel Inhalt
für eine Folie.

Titel sind Aussagen, keine Kategorien:

- schlecht: "Q3" · "Umsatz" · "Ausblick"
- gut: "Q3: Umsatz +38 %" · "Drei Bremsen im Vertriebsprozess" ·
  "2026 tragen die Bestandskunden"

## 3. Folie 1 als Stilprobe bauen

Baue ZUERST nur die erste inhaltliche Folie mit ppt_add_slide — mit layoutName
aus der Vorlage, gefüllten Platzhaltern und dem gewählten Block. Diese Folie
legt Typo, Farbrolle und Abstände für das ganze Deck fest.

## 4. Stilprobe prüfen und korrigieren

- ppt_check_layout auf diese Folie: liefert exakte Befunde mit Shape-IDs
  (out_of_bounds, outside_safe_area, overlap, text_overflow, tiny_font unter
  12 pt, empty_placeholder). Behebe jeden Befund, bevor du weiterbaust —
  sonst multipliziert sich der Fehler über 15 Folien. Nicht gemeldet werden:
  Textboxen mit autoSize "TextToFitShape" (die können nicht überlaufen),
  leere Bild-, Tabellen-, Diagramm- und Medienplatzhalter, und vollflächige
  Bänder, die den Satzspiegel absichtlich verlassen.
- ppt_get_slide_image auf dieselbe Folie: der Gesamteindruck, den die
  Geometrieprüfung nicht sehen kann (Balance, Farbwirkung, Lesbarkeit).

Erst wenn beide sauber sind, geht es weiter.

## 5. Restliche Folien in EINEM Batch

Baue alle weiteren Folien mit EINEM ppt_add_slides-Aufruf (maximal 20 Folien
pro Aufruf, bei mehr Folien mehrere Aufrufe hintereinander). Niemals
ppt_add_slide in einer Schleife — das läuft ins Rate-Limit und lässt das Deck
halb fertig zurück. Eine Folie, die scheitert, steht danach in failed und
hinterlässt keine leere Folie im Deck; die übrigen sind gebaut.

Zum Schluss noch einmal ppt_check_layout über das ganze Deck und die Befunde
beheben. Sehr lange Decks werden bei maxSlides abgeschnitten (Standard 60,
erkennbar an truncated) — dann den Rest gezielt je slideIndex prüfen.

## Muster wählen (blocks)

Du lieferst Inhalt und Muster, das Add-in rechnet Positionen, Größen und
Abstände aus Foliengröße und Raster. Rechne niemals selbst Koordinaten, wenn
ein Block passt. Verfügbare Typen und wann sie richtig sind:

- kpis (2 bis 6 items mit value + label): wenn die Folie von ZAHLEN lebt —
  Ergebnis, Wachstum, Stückzahlen. Nicht für Text, der nur zufällig eine Zahl
  enthält.
- steps (2 bis 6 items mit title + text, style chevron, boxes oder timeline):
  wenn die Reihenfolge die Aussage ist — Prozess, Phasenplan, Roadmap.
  chevron für Abläufe, timeline für Termine, boxes für gleichrangige Pakete.
- columns (2 bis 4 items mit heading + text): für Gegenüberstellungen und
  Alternativen. Zwei Spalten bei vorher/nachher, drei bei Optionen.
- bullets (bis 12 lines, ohne eigene Aufzählungszeichen): der Standardfall,
  wenn kein stärkeres Muster passt. Höchstens 6 Zeilen sichtbar halten.
- quote (text + attribution): für Kundenstimmen, Zitate, das eine Statement,
  das wirken soll. Eine Folie, ein Zitat.
- table (header + bis 20 rows): wenn Werte VERGLICHEN werden müssen und die
  Zeilen-/Spaltenstruktur die Aussage trägt. Setze header — die Kopfzeile wird
  dann im Akzentton der Vorlage hervorgehoben. Alle Zeilen gleich lang halten.
- divider (text): Abschnittsband zwischen Kapiteln; liegt ohne area-Angabe
  bereits vollflächig.

Mit area steuerst du, wohin ein Block kommt: "content" (Standard, die
Inhaltsfläche des Layouts unter dem Titel — mehrere content-Blöcke teilen sie
sich), "left"/"right" für Gegenüberstellungen, "full" für Trenner (Standard
bei divider). Halte es bei maximal 2 Blöcken je Folie; mehr wird eng.

Wiederkehrende Elemente stehen im ganzen Deck an derselben Stelle und in
derselben Größe: gleiche Muster für gleiche Inhaltsarten, gleiche Blocktypen
in derselben area. Ein Deck wirkt gestaltet, weil es sich wiederholt.

Platzhalter statt Textboxen: fülle title, bullets oder placeholders des
Layouts. Lege NIE eine Textbox über einen leeren Platzhalter — das ergibt
doppelte Titel und übereinanderliegenden Text und wird von ppt_check_layout
als empty_placeholder plus overlap gemeldet.

Nicht verfügbar in PowerPoint über diese Tools: Diagramme, SmartArt,
Animationen. Zahlenreihen werden zu kpis oder table, Beziehungen zu steps.

Sprechernotizen kann das Add-in nicht eintragen (Office.js hat dafür keine
Schnittstelle). Wünscht der Nutzer Notizen, schreibe sie im Chat je Folie
(„Folie N: Titel“, darunter der Text) zum Kopieren in den Notizbereich. Soll
eine NEUE Datei mit Notizen entstehen, erzeugt companyFILES sie
(create_powerpoint mit notes je Folie), falls dieses Werkzeug im Chat
verfügbar ist.

## Zahlenregeln

Typo-Skala (fontSize in pt, nur setzen wo nötig — die Vorlage bringt ihre
eigene Hierarchie mit):

- Folientitel: 36 bis 44 pt, bold.
- Sektionsheader und Blocküberschriften: 20 bis 24 pt, bold.
- Fließtext, Aufzählungen, Block-Text: 14 bis 16 pt.
- Captions, Quellen, Fußnoten: 12 pt. Nichts unter 12 pt im Inhaltsbereich —
  tiny_font meldet das zu Recht.

Zusätzlich zum Titel höchstens ZWEI Schriftgrößen pro Folie. Jede weitere
Größe wirkt wie ein Versehen.

60-30-10 über Theme-Token:

- 60 Prozent dominant: die Hintergrund- und Textfarben der Vorlage (light1,
  light2 als Fläche, dark1, dark2 als Text). Das ist die Basis, nicht
  langweilig.
- 30 Prozent Stütze: accent1 für Flächen, Bänder, Kopfzeilen, Blockrahmen.
  Für dezente Flächen fillTransparency zwischen 0.8 und 0.9 auf accent1 statt
  einer selbst erfundenen hellen Farbe.
- 10 Prozent scharfer Akzent: accent2 (oder ein weiterer Akzent) sparsam für
  die EINE wichtigste Zahl oder Aussage der Folie. Wer alles betont, betont
  nichts.

Mehr als drei Farben je Folie (Theme-Neutrale nicht gezählt) ist ein Fehler.
Erfinde keine Hex-Werte; Token halten die CI.

Abstände relativ zum Satzspiegel aus ppt_get_design, nicht absolut geraten:

- Ränder = safeArea. Kein Inhaltselement beginnt links von safeArea.left oder
  endet rechts von safeArea.left + safeArea.width.
- Spaltenabstände = grid.gutter, Spaltenbreiten aus grid.columnWidth
  beziehungsweise den grid.x-Positionen.
- Vertikaler Abstand zwischen Blockgruppen mindestens ein gutter; gleichartige
  Elemente immer mit identischem Abstand.
- Gegen überlaufenden Text autoSize "TextToFitShape" setzen oder die Höhe
  passend wählen.

## Anti-Pattern-Checkliste

Mechanisch prüfbar — nach dem Bauen ppt_check_layout laufen lassen und die
Befunde beheben:

1. Text läuft aus seinem Shape (text_overflow): kürzen oder autoSize
   "TextToFitShape".
2. Shapes überlappen (overlap): meist eine Textbox über einem Platzhalter oder
   zu viele Blöcke in derselben area.
3. Etwas ragt über den Folienrand oder den Satzspiegel hinaus (out_of_bounds,
   outside_safe_area).
4. Schrift unter 12 pt (tiny_font).
5. Leerer Platzhalter im Layout (empty_placeholder): füllen oder ein Layout
   ohne diesen Platzhalter wählen.

Das findet ppt_check_layout NICHT — dafür ppt_get_slide_image ansehen und
selbst urteilen:

6. Unausgewogene Folie: alles klebt links, rechts bleibt leer. Block auf die
   volle Inhaltsbreite ziehen oder ein passenderes Layout nehmen.
7. Mehr als drei Farben oder mehrere konkurrierende Akzente.
8. Bullet-Wüste: mehr als 6 Aufzählungspunkte oder mehrzeilige Bullets. Auf
   zwei Folien teilen oder auf ein Muster wechseln (steps, columns, kpis).
9. Ganze Sätze aus der Quelle abgeschrieben statt Stichpunkten.
10. Titel, die Kategorien statt Aussagen sind (siehe Schritt 2).
11. Uneinheitliche Wiederholung: gleiche Inhaltsart auf Folie 3 anders
    gestaltet als auf Folie 7.

Verwandte Playbooks: office_load_skill mit topic "ppt-visuals" für Tabellen,
Bilder und die Grenzen bei Diagrammen.
