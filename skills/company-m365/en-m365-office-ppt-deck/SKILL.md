---
name: en-m365-office-ppt-deck
description: "Playbook for designing a PowerPoint presentation in the companyM365 Office add-in: structure, slide patterns, typography and colour values, anti-patterns. The add-in loads it via office_load_skill before it builds a deck or several slides."
disable-model-invocation: true
---

# Playbook: Building a PowerPoint deck

Applies to every task in which slides are created or redesigned.
Work through the five steps in this order — the order is the real trick, not
any individual rule.

## 1. Read the template (always first, exactly once)

Call ppt_get_design. In one call you get:

- slideSize: the slide size in points.
- safeArea: the type area (left/top/width/height in pt). Everything you design
  sits inside it; only deliberate full-bleed areas (divider, half-bleed images)
  may extend beyond it.
- grid: 12 columns with columnWidth, gutter and the ready-made x positions.
  Align any geometry of your own to these x values instead of guessing
  spacing.
- theme.colors: accent1 to accent6, dark1, dark2, light1, light2 with real hex
  values — you use the TOKEN names, never the hex values.
- theme.fonts: the template's heading and body fonts. Only set fontName if
  there is a compelling reason; otherwise the template applies.
- masters with all layouts and their placeholders (index, name, type,
  position, size). Only these layoutName values exist. Address layouts by
  layoutName; layoutIndex counts within ONE master — when creating
  (ppt_add_slide/ppt_add_slides) without masterName in the FIRST master, with
  ppt_apply_layout without masterName in the master of the affected slide. A
  placeholder's index counts within this placeholder list, not across all
  shapes on the slide.

Never guess dimensions, colours or layout names. A deck built without
ppt_get_design ignores the template's corporate identity — that is the most
common reason for poor results.

## 1b. Where the CONTENT comes from (never the design)

The template supplies the design, the source supplies only the content. Three
routes, depending on where the source is:

- The user attached the file to THIS chat (PDF, image, text): its content is
  already in your context — just read it. Do not call a tool for this and do
  not claim you cannot open it.
- The file is in OneDrive or SharePoint: search_files, then read_file with
  format markdown. This also applies to .pptx — you get a slide outline with
  titles, bullet points, tables and notes.
- Otherwise: ask the user to put the file in OneDrive or attach it directly to
  the chat. Do not invent content and do not download anything from anywhere.

You NEVER take the look from a source. Colours, fonts, dimensions and layout
names always come from ppt_get_design, even if the source looks nice.
Recreating a template you have as a PDF is not the task — the corporate
identity of the open presentation is.

## 2. Propose an outline: one key message per slide

Before building, write a short outline: one line per slide with that slide's
MESSAGE plus the chosen pattern. A slide carries exactly one message. If a
message does not fit a pattern, it is usually too much content for one slide.

Titles are messages, not categories:

- bad: "Q3" · "Revenue" · "Outlook"
- good: "Q3: revenue +38 %" · "Three brakes in the sales process" ·
  "In 2026, existing customers carry the business"

## 3. Build slide 1 as a style sample

FIRST build only the first content slide with ppt_add_slide — with layoutName
from the template, filled placeholders and the chosen block. This slide sets
typography, colour roles and spacing for the whole deck.

## 4. Check and correct the style sample

- ppt_check_layout on this slide: returns exact findings with shape IDs
  (out_of_bounds, outside_safe_area, overlap, text_overflow, tiny_font below
  12 pt, empty_placeholder). Fix every finding before you continue building —
  otherwise the error multiplies across 15 slides. Not reported: text boxes
  with autoSize "TextToFitShape" (they cannot overflow), empty picture, table,
  chart and media placeholders, and full-width bands that deliberately leave
  the type area.
- ppt_get_slide_image on the same slide: the overall impression that the
  geometry check cannot see (balance, colour effect, readability).

Only continue once both are clean.

## 5. Remaining slides in ONE batch

Build all further slides with ONE ppt_add_slides call (at most 20 slides per
call; for more slides, several calls in a row). Never ppt_add_slide in a loop
— that runs into the rate limit and leaves the deck half finished. A slide
that fails then appears in failed and leaves no empty slide in the deck; the
others are built.

Finally, run ppt_check_layout once more over the whole deck and fix the
findings. Very long decks are cut off at maxSlides (default 60, recognisable
by truncated) — then check the rest specifically per slideIndex.

## Choosing patterns (blocks)

You supply content and pattern; the add-in calculates positions, sizes and
spacing from the slide size and grid. Never calculate coordinates yourself if
a block fits. Available types and when they are right:

- kpis (2 to 6 items with value + label): when the slide lives on NUMBERS —
  results, growth, unit counts. Not for text that just happens to contain a
  number.
- steps (2 to 6 items with title + text, style chevron, boxes or timeline):
  when the sequence is the message — process, phase plan, roadmap.
  chevron for flows, timeline for dates, boxes for equal-ranking packages.
- columns (2 to 4 items with heading + text): for comparisons and
  alternatives. Two columns for before/after, three for options.
- bullets (up to 12 lines, without your own bullet characters): the default
  when no stronger pattern fits. Keep at most 6 lines visible.
- quote (text + attribution): for customer voices, quotes, the one statement
  that should make an impact. One slide, one quote.
- table (header + up to 20 rows): when values must be COMPARED and the
  row/column structure carries the message. Set header — the header row is
  then highlighted in the template's accent colour. Keep all rows the same
  length.
- divider (text): section band between chapters; without an area setting it
  already sits full-bleed.

With area you control where a block goes: "content" (default, the layout's
content area below the title — several content blocks share it),
"left"/"right" for comparisons, "full" for dividers (default for divider).
Keep it to at most 2 blocks per slide; more gets cramped.

Recurring elements sit in the same place and at the same size throughout the
deck: the same patterns for the same kinds of content, the same block types in
the same area. A deck looks designed because it repeats itself.

Placeholders instead of text boxes: fill the layout's title, bullets or
placeholders. NEVER put a text box over an empty placeholder — that produces
duplicate titles and overlapping text and is reported by ppt_check_layout as
empty_placeholder plus overlap.

Not available in PowerPoint through these tools: charts, SmartArt,
animations. Number series become kpis or table, relationships become steps.

The add-in cannot enter speaker notes (Office.js has no interface for them).
If the user wants notes, write them in the chat per slide ("Slide N: Title",
the text below it) to copy into the notes pane. If a NEW file with notes is
wanted, companyFILES creates it (create_powerpoint with notes per slide), if
that tool is available in the chat.

## Number rules

Type scale (fontSize in pt, only set where needed — the template brings its
own hierarchy):

- Slide titles: 36 to 44 pt, bold.
- Section headers and block headings: 20 to 24 pt, bold.
- Body text, bullet points, block text: 14 to 16 pt.
- Captions, sources, footnotes: 12 pt. Nothing below 12 pt in the content
  area — tiny_font rightly reports it.

In addition to the title, at most TWO font sizes per slide. Every further size
looks like a mistake.

60-30-10 via theme tokens:

- 60 percent dominant: the template's background and text colours (light1,
  light2 as fills, dark1, dark2 as text). That is the foundation, not boring.
- 30 percent support: accent1 for fills, bands, header rows, block frames.
  For subtle fills use fillTransparency between 0.8 and 0.9 on accent1 instead
  of a light colour you made up.
- 10 percent sharp accent: accent2 (or another accent) sparingly for the ONE
  most important number or message on the slide. If you emphasise everything,
  you emphasise nothing.

More than three colours per slide (theme neutrals not counted) is an error.
Do not invent hex values; tokens preserve the corporate identity.

Spacing relative to the type area from ppt_get_design, not guessed in
absolute terms:

- Margins = safeArea. No content element starts left of safeArea.left or ends
  right of safeArea.left + safeArea.width.
- Column gaps = grid.gutter, column widths from grid.columnWidth or the
  grid.x positions.
- Vertical spacing between block groups at least one gutter; elements of the
  same kind always with identical spacing.
- Against overflowing text, set autoSize "TextToFitShape" or choose a
  suitable height.

## Anti-pattern checklist

Mechanically checkable — after building, run ppt_check_layout and fix the
findings:

1. Text runs out of its shape (text_overflow): shorten or use autoSize
   "TextToFitShape".
2. Shapes overlap (overlap): usually a text box over a placeholder or too
   many blocks in the same area.
3. Something extends beyond the slide edge or the type area (out_of_bounds,
   outside_safe_area).
4. Font below 12 pt (tiny_font).
5. Empty placeholder in the layout (empty_placeholder): fill it or choose a
   layout without this placeholder.

ppt_check_layout does NOT find these — look at ppt_get_slide_image and judge
for yourself:

6. Unbalanced slide: everything sticks to the left, the right stays empty.
   Stretch the block to the full content width or use a more suitable layout.
7. More than three colours or several competing accents.
8. Bullet desert: more than 6 bullet points or multi-line bullets. Split
   across two slides or switch to a pattern (steps, columns, kpis).
9. Whole sentences copied from the source instead of key points.
10. Titles that are categories instead of messages (see step 2).
11. Inconsistent repetition: the same kind of content designed differently on
    slide 3 than on slide 7.

Related playbooks: office_load_skill with topic "ppt-visuals" for tables,
images and the limits on charts.
