---
name: en-m365-office-excel-report
description: "Playbook for analyses and reports in an open Excel workbook in the companyM365 Office add-in: structure, formulas instead of values, formatting, charts. The add-in loads it via office_load_skill before it builds a report."
disable-model-invocation: true
---

# Playbook: Building a report in Excel

## Structure

- Overview sheet first. The first sheet answers the reader's question at a
  glance: a few key figures, a short assessment, a pointer to the detail
  sheets. Raw data and intermediate calculations sit behind it, never in
  front.
- One sheet, one purpose: overview, data, calculation, parameters. Do not mix
  inputs and results in one block.
- Set order and names via excel_manage_worksheet — descriptive sheet names
  ("Overview", "Revenue 2026", "Assumptions"), no default names.
- A data block starts in A1 with a header row, without empty rows or empty
  columns in the middle of the block. Everything Excel should recognise as a
  contiguous range must be contiguous.

## Writing

- excel_get_overview first: sheets, used ranges, tables and selection in one
  call. After that, use excel_read_range to read only what you really need.
- Write values as a complete matrix in ONE excel_write_range, header row
  included — up to 10,000 cells per call, larger amounts in chunks. Never row
  by row.
- Write calculations as real Excel formulas with asFormulas true, not as
  constants you calculated yourself. A report whose numbers do not move when
  the inputs change is broken.
- Formulas reference cells and table columns, never hard-typed values.
  Constants (tax rate, exchange rate, target value) sit named in a parameter
  area and are referenced from there.

## Real tables

- Turn data ranges into an Excel table with excel_create_table. That brings
  filters, formatting that extends automatically and structured references,
  and new rows are included automatically.
- Pure looks are no substitute: a hand-coloured header row is not a table.
- For long lists, also use excel_freeze_panes on the header row so the
  headings stay in place while scrolling.
- excel_apply_autofilter only if a table object is not possible — tables
  already bring the filter.
- Analyses over larger amounts of data with excel_create_pivot instead of a
  hundred SUMIF formulas. The field names must match the header rows exactly.

## Number formats

- Always set the number format explicitly via excel_format_range, never leave
  it to the default. A column has ONE format.
- Amounts with a thousands separator and consistently 0 or 2 decimal places;
  unit or currency in the format or the header row, not in every cell.
- Percentages as real percentage formats on the share (0.38), not as the
  number 38 with a text character tacked on.
- Dates as real date values with a date format — text dressed up as a date
  cannot be sorted or calculated with.
- After formatting, run excel_autofit on the target range so nothing appears
  as a chain of hash signs.
- Apply formatting, number formats and column widths collectively at the end
  to the whole range, not per cell.

## Highlighting sparingly

- Conditional formatting is a tool for EXCEPTIONS: overruns, missing values,
  outliers. Two rules per sheet are usually enough; more than three make the
  sheet unreadable.
- A colour scale over a whole data column only if the gradient is the
  message; otherwise data bars for size comparisons or a simple value rule.
- Never convey meaning through colour alone. A status column with plain text
  ("over budget") is more robust than red cells.
- excel_merge_cells only for title rows above a block. Merged cells inside
  data ranges break sorting, filtering and formulas.

## Charts

- excel_add_chart places a chart over a source range, with a title and an
  anchor cell. chartType is exactly one of these spellings:
  ColumnClustered, Line, Pie, BarClustered, Area, Scatter.
- Type by message: Line for trends over time, ColumnClustered or
  BarClustered for comparisons between categories, Scatter for correlations.
  Pie only for a few parts of a real whole, never for time series.
- The chart title is the message, not the column name.
- One chart on the overview sheet beats five on the data sheet.

## Checking

- excel_get_range_image shows what the range really looks like (colours,
  borders, widths, merged cells) — use it instead of reading values again.
- After writing, check a sample of the formula results with excel_read_range
  if you generated formulas; only then.
