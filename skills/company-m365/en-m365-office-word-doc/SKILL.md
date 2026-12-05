---
name: en-m365-office-word-doc
description: "Playbook for structure and typography in an open Word document in the companyM365 Office add-in: structure, styles, tables, finishing. The add-in loads it via office_load_skill before it designs a document."
disable-model-invocation: true
---

# Playbook: Structuring a Word document

## Structure

- Executive summary first: the finished result in five to ten lines —
  occasion, finding, recommendation, consequence. Anyone who reads only this
  section must be able to decide. Reasoning and details follow after it.
- Then the chain of argument: starting point, analysis, options,
  recommendation, next steps. Appendices and raw data at the very end.
- A section carries one idea. If a heading is just a catch-all category
  ("Miscellaneous", "Other"), the outline is missing.
- Headings are messages where possible: "Licence costs rise by 40 % in 2027"
  is better than "Costs".

## Structure via heading levels

- Outline exclusively via real styles: word_insert_heading with level 1 to 6,
  or word_apply_style with Title, Heading1 to Heading6, Normal, Quote,
  ListParagraph. Only this produces the navigation pane, table of contents and
  a clean PDF.
- Never replace a heading with bold, enlarged body text. It looks the same on
  a page and destroys any further processing.
- Do not skip levels: Heading1 is followed by Heading2, not Heading3. At most
  three levels deep; nobody reads more.
- Exactly one Title or one Heading1 as the document title.
- Format many paragraphs at once: ONE word_apply_style with searches instead
  of many individual calls.

## No layout from spaces

- No spacing through empty paragraphs. Vertical spacing comes from
  word_format_paragraph (spaceBefore, spaceAfter, lineSpacing) or from the
  style.
- No indentation through spaces or chains of tabs — indents via
  word_format_paragraph.
- Page changes via word_insert_break with a page break, not via a series of
  empty paragraphs.
- No manual centring with leading spaces; set alignment.
- Write new or longer content in ONE word_insert_content with format html
  (h1, h2, p, ul, table) — not paragraph by paragraph. Markdown characters
  (hash signs, asterisks, hyphen lists) NEVER belong in the document text.

## Consistent lists

- Bullet lists with word_insert_list or as ul or ol in the HTML — never type
  hyphens or dots yourself.
- Numbered only if order or count has a meaning (work steps, ranking);
  otherwise unnumbered.
- One list type per list, the same grammatical form in all items (all nouns
  or all verbs), the same length — one item with three sentences next to five
  keywords looks broken.
- Lists are short: three to seven items. Longer enumerations become a
  structured section or a table with word_insert_table.
- Do not nest where it can be avoided; at most one sub-level.

## Reading in sources

- Exactly ONE document is live-connected: the open one. Everything else you
  have to read, not open.
- Files in OneDrive or SharePoint: search_files, then read_file with format
  markdown. This also applies to .pptx — you get a slide outline (titles,
  bullet points, tables, notes) from which a document can be created.
- Files the user attached to this chat are already in your context — read
  them directly, without a tool.
- You insert an image from the chat with word_insert_image and attachmentRef
  (the short reference is in the [Anhänge] block of the user message). Never
  write out the base64 data of an image yourself.
- If a source is not available by any of these routes, ask the user to put it
  in OneDrive or attach it to the chat — instead of guessing the content.

## Finer points

- Tables with word_insert_table and a header row; for comparison data always
  a table instead of parallel bullet lists.
- Sources and side remarks as a footnote via word_insert_footnote, not in
  brackets in the middle of a sentence.
- Set links with word_insert_hyperlink on descriptive text, not the bare URL
  in the body text.
- Header and footer (title, date, confidentiality) via
  word_set_header_footer, not as the first line of the body.
- Do not override the template's font and size. Character formatting
  (word_format_selection) only for real emphasis, sparingly — do not underline
  anything that is not a link.
- Comments instead of bracketed insertions in the text: word_insert_comment
  for questions and notes to the user.
- If you are editing an existing document that the user wants to review,
  word_set_change_tracking switched on is the friendly option.
