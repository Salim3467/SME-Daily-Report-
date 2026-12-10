# SME Daily Report

A Next.js application for automating the daily SME & MF portfolio reporting workflow.

## Current workflow
1. Upload one consolidated MIS Excel dump containing SESME, MESME, MMSME, DDSL and MF worksheets.
2. Upload the separate monthly/annual budget workbook.
3. Process the MIS sheets and review validation findings.

## First processing release
- Reads XLSX workbooks in memory.
- Detects the five expected segment worksheets.
- Validates required headers, dates, invalid records and duplicate SOL IDs.
- Calculates previous-day/current-day balances and daily movement.
- Compares calculated movement against the MIS DIFFERENCE column.
- Displays amounts in NPR million and reverses the negative MIS sign convention.
- Reads the budget workbook and reports worksheet names and row counts. Budget field mapping and achievement calculations are not yet implemented.

## Development
Run npm install, then npm run dev. Open http://localhost:3000.

## Security
This development version does not persist uploaded files and does not yet include authentication, role-based access, encrypted storage or audit history. Do not upload live customer-level banking data until access controls and a secure deployment are implemented.

## Deployment
No Vercel deployment URL has been created yet.
