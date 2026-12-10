"use client";
import { useState } from "react";
import { AlertCircle, ArrowUpRight, CheckCircle2, FileSpreadsheet, FileUp, LoaderCircle, ShieldAlert } from "lucide-react";
type Segment={name:string;rows:number;current:number;previous:number;movement:number;mismatch:number};
type Result={status:"complete"|"pending_validation";reportingDate:string|null;previousDate:string|null;segments:Segment[];issues:{level:"error"|"warning"|"info";message:string}[];budget:{fileName:string;sheets:{name:string;rows:number}[]}};
const expected=["SESME","MESME","MMSME","DDSL","MF"];
const fmt=(n:number)=>new Intl.NumberFormat("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
const amount=(n:number)=>n<0?"("+fmt(Math.abs(n))+")":fmt(n);
export default function Home(){
 const [mis,setMis]=useState<File|null>(null),[budget,setBudget]=useState<File|null>(null),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 async function processFiles(){
  if(!mis||!budget){setError("Please select both the consolidated MIS dump and the budget workbook.");return;}
  setLoading(true);setError("");setResult(null);
  try{const body=new FormData();body.append("mis",mis);body.append("budget",budget);const response=await fetch("/api/process",{method:"POST",body});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to process workbooks.");setResult(data as Result);}
  catch(e){setError(e instanceof Error?e.message:"Unexpected processing error.");}finally{setLoading(false);}
 }
 return <main className="shell"><aside className="sidebar">
  <div className="brand"><div className="brand-mark">SME</div><div><strong>Daily Report</strong><small>Business Monitoring</small></div></div>
  <div className="nav-label">WORKSPACE</div><a className="nav-item" href="#overview">▦ <span>Dashboard</span></a><a className="nav-item active" href="#uploads"><FileUp size={16}/><span>MIS Upload Centre</span></a><a className="nav-item" href="#budget"><FileSpreadsheet size={16}/><span>Budget Management</span></a><a className="nav-item" href="#validation"><ShieldAlert size={16}/><span>Data Validation</span></a><a className="nav-item" href="#reports">▥ <span>Reports & Exports</span></a>
  <div className="sidebar-note"><strong>Daily workflow</strong><p>Upload MIS dump → Upload budget → Validate → Generate report.</p></div><div className="sidebar-foot">Development workspace<br/>Version 0.2.0</div>
 </aside><section className="content" id="overview">
  <header className="topbar"><div><span className="eyebrow">SME & MF LENDING</span><h1>SME Daily Report</h1><p>Upload and validate daily MIS and budget workbooks</p></div><div className="user-chip"><span className="avatar">RM</span><span><b>Reporting Workspace</b><small>Administrator</small></span></div></header>
  <section className="welcome"><div><span className="eyebrow light">FIRST RELEASE · DATA INTAKE</span><h2>Start your daily reporting.</h2><p>Upload the consolidated MIS dump and the separate budget workbook. The system reads segment sheets, calculates daily movements and identifies data-quality issues.</p></div><div className="welcome-symbol"><ArrowUpRight size={54}/></div></section>
  <div className="section-heading" id="uploads"><div><h2>Upload workbooks</h2><p>Both Excel files are required for this processing run.</p></div><span className="date-pill">Excel .xlsx</span></div>
  <div className="upload-grid">
   <label className="upload-card"><span className="upload-icon"><FileSpreadsheet size={22}/></span><b>1. Consolidated MIS dump</b><small>One workbook containing SESME, MESME, MMSME, DDSL and MF worksheets.</small><input type="file" accept=".xlsx" onChange={e=>{setMis(e.target.files?.[0]??null);setResult(null);}}/><span className="file-choice">{mis?mis.name:"Choose MIS workbook"}</span></label>
   <label className="upload-card" id="budget"><span className="upload-icon"><FileSpreadsheet size={22}/></span><b>2. Budget workbook</b><small>Separate workbook containing monthly and annual budget sheets.</small><input type="file" accept=".xlsx" onChange={e=>{setBudget(e.target.files?.[0]??null);setResult(null);}}/><span className="file-choice">{budget?budget.name:"Choose budget workbook"}</span></label>
  </div>
  <div className="upload-actions"><button onClick={processFiles} disabled={loading||!mis||!budget}>{loading?<><LoaderCircle className="spin" size={16}/>Processing workbooks…</>:<><FileUp size={16}/>Process and validate</>}</button><span>Files are processed in memory and are not saved by this first release.</span></div>
  {error&&<div className="alert error"><AlertCircle size={18}/><span>{error}</span></div>}
  {result&&<section className="results" id="validation">
   <div className="result-heading"><div><span className="eyebrow">PROCESSING RESULT</span><h2>Workbook validation</h2><p>MIS: {mis?.name} · Budget: {result.budget.fileName}</p></div><span className={result.status==="complete"?"result-badge good":"result-badge pending"}>{result.status==="complete"?"Validated":"Pending validation"}</span></div>
   <div className="result-kpis"><article><small>Current reporting date</small><b>{result.reportingDate??"Not detected"}</b></article><article><small>Previous reporting date</small><b>{result.previousDate??"Not detected"}</b></article><article><small>Segments found</small><b>{result.segments.length} / 5</b></article><article><small>Budget worksheets</small><b>{result.budget.sheets.length}</b></article></div>
   <h3 className="table-title">Segment summary <small>Amounts in NPR million; negative MIS balances are presented as positive portfolio balances.</small></h3>
   <div className="table-wrap"><table><thead><tr><th>Segment</th><th>Records</th><th>Previous day</th><th>Current day</th><th>Daily movement</th><th>MIS variance</th></tr></thead><tbody>{expected.map(name=>{const s=result.segments.find(x=>x.name===name);return <tr key={name}><td><b>{name}</b></td><td>{s?.rows??"—"}</td><td>{s?amount(s.previous):"—"}</td><td>{s?amount(s.current):"—"}</td><td>{s?amount(s.movement):"—"}</td><td>{s?amount(s.mismatch):"—"}</td></tr>;})}</tbody></table></div>
   <h3 className="table-title">Validation findings</h3><div className="issue-list">{result.issues.map((issue,i)=><div className={"issue "+issue.level} key={i}>{issue.level==="error"?<AlertCircle size={17}/>:issue.level==="warning"?<ShieldAlert size={17}/>:<CheckCircle2 size={17}/>}<span>{issue.message}</span></div>)}</div>
   <div className="budget-note"><b>Budget workbook detected</b><p>{result.budget.sheets.map(s=>s.name+" ("+s.rows+" rows)").join(" · ")||"No populated worksheets detected."}</p><small>Budget field mapping and achievement calculations are the next step; this run confirms the workbook can be read.</small></div>
  </section>}
  <section className="section-heading" id="reports"><div><h2>What this first release validates</h2><p>Branch and cluster reports follow after SOL mapping and budget layouts are connected.</p></div></section>
  <div className="module-grid"><article className="module"><div className="module-icon">01</div><div><h3>Segment worksheet detection</h3><p>Recognises the five expected MIS sheets and flags any missing segment.</p><small>Included in this release</small></div></article><article className="module"><div className="module-icon">02</div><div><h3>Daily balance reconciliation</h3><p>Calculates current less previous day and compares the result with MIS DIFFERENCE.</p><small>Included in this release</small></div></article></div>
  <footer>SME Daily Report · Development release · Do not upload live customer-level banking data until access controls and secure storage are implemented.</footer>
 </section></main>;
}