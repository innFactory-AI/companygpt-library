---
name: de-m365-office-ppt-visuals
description: "Playbook für Diagramme, Tabellen, Bilder und Formen auf Folien im Office-Add-in von companyM365. Lädt das Add-in über office_load_skill, bevor es Visualisierungen in eine geöffnete Präsentation setzt."
disable-model-invocation: true
---

# Playbook: Datenbilder, Tabellen und Bilder auf Folien

Ergänzt das Playbook "ppt-deck" (Aufbau und Komposition). Lies dort Schritt 1
bis 5 und die Zahlenregeln; hier geht es nur um die visuellen Elemente.

## Was diese Tools können — und was nicht

Die PowerPoint-Schnittstelle kann KEINE Diagramme, kein SmartArt und keine
Animationen erzeugen. Behaupte nie, ein Diagramm eingefügt zu haben. Für
Zahlen gibt es drei ehrliche Wege:

1. kpis-Block: die zwei bis sechs Zahlen, auf die es ankommt, als Kachelreihe.
   Fast immer die bessere Folie als ein Diagramm mit zwölf Datenpunkten.
2. table-Block oder ppt_add_table: wenn Werte verglichen werden müssen.
3. Ein fertiges Diagramm als BILD über ppt_insert_image (imageUrl oder
   driveItemId aus search_files) — oder eine CI-Diagrammfolie mit
   ppt_insert_slides_from_template aus der Vorlage übernehmen. Liegt weder Bild
   noch Vorlagenfolie vor, sag dem Nutzer, dass er das Diagramm aus Excel
   einfügen muss, statt es zu ersetzen.

## Aussagen statt Beschriftungen

Jede Visualisierung braucht eine Aussage, keinen Gegenstandsnamen. Der
Folientitel über dem Datenbild sagt, WAS man sieht: "Vertrieb wächst, Service
stagniert" statt "Umsatz nach Bereich". Die Beschriftung im Bild selbst bleibt
knapp — Einheit und Zeitraum genügen.

## Zahlen sparsam einfärben

- Eine Datenreihe, ein Akzent. Alles Übrige bleibt in den Neutralen der
  Vorlage (light1, light2 als Fläche, dark1, dark2 als Text).
- Die EINE Zahl, auf die es ankommt, bekommt accent1 (oder accent2 als
  scharfen Akzent) — der Rest der Reihe nicht. Über den accent-Parameter eines
  Blocks setzt du das, ohne selbst zu färben.
- Farbe ist nie der einzige Unterschied: enthalten gegen ausgeschlossen,
  Plan gegen Ist, gut gegen schlecht müssen zusätzlich über Text, Symbol oder
  Position unterscheidbar sein. Farbschwache Betrachter und
  Schwarz-Weiß-Ausdrucke sehen sonst nichts.
- Für dezente Flächen fillTransparency zwischen 0.8 und 0.9 auf ein Token,
  nicht ein selbst erfundener heller Hexwert.

## Tabellen

- Kopfzeile immer setzen: im table-Block das Feld header füllen — die Kopfzeile
  wird dann fett auf der Akzentfarbe der Vorlage gesetzt. Ohne header wirkt die
  Tabelle wie eine Datenkiste.
- Alle Zeilen gleich lang halten. Kürzere Zeilen füllt die Engine mit leeren
  Zellen auf — auch bei ppt_add_table; MEHR Zellen als cols (oder mehr Zeilen
  als rows) sind dagegen ein Fehler.
- Höchstens 5 Spalten sichtbar und höchstens rund 8 Zeilen auf einer Folie
  (technisch gehen bis 10 Spalten und 20 Zeilen — lesbar ist das nicht).
  Größere Datenmengen gehören nach Excel, auf die Folie kommt die
  Zusammenfassung.
- Zellausrichtung ist über diese Tools NICHT einstellbar. Erzeuge Lesbarkeit
  stattdessen durch einheitliche Formatierung: gleiche Nachkommastellen in
  einer Spalte, gleiche Tausendertrennung, Einheit einmal in die Kopfzeile
  ("Umsatz in Tsd. EUR") statt in jede Zelle.
- Kurze Zellinhalte. Ganze Sätze in Tabellenzellen sprengen jede Spaltenbreite
  und melden sich als text_overflow.
- Eine Tabelle je Folie. Zwei Tabellen nebeneinander liest niemand.

## Bilder

- ppt_insert_image nimmt genau EINE Quelle: attachmentRef (ein Bild, das der
  Nutzer an diesen Chat angehängt hat), base64, eine öffentliche https-imageUrl
  oder driveItemId (OneDrive/SharePoint, aus search_files).
- Größenschranken: höchstens 5 MB je Bild — größere Dateien passen nicht durch
  die Add-in-Bridge und werden mit einer klaren Meldung abgelehnt. Über
  attachmentRef sind es 8 MB, weil das Add-in die Datei selbst lädt; Vorlagen
  für ppt_insert_slides_from_template höchstens 20 MB.
- Hat der Nutzer ein Bild in den Chat gelegt, steht sein Kürzel im Block
  [Anhänge] seiner Nachricht (att1, att2 …). Gib dieses Kürzel als attachmentRef
  an — das Add-in holt die Datei. Schreibe NIEMALS die base64-Daten eines
  Bildes selbst hin, das du nur gesehen hast: was du daraus erzeugst, ist
  erfunden und ergibt ein kaputtes Bild.
- Groß oder gar nicht: ein Bild füllt entweder eine halbe Folie (half-bleed —
  eine Folienhälfte vom Rand bis zum Satzspiegel, Text in der anderen Hälfte)
  oder eine ganze Fläche. Briefmarken von 100 pt Breite mitten im Text
  schwächen die Folie.
- Maße in Punkt, abgeleitet aus safeArea und grid aus ppt_get_design. Das
  Seitenverhältnis wird NICHT automatisch gehalten: gib entweder nur width
  oder nur height an, oder berechne das Verhältnis selbst — sonst wird das Bild
  verzerrt.
- Hat das Layout einen Picture-Platzhalter, benutze dieses Layout, statt ein
  Bild frei darüber zu legen.
- Text auf Bild nur mit Fläche darunter: ppt_add_shape mit Rectangle,
  passendem Token und fillTransparency, dann ppt_set_z_order mit "back" für
  das Bild beziehungsweise nach vorn für den Text. Ohne Kontrast ist der Text
  unlesbar.

## Icons und Schmuckformen

- Es gibt keine Icon-Bibliothek. Zur Verfügung stehen die geometrischen Formen
  von ppt_add_shape: Rectangle, RoundedRectangle, Oval, Triangle, Diamond,
  Pentagon, Hexagon, Chevron, Donut, Plaque, die vier Pfeile und Line.
- Bleib bei EINER Familie über das ganze Deck: entweder überall gefüllte
  Flächen oder überall Umrisse (fillColor "none" plus lineColor). Gemischt
  wirkt es zusammengesucht.
- Gleiche Rolle, gleiche Größe: alle KPI-Badges gleich groß, alle
  Prozessschritte gleich breit. Dafür sind die Blöcke kpis und steps da — sie
  rechnen das aus. Eigene Shapes nur, wenn kein Block passt.
- Formen mit Bedeutung, nicht als Dekoration. Ein Pfeil zeigt eine Richtung,
  ein Chevron eine Abfolge; ein Diamant ohne Grund ist Lärm.
- Fläche, Rand, Transparenz und Text setzt ppt_add_shape in EINEM Aufruf, und
  mehrere Shapes über items. Nie erst grau anlegen und dann umfärben.

## Prüfen

ppt_check_layout findet Überlauf, Überlappung, Randverletzungen und zu kleine
Schrift exakt. Für Bildwirkung, Bildschnitt und Farbbalance ppt_get_slide_image
ansehen — Geometrie ist berechenbar, Wirkung nicht.
