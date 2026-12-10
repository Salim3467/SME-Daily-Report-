"use client";

import { useMemo, useState } from "react";
import * as XLSX from "xlsx";

type Row = Record<string, unknown>;
type SegmentResult = {
  name: string;
  rows: Row[];
  current: number;
  previous: number;
  calculatedMovement: number;
  misMovement: number;
  duplicates: string[];
  missingSol: number;
  date: string;
  previousDate: string;
};
const SEGMENTS = ["SESME", "MESME", "MMSME", "DDSL", "MF"];
const REQUIRED = ["SOL_ID", "TOTAL", "PREV_DAY_TOTAL", "DIFFERENCE", "TODAY", "PREV_DAY"];
const norm = (v: unknown) => String(v ?? "").trim().toUpperCase();
const num = (v: unknown) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const n = Number(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
};
const dateLabel = (v: unknown) => {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toLocaleDateString("en-GB");
  if (typeof v === "number") {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return new Date(d.y, d.m - 1, d.d).toLocaleDateString("en-GB");
  }
  const d = new Date(String(v ?? ""));
  return !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-GB") : String(v ?? "");
};
function readSheet(wb: XLSX.WorkBook, name: string): Row[] {
  const sheet = wb.Sheets[name];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json<Row>(sheet, { defval: null, raw: true });
}
function processSegment(name: string, rows: Row[]): SegmentResult {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  let current = 0, previous = 0, misMovement = 0, missingSol = 0;
  const cleaned = rows.map((row) => {
    const key = norm(row.SOL_ID);
    if (!key) missingSol++;
    else if (seen.has(key)) duplicates.push(key);
    else seen.add(key);
    current += num(row.TOTAL);
    previous += num(row.PREV_DAY_TOTAL);
    misMovement += num(row.DIFFERENCE);
    return {
      ...row,
      CALCULATED_DIFFERENCE: num(row.TOTAL) - num(row.PREV_DAY_TOTAL),
      DIFFERENCE_VARIANCE: (num(row.TOTAL) - num(row.PREV_DAY_TOTAL)) - num(row.DIFFERENCE),
    };
  });
  const first = rows[0] ?? {};
  return {
    name, rows: cleaned, current, previous, calculatedMovement: current - previous,
    misMovement, duplicates: [...new Set(duplicates)], missingSol,
    date: dateLabel(first.TODAY), previousDate: dateLabel(first.PREV_DAY),
  };
}
export default function Home() {
  const [misFile, setMisFile] = useState<File | null>(null);
  const [budgetFile, setBudgetFile] = useState<File | null>(null);
  const [segments, setSegments] = useState<SegmentResult[]>([]);
  const [budgetSheets, setBudgetSheets] = useState<{name:string; headers:string[]}[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [processed, setProcessed] = useState(false);
  const [reportDate, setReportDate] = useState("");
  const [previousDate, setPreviousDate] = useState("");

  const totalCurrent = useMemo(() => segments.reduce((a,s)=>a+s.current,0),[segments]);
  const totalPrevious = useMemo(() => segments.reduce((a,s)=>a+s.previous,0),[segments]);
  const totalMovement = totalCurrent-totalPrevious;

  async function handleMis(file: File | null) {
    setMisFile(file); setProcessed(false); setSegments([]); setWarnings([]); setErrors([]);
    if (!file) return;
    setBusy(true);
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type:"array", cellDates:true });
      const found: SegmentResult[] = [];
      const missing: string[] = [];
      for (const name of SEGMENTS) {
        const sheetName = wb.SheetNames.find(s => norm(s) === name);
        if (!sheetName) { missing.push(name); continue; }
        const rows = readSheet(wb, sheetName);
        if (!rows.length) { missing.push(name); continue; }
        const headers = Object.keys(rows[0]).map(norm);
        const absent = REQUIRED.filter(h => !headers.includes(h));
        if (absent.length) { setErrors(e=>[...e, name + ": missing required columns " + absent.join(", ")]); continue; }
        found.push(processSegment(name, rows));
      }
      if (missing.length) setWarnings(w=>[...w, "Missing segment worksheet(s): " + missing.join(", ")]);
      if (!found.length) setErrors(e=>[...e,"No valid segment worksheets were found. Check worksheet names and headers."]);
      const dates = [...new Set(found.map(s=>s.date).filter(Boolean))];
      const prevDates = [...new Set(found.map(s=>s.previousDate).filter(Boolean))];
      if (dates.length > 1) setErrors(e=>[...e,"Current reporting dates differ between segment worksheets: "+dates.join(", ")]);
      if (prevDates.length > 1) setErrors(e=>[...e,"Previous reporting dates differ between segment worksheets: "+prevDates.join(", ")]);
      for (const s of found) {
        if (s.duplicates.length) setWarnings(w=>[...w, s.name+": duplicate SOL_ID values: "+s.duplicates.slice(0,12).join(", ")+(s.duplicates.length>12?"…":"")]);
        if (s.missingSol) setWarnings(w=>[...w,s.name+": "+s.missingSol+" row(s) have blank SOL_ID."]);
        const variance = s.rows.filter(r=>Math.abs(num(r.DIFFERENCE_VARIANCE))>0.01).length;
        if (variance) setWarnings(w=>[...w,s.name+": MIS DIFFERENCE differs from calculated movement in "+variance+" row(s)."]);
      }
      setSegments(found); setReportDate(dates[0] ?? ""); setPreviousDate(prevDates[0] ?? "");
      setProcessed(found.length>0);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : "Unable to read the MIS workbook."]);
    } finally { setBusy(false); }
  }
  async function handleBudget(file: File | null) {
    setBudgetFile(file); setBudgetSheets([]);
    if (!file) return;
    try {
      const wb = XLSX.read(await file.arrayBuffer(), {type:"array",cellDates:true});
      setBudgetSheets(wb.SheetNames.map(name=>({name,headers:Object.keys(readSheet(wb,name)[0] ?? {}).slice(0,20)})));
    } catch { setWarnings(w=>[...w,"Unable to inspect the budget workbook."]); }
  }
  function exportWorkbook() {
    const wb = XLSX.utils.book_new();
    const summary = segments.map(s=>({Segment:s.name,ReportingDate:s.date,PreviousDate:s.previousDate,PreviousDay:s.previous,CurrentDay:s.current,CalculatedDailyMovement:s.calculatedMovement,MISReportedMovement:s.misMovement,Variance:s.calculatedMovement-s.misMovement,Rows:s.rows.length}));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(summary),"MIS Summary");
    const checks = [
      ...warnings.map(message=>({Type:"Warning",Message:message})),
      ...errors.map(message=>({Type:"Error",Message:message}))
    ];
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(checks.length?checks:[{Type:"Info",Message:"No validation warnings recorded in this preview."}]),"Validation");
    for (const s of segments) XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(s.rows),s.name.slice(0,31));
    XLSX.writeFile(wb,"SME_Daily_Report_Preview.xlsx");
  }

  return <main className="shell">
    <header className="topbar"><div className="brand"><div className="brand-mark">N</div><div><strong>NABIL</strong><span>SME DAILY REPORT</span></div></div><div className="top-meta"><span className="status-dot"/> MIS Automation Workspace</div></header>
    <section className="hero"><div><p className="eyebrow">SME & MF LENDING · REPORTING AUTOMATION</p><h1>SME Daily Report</h1><p className="hero-copy">Upload your consolidated MIS dump and budget workbook. Validate the data and prepare your daily reporting pack.</p></div><div className="hero-date"><span>REPORTING DATE</span><strong>{reportDate || "Awaiting upload"}</strong><small>{previousDate ? "Compared with "+previousDate : "Previous-day comparison"}</small></div></section>
    <section className="stats">
      <article className="stat-card"><span>Current portfolio</span><strong>{processed?totalCurrent.toLocaleString("en-IN",{maximumFractionDigits:2}):"—"}</strong><small>From uploaded MIS sheets</small></article>
      <article className="stat-card"><span>Previous portfolio</span><strong>{processed?totalPrevious.toLocaleString("en-IN",{maximumFractionDigits:2}):"—"}</strong><small>Previous reporting day</small></article>
      <article className="stat-card"><span>Daily movement</span><strong className={totalMovement>=0?"positive":"negative"}>{processed?totalMovement.toLocaleString("en-IN",{maximumFractionDigits:2}):"—"}</strong><small>Calculated current less previous</small></article>
      <article className="stat-card"><span>Segments detected</span><strong>{segments.length}/5</strong><small>SESME · MESME · MMSME · DDSL · MF</small></article>
    </section>
    <section className="panel"><div className="section-heading"><div><p className="eyebrow">STEP 01</p><h2>Upload source workbooks</h2><p>Use the consolidated MIS dump you prepare from the segment-wise MIS downloads.</p></div><span className="step-number">01</span></div>
      <div className="upload-grid">
        <label className="upload-card"><div className="upload-icon">↥</div><div><strong>Consolidated MIS Dump</strong><p>One Excel file with segment worksheets: SESME, MESME, MMSME, DDSL and MF.</p><b>{misFile?misFile.name:"Choose MIS workbook"}</b></div><input type="file" accept=".xlsx,.xls,.xlsm" onChange={e=>handleMis(e.target.files?.[0]??null)}/></label>
        <label className="upload-card"><div className="upload-icon budget">▤</div><div><strong>Budget Workbook</strong><p>Separate Excel workbook containing monthly and annual targets.</p><b>{budgetFile?budgetFile.name:"Choose budget workbook"}</b></div><input type="file" accept=".xlsx,.xls,.xlsm" onChange={e=>handleBudget(e.target.files?.[0]??null)}/></label>
      </div>
      {busy&&<div className="inline-note">Reading and validating MIS workbook…</div>}
      {budgetSheets.length>0&&<div className="budget-inspect"><strong>Budget workbook detected</strong>{budgetSheets.map(s=><div key={s.name}><span>{s.name}</span><small>{s.headers.join(" · ")||"No header row detected"}</small></div>)}</div>}
    </section>
    <section className="panel"><div className="section-heading"><div><p className="eyebrow">STEP 02</p><h2>Validation results</h2><p>Critical issues and reconciliation differences are shown before report generation.</p></div><span className="step-number">02</span></div>
      {!processed&&!errors.length&&!warnings.length?<div className="empty-state">Upload the MIS dump to see detected worksheets and validation results.</div>:<div className="checks">
        {errors.map((m,i)=><div className="check error" key={"e"+i}><b>ERROR</b><span>{m}</span></div>)}
        {warnings.map((m,i)=><div className="check warning" key={"w"+i}><b>REVIEW</b><span>{m}</span></div>)}
        {processed&&!errors.length&&!warnings.length&&<div className="check success"><b>READY</b><span>All detected segment worksheets passed the initial structural checks.</span></div>}
      </div>}
    </section>
    <section className="panel"><div className="section-heading"><div><p className="eyebrow">STEP 03</p><h2>Segment-wise MIS summary</h2><p>Movement is recalculated independently from the current and previous totals.</p></div><span className="step-number">03</span></div>
      <div className="table-wrap"><table><thead><tr><th>Segment</th><th>Rows</th><th>Previous day</th><th>Current day</th><th>Calculated movement</th><th>MIS movement</th></tr></thead><tbody>{segments.map(s=><tr key={s.name}><td><strong>{s.name}</strong></td><td>{s.rows.length}</td><td>{s.previous.toLocaleString("en-IN",{maximumFractionDigits:2})}</td><td>{s.current.toLocaleString("en-IN",{maximumFractionDigits:2})}</td><td className={s.calculatedMovement>=0?"positive":"negative"}>{s.calculatedMovement.toLocaleString("en-IN",{maximumFractionDigits:2})}</td><td>{s.misMovement.toLocaleString("en-IN",{maximumFractionDigits:2})}</td></tr>)}</tbody></table></div>
      <div className="actions"><button className="primary" onClick={exportWorkbook} disabled={!processed}>Download processed Excel preview</button><span>Preview only: budget matching and final report template are the next implementation stage.</span></div>
    </section>
    <footer>SME Daily Report Automation · Initial processing milestone · Uploaded workbooks are processed locally in this browser.</footer>
  </main>;
}
