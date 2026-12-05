---
name: en-m365-office-ppt-visuals
description: "Playbook for charts, tables, images and shapes on slides in the companyM365 Office add-in. The add-in loads it via office_load_skill before it places visualisations in an open presentation."
disable-model-invocation: true
---

# Playbook: Data visuals, tables and images on slides

Complements the "ppt-deck" playbook (structure and composition). Read steps 1
to 5 and the number rules there; this one covers only the visual elements.

## What these tools can do — and what they cannot

The PowerPoint interface can NOT create charts, SmartArt or animations. Never
claim to have inserted a chart. For numbers there are three honest routes:

1. kpis block: the two to six numbers that matter, as a row of tiles.
   Almost always a better slide than a chart with twelve data points.
2. table block or ppt_add_table: when values must be compared.
3. A finished chart as an IMAGE via ppt_insert_image (imageUrl or
   driveItemId from search_files) — or take over a corporate-identity chart
   slide from the template with ppt_insert_slides_from_template. If there is
   neither an image nor a template slide, tell the user they need to insert
   the chart from Excel, instead of replacing it.

## Messages instead of labels

Every visualisation needs a message, not the name of its subject. The slide
title above the data visual says WHAT you see: "Sales is growing, service is
stagnating" instead of "Revenue by division". The labelling in the visual
itself stays brief — unit and period are enough.

## Colour numbers sparingly

- One data series, one accent. Everything else stays in the template's
  neutrals (light1, light2 as fills, dark1, dark2 as text).
- The ONE number that matters gets accent1 (or accent2 as a sharp accent) —
  the rest of the series does not. You set this via a block's accent
  parameter, without colouring anything yourself.
- Colour is never the only difference: included versus excluded, plan versus
  actual, good versus bad must also be distinguishable by text, symbol or
  position. Otherwise colour-blind viewers and black-and-white printouts see
  nothing.
- For subtle fills use fillTransparency between 0.8 and 0.9 on a token, not a
  light hex value you made up.

## Tables

- Always set the header row: fill the header field in the table block — the
  header row is then set in bold on the template's accent colour. Without
  header the table looks like a data dump.
- Keep all rows the same length. The engine pads shorter rows with empty
  cells — also with ppt_add_table; MORE cells than cols (or more rows than
  rows), on the other hand, is an error.
- At most 5 columns visible and at most around 8 rows on a slide
  (technically up to 10 columns and 20 rows work — but that is not readable).
  Larger amounts of data belong in Excel; the slide gets the summary.
- Cell alignment can NOT be set through these tools. Create readability
  through consistent formatting instead: the same number of decimal places in
  a column, the same thousands separator, the unit once in the header row
  ("Revenue in EUR thousands") instead of in every cell.
- Short cell contents. Whole sentences in table cells break any column width
  and show up as text_overflow.
- One table per slide. Nobody reads two tables side by side.

## Images

- ppt_insert_image takes exactly ONE source: attachmentRef (an image the user
  attached to this chat), base64, a public https imageUrl or driveItemId
  (OneDrive/SharePoint, from search_files).
- Size limits: at most 5 MB per image — larger files do not fit through the
  add-in bridge and are rejected with a clear message. Via attachmentRef it is
  8 MB, because the add-in loads the file itself; templates for
  ppt_insert_slides_from_template at most 20 MB.
- If the user put an image in the chat, its short reference is in the
  [Anhänge] block of their message (att1, att2 …). Pass this reference as
  attachmentRef — the add-in fetches the file. NEVER write out the base64 data
  of an image yourself that you have only seen: whatever you generate from it
  is made up and results in a broken image.
- Big or not at all: an image fills either half a slide (half-bleed — one half
  of the slide from the edge to the type area, text in the other half) or a
  whole area. Postage stamps 100 pt wide in the middle of the text weaken the
  slide.
- Dimensions in points, derived from safeArea and grid from ppt_get_design.
  The aspect ratio is NOT preserved automatically: specify either only width
  or only height, or calculate the ratio yourself — otherwise the image is
  distorted.
- If the layout has a picture placeholder, use that layout instead of placing
  an image freely on top.
- Text on an image only with a fill underneath: ppt_add_shape with Rectangle,
  a suitable token and fillTransparency, then ppt_set_z_order with "back" for
  the image or to the front for the text. Without contrast the text is
  unreadable.

## Icons and decorative shapes

- There is no icon library. Available are the geometric shapes of
  ppt_add_shape: Rectangle, RoundedRectangle, Oval, Triangle, Diamond,
  Pentagon, Hexagon, Chevron, Donut, Plaque, the four arrows and Line.
- Stick to ONE family across the whole deck: either filled shapes everywhere
  or outlines everywhere (fillColor "none" plus lineColor). Mixed, it looks
  thrown together.
- Same role, same size: all KPI badges the same size, all process steps the
  same width. That is what the kpis and steps blocks are for — they calculate
  it. Your own shapes only if no block fits.
- Shapes with meaning, not as decoration. An arrow shows a direction, a
  chevron a sequence; a diamond without a reason is noise.
- ppt_add_shape sets fill, outline, transparency and text in ONE call, and
  several shapes via items. Never create grey first and then recolour.

## Checking

ppt_check_layout finds overflow, overlap, edge violations and fonts that are
too small exactly. For image effect, cropping and colour balance look at
ppt_get_slide_image — geometry can be calculated, effect cannot.
