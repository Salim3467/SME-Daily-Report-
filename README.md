# SME Daily Report Automation

A web application for processing consolidated SME MIS dump workbooks and budget workbooks into validated daily management reports.

## Current implementation

- Client-side Excel upload and inspection.
- Consolidated MIS workbook detection for SESME, MESME, MMSME, DDSL and MF.
- Reporting-date consistency checks.
- SOL duplicate checks and segment-level totals.
- Independent calculation of daily movement from current and previous totals.
- MIS difference reconciliation warnings.
- Budget workbook upload and structure inspection.
- Downloadable processed Excel workbook (preview stage).

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Important

Uploaded workbooks are processed in the browser in this initial version; the application does not send uploaded workbook contents to a server or persist them. Do not use this prototype with unmasked customer-level or confidential production data until private hosting, authentication, access controls and approved persistent storage are implemented.

## Next steps

1. Confirm the complete MF dump worksheet format.
2. Map the budget workbook structure and reporting output template.
3. Implement the full branch/cluster/segment report generation.
4. Add secure authentication, persistent history and private deployment.
