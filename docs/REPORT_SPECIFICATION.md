# Report specification — based on the supplied workbook

## Source workbook roles

The supplied reference report contains these worksheets:

| Worksheet | Purpose |
|---|---|
| Summary | Consolidated SME management summary and budget achievement |
| Combined | Cluster-wise consolidated summary |
| Contact number | Contact directory; sensitive and access-restricted |
| Rural Branch DDSL | Rural-branch DDSL reporting |
| SME Combined | Consolidation of SESME, MESME and MMSME |
| DDSL RAW | Raw DDSL source data |
| SESME RAW | Raw SESME source data |
| MESME RAW | Raw MESME source data |
| MMSME RAW | Raw MMSME source data |
| DDSL | DDSL branch/cluster report |
| SESME | SESME branch/cluster report |
| MESME | MESME branch/cluster report |
| MMSME | MMSME branch/cluster report |
| Sheet1 | SOL, Branch and Cluster mapping master |

The final application will preserve the business meaning of these reports while replacing manual copy/paste, VLOOKUPs and formula maintenance with automated processing.

## MIS dump schema observed

The uploaded `Dump.xlsx` contains four worksheets in this sample: DDSL, SESME, MESME and MMSME. MF was not present in this sample and remains an expected fifth worksheet.

All four observed sheets share the following 21 columns:

- `TODAY`
- `SOL_ID`
- `CUST_COUNT`
- `LCY_AMOUNT`
- `FCY_AMOUNT_NPR`
- `TOTAL`
- `PREV_DAY`
- `PREV_DAY_CUST_COUNT`
- `PREV_DAY_LCY_AMOUNT`
- `PREV_DAY_FCY_AMOUNT_NPR`
- `PREV_DAY_TOTAL`
- `DIFFERENCE`
- `SUMCUST_COUNTPERREPORT`
- `SUMLCY_AMOUNTPERREPORT`
- `SUMFCY_AMOUNT_NPRPERREPORT`
- `SUMTOTALPERREPORT`
- `SUMPREV_DAY_CUST_COUNTPERREPOR`
- `SUMPREV_DAY_LCY_AMOUNTPERREPOR`
- `SUMPREV_DAY_FCY_AMOUNT_NPRPERR`
- `SUMPREV_DAY_TOTALPERREPORT`
- `SUMDIFFERENCEPERREPORT`

The application should preserve all source columns in the detailed output and add its own calculated/reconciliation columns.

## Core calculations

- Daily change = current-day `TOTAL` minus `PREV_DAY_TOTAL`.
- YTD growth = current reporting-date balance minus the Ashad-end baseline.
- Monthly achievement = current reporting-date balance divided by the applicable monthly budget.
- Annual achievement = current reporting-date balance divided by annual budget.

Zero or missing budget denominators must produce a validation status rather than a divide-by-zero result. Preserve the sign of source amounts. Presentation may use brackets for negative values, consistent with the reference report.

The source dump already includes `DIFFERENCE`. The application must independently recalculate daily change and compare it with MIS `DIFFERENCE`; discrepancies should be visible in validation output.

## Consolidated management summary

The required summary includes:

- SESME
- MESME
- MMSME
- SME Total
- DDSL
- MF
- DDSL & MF
- Total

SME Total is the sum of SESME, MESME and MMSME. DDSL & MF is the sum of DDSL and MF. Total is SME Total plus DDSL & MF.

The reporting period and monthly budget column must be configurable rather than hard-coded to a particular month.

## Validation requirements

- Expect five MIS segment worksheets: SESME, MESME, MMSME, DDSL and MF.
- Detect missing segment worksheets and prevent an incomplete pack from being labelled final.
- Check reporting dates across all available segment sheets.
- Check blank and duplicate `SOL_ID` values.
- Match all SOLs against the branch master and report unmatched codes.
- Reconcile segment totals against branch-level records.
- Compare recalculated daily movement against MIS `DIFFERENCE`.
- Detect missing or duplicate budget mappings.
- Keep a traceable record of source file names, reporting date and processing result.

## Security and implementation notes

The Contact number worksheet contains staff contact information and must not be exposed in public reports or unrestricted exports. Uploaded MIS data should remain private. The first upload prototype processes workbook data in the browser and does not persist it; production use requires private deployment, authentication, role-based access and approved persistent storage.
