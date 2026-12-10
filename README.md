# SME Daily Report

A Next.js application for automating the daily SME & MF portfolio reporting workflow.

## Current workflow
1. An authorized administrator uploads an approved quarterly or annual budget workbook in **Budget Management** and sets its effective date.
2. The application stores the workbook as a versioned budget record in PostgreSQL. The newest approved upload becomes active; previous versions are retained.
3. Each working day, the user uploads only the consolidated MIS dump containing SESME, MESME, MMSME, DDSL and MF worksheets.
4. Daily MIS validation uses the active saved budget. The budget does not need to be uploaded again each day.

## Budget storage configuration
Configure these environment variables in the deployment environment:
- `DATABASE_URL`: connection string for a Neon PostgreSQL database.
- `BUDGET_ADMIN_TOKEN`: a randomly generated secret of at least 24 characters. The administrator enters this token when uploading a revised budget. It is not stored in the browser.

The application creates the `sme_budget_versions` table and its active-version index automatically. Each upload stores the original XLSX workbook as base64 text, its worksheet summary, filename, effective date and upload timestamp. Previous versions are retained; only one version is active.

## Current processing release
- Reads the consolidated MIS workbook in memory.
- Detects the five expected segment worksheets.
- Validates required headers, dates, invalid records and duplicate SOL IDs.
- Calculates previous-day/current-day balances and daily movement.
- Compares calculated movement against the MIS DIFFERENCE column.
- Displays amounts in NPR million and reverses the negative MIS sign convention.
- Reads the active budget workbook from persistent PostgreSQL storage for each daily run.

## Not yet implemented
- Mapping budget columns to segment/month/annual targets and calculating achievement.
- SOL-to-branch/cluster/province mapping and related reports.
- Management summary matching the existing daily report.
- Excel/PDF exports, report archive and full audit history.
- User authentication, role-based access and production-grade security controls.

## Development
Run `npm install`, then `npm run dev`. Open http://localhost:3000.

## Security
The repository is currently public and this application is still a development release. Do not upload live customer-level or confidential banking data. Before production use, make the repository private, configure restricted database access, add full user authentication and role-based access, and deploy in an institutionally approved environment.

## Deployment
No Vercel deployment URL has been created yet.
