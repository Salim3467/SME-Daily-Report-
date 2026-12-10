# SME Daily Report

A Next.js application for automating the daily SME & MF portfolio reporting workflow.

## Initial scope

- One consolidated MIS Excel dump containing SESME, MESME, MMSME, DDSL and MF worksheets.
- A separate Excel budget workbook.
- Automated SOL mapping, validation, daily movement, YTD growth and budget achievement.
- Branch, cluster, segment and overall reporting with Excel/PDF exports.

## Development

```bash
npm install
npm run dev
``

Open http://localhost:3000.

## Current status

This commit creates the initial Next.js application shell and dashboard layout. Excel parsing, persistence, authentication, calculations and report exports are not implemented yet.

## Deployment

No Vercel deployment URL has been created yet. Configure a private/restricted deployment before uploading any real banking MIS data.
