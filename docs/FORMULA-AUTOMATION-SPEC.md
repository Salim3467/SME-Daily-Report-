# SME Daily Report — Formula Audit and Automation Specification

## Purpose

This document records the formula structures found in the supplied `Daily Report - SME.xlsx` workbook and defines the automation scope. The application must calculate report values itself; the RAW worksheets are calculation staging sheets only and must not appear in the generated management report.

**Audit status:** formula-cell inventory and representative formula-chain review completed. This is not yet a cell-by-cell sign-off of every formula result. Final implementation must be validated against a known reporting-date workbook.

## Workbook inventory

The source workbook has 14 worksheets and 27,354 formula cells.

| Worksheet | Formula cells | Treatment in the application |
|---|---:|---|
| Combined | 0 | Management output; preserve layout and values |
| Contact number | 0 | Reference/output worksheet; preserve as required |
| Summary | 151 | Management summary; calculate automatically |
| Rural Branch DDSL | 714 | Branch-level DDSL report; calculate automatically |
| SME Combined | 6,451 | Consolidated SESME + MESME + MMSME report |
| DDSL RAW | 860 | Internal calculation logic only; do not export |
| DDSL | 3,876 | DDSL segment report; calculate automatically |
| SESME RAW | 860 | Internal calculation logic only; do not export |
| SESME | 4,243 | SESME segment report; calculate automatically |
| Sheet1 | 0 | Reference mapping sheet; assess whether required in final export |
| MMSME RAW | 860 | Internal calculation logic only; do not export |
| MESME | 4,239 | MESME segment report; calculate automatically |
| MMSME | 4,240 | MMSME segment report; calculate automatically |
| MESME RAW | 860 | Internal calculation logic only; do not export |

The four RAW sheets contain 3,440 formulas in total. They are not report deliverables. Their lookups and arithmetic must be implemented in the processing layer.

## Formula families observed

### 1. Previous-day and current-day balances

The RAW worksheets use exact-match lookups by SOL/key against the corresponding segment data. Representative formulas:

```excel
=IFERROR(VLOOKUP(A2,[1]SESME!$B$2:$K$267,10,0),0)/-1000000
=IFERROR(VLOOKUP(A2,[1]SESME!$B$2:$F$267,5,0),0)/-1000000
```

These retrieve the previous/current position from source workbooks, convert to NPR million, and reverse the negative MIS sign convention. The same pattern appears in DDSL, MESME and MMSME RAW sheets.

Automation requirement:
- Match on the agreed unique SOL/account key.
- Calculate previous-day and current-day balances from the uploaded MIS data.
- Apply the same sign and NPR-million conversion convention.
- Do not silently treat an unmatched record as a genuine zero; flag missing matches for review, even though the legacy Excel formula uses `IFERROR(...,0)`.

### 2. Daily movement

Representative RAW formula:

```excel
=C2-B2
```

Meaning: current-day balance minus previous-day balance.

The segment sheets also use:
- `=H27-G27` for current versus previous day.
- `=H27-F27` for current versus a comparison/base value in the adjacent reporting column.

The application must preserve the exact meaning of each report column; do not assume every difference column has the same comparison basis.

### 3. Segment totals and growth

The Summary sheet links segment totals from row 24 of each segment worksheet. Representative formulas:

```excel
=SESME!F24
=SESME!G24
=SESME!H24
=SESME!H24-SESME!G24
=SESME!H24/SESME!K24
```

The corresponding MESME, MMSME and DDSL rows use the same cross-sheet pattern.

The Summary also consolidates SESME, MESME and MMSME:

```excel
=SUM(B10:B12)
=SUM(C10:C12)
=SUM(D10:D12)
=SUM(E10:E12)
```

The SME Combined worksheet adds the corresponding values from SESME, MESME and MMSME row by row. Representative formulas:

```excel
=SESME!F3+MESME!F3+MMSME!F3
=SESME!H3+MESME!H3+MMSME!H3
=F3-E3
=F3/H3
```

### 4. Budget achievement and ratios

Observed formula patterns include division of a current/actual figure by a target/budget figure, for example `=D10/G10`, `=F3/H3`, and guarded ratios such as:

```excel
=IFERROR(H27/K27,0)
=IFERROR(H27/N27,0)
=IFERROR(H27/T27,0)
```

The application must map the exact source workbook's target columns to the report's monthly and annual budget columns. Zero or missing denominators should be handled explicitly and shown as not available/zero according to the approved report convention; no divide-by-zero failures.

### 5. Rural Branch DDSL

The Rural Branch DDSL worksheet:
- Pulls branch identity fields from selected rows in DDSL.
- Uses exact-match VLOOKUPs against DDSL rows to retrieve balances/targets.
- Calculates movement and ratios.
- Aggregates rural branch values using SUM formulas.

The application should use the branch/SOL master mapping and an explicit rural-branch classification. Do not rely on fragile row numbers or moving Excel lookup ranges.

### 6. Formula-driven subtotal rows

The segment sheets and SME Combined include subtotals and totals that add selected detail rows, rather than always summing one continuous range. Examples include:

```excel
=SUM(F23+F22+F21+F18+F17+F9+F6)
=K6+K9+K17+K18+K21+K22+K23
```

Implementation must identify the intended included rows/categories from labels and the workbook structure. It must not replace these with a broad sum that double-counts subtotals.

## Required application behavior

1. Upload the consolidated daily MIS dump and identify the relevant segment data for SESME, MESME, MMSME and DDSL.
2. Reuse the saved quarterly/yearly budget until a new approved budget is uploaded.
3. Use the SOL/branch/cluster reference master for all mapping and grouping.
4. Calculate previous-day/current-day positions, daily movements, base-date/YTD growth, segment subtotals, cluster/branch totals and budget achievement.
5. Provide a manual MF entry section for the time being. MF figures are not to be extracted from the MIS dump at this stage.
6. Include manually entered MF figures in the relevant Summary/Combined totals, while retaining the entered values and reporting date for audit.
7. Generate management-report worksheets only. Do not export DDSL RAW, SESME RAW, MESME RAW or MMSME RAW.
8. Preserve the report's labels, ordering, key layout and number presentation as closely as possible.
9. Flag missing SOL mappings, duplicate keys, missing segment data, unmatched prior/current records and missing budget targets.
10. Compare generated results with the source Excel report for the same date before release.

## Important unresolved external workbook references

The supplied workbook contains external workbook references, including:
- `[1]` in the four RAW sheets (574 formula cells per RAW sheet).
- `[2]` in DDSL (301 formula cells).
- `[3]` in SESME, MESME and MMSME (301 formula cells per sheet).

These external references point to source workbooks not embedded in the supplied file. Their exact source contents and business meaning must be confirmed before the corresponding lookups are finalized. The application should replace them with explicit uploaded MIS/budget/master inputs, not depend on external Excel links.

## Acceptance criteria

- The generated report matches the approved source workbook for a controlled test date, within an agreed rounding tolerance.
- Each key total reconciles from segment to SME Combined to Summary.
- MF is populated only from the user's manual entry for that reporting date.
- No RAW worksheets are included in the downloaded report.
- All unresolved mappings, missing data and denominator issues are visible to the user.
- Re-running the same input files and manual MF entries produces the same report.
