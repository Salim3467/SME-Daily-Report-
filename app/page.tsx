"use client";
import { useEffect, useState } from "react";
import { AlertCircle, ArrowUpRight, CheckCircle2, FileSpreadsheet, FileUp, LoaderCircle, ShieldAlert, RefreshCw, LockKeyhole } from "lucide-react";
type Segment={name:string;rows:number;current:number;previous:number;movement:number;mismatch:number};
type Result={status:"complete"|"pending_validation";reportingDate:string|null;previousDate:string|null;segments:Segment[];issues:{level:"error"|"warning"|"info";message:string}[];budget:{fileName:string;effectiveFrom:string;uploadedAt:string;sheets:{name:string;rows:number}[]}};
type BudgetStatus={configured:boolean;active:null|{id:number;fileName:string;effectiveFrom:string;uploadedAt:string;sheets:{name:string;rows:number}[]};versions:{id:number;fileName:string;effectiveFrom:string;uploadedAt:string;active:boolean}[];error?:string};
const expected=["SESME","MESME","MMSME","DDSL","MF"];
const fmt=(n:number)=>new Intl.NumberFormat("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
const amount=(n:number)=>n<0?"("+fmt(Math.abs(n))+")":fmt(n);
export default function Home(){
 const [mis,setMis]=useState<File|null>(null),[budgetFile,setBudgetFile]=useState<File|null>(null),[token,setToken]=useState(""),[effectiveFrom,setEffectiveFrom]=useState(new Date().toISOString().slice(0,10));
 const [budgetStatus,setBudgetStatus]=useState<BudgetStatus|null>(null),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(""),[budgetMessage,setBudgetMessage]=useState(""),[loading,setLoading]=useState(false),[savingBudget,setSavingBudget]=useState(false);
 async function refreshBudget(){try{const r=await fetch("/api/budget",{cache:"no-store"});const d=await r.json();setBudgetStatus(d); }catch{setBudgetStatus({configured:false,active:null,versions:[],error:"Could not check budget storage."});}}
 useEffect(()=>{void refreshBudget();},[]);
 async function saveBudget(){
  if(!budgetFile||!token.trim()){setBudgetMessage("Select a budget workbook and enter the budget administrator token.");return;}
  setSavingBudget(true);setBudgetMessage("");setError("");
  try{const body=new FormData();body.append("budget",budgetFile);body.append("effectiveFrom",effectiveFrom);const r=await fetch("/api/budget",{method:"POST",headers:{"x-budget-admin-token":token},body});const d=await r.json();if(!r.ok)throw new Error(d.error||"Budget could not be saved.");setBudgetMessage("Budget saved as the active version. Previous versions have been retained.");setBudgetFile(null);setToken("");await refreshBudget();}
  catch(e){setBudgetMessage(e instanceof Error?e.message:"Unexpected budget upload error.");}finally{setSavingBudget(false);}
 }
 async function processMIS(){
  if(!mis){setError("Please select the consolidated MIS dump.");return;}
  if(!budgetStatus?.active){setError("There is no active budget. Save the quarterly or annual budget in Budget Management first.");return;}
  setLoading(true);setError("");setResult(null);
  try{const body=new FormData();body.append("mis",mis);const response=await fetch("/api/process",{method:"POST",body});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to process workbook.");setResult(data as Result);}
  catch(e){setError(e instanceof Error?e.message:"Unexpected processing error.");}finally{setLoading(false);}
 }
 return <main className="shell"><aside className="sidebar">
  <div className="brand"><div className="brand-mark">SME</div><div><strong>Daily Report</strong><small>Business Monitoring</small></div></div>
  <div className="nav-label">WORKSPACE</div><a className="nav-item" href="#overview">▦ <span>Dashboard</span></a><a className="nav-item active" href="#uploads"><FileUp size={16}/><span>MIS Upload Centre</span></a><a className="nav-item" href="#budget"><FileSpreadsheet size={16}/><span>Budget Management</span></a><a className="nav-item" href="#validation"><ShieldAlert size={16}/><span>Data Validation</span></a><a className="nav-item" href="#reports">▥ <span>Reports & Exports</span></a>
  <div className="sidebar-note"><strong>Daily workflow</strong><p>Save budget once → Upload daily MIS → Validate → Generate report.</p></div><div className="sidebar-foot">Development workspace<br/>Version 0.3.0</div>
 </aside><section className="content" id="overview">
  <header className="topbar"><div><span className="eyebrow">SME & MF LENDING</span><h1>SME Daily Report</h1><p>Manage the active budget and process daily MIS data</p></div><div className="user-chip"><span className="avatar">RM</span><span><b>Reporting Workspace</b><small>Administrator</small></span></div></header>
  <section className="welcome"><div><span className="eyebrow light">BUDGET VERSIONING · DAILY MIS</span><h2>Your daily report, with one active budget.</h2><p>Upload the quarterly or annual budget when it is issued. The system retains the version and reuses the active budget whenever you process a daily MIS dump.</p></div><div className="welcome-symbol"><ArrowUpRight size={54}/></div></section>
  <section className="budget-panel" id="budget">
   <div className="section-heading"><div><h2>Budget Management</h2><p>Upload a new budget only when the approved budget or its effective period changes.</p></div><span className="date-pill">Version history</span></div>
   <div className="active-budget">
    <div className="active-icon"><FileSpreadsheet size={22}/></div><div className="active-copy"><b>Active budget</b>{budgetStatus?.active?<><span>{budgetStatus.active.fileName}</span><small>Effective from {budgetStatus.active.effectiveFrom} · Uploaded {new Date(budgetStatus.active.uploadedAt).toLocaleString()}</small></>:<span>{budgetStatus?.configured===false?"Persistent database not configured":"No active budget uploaded yet."}</span>}</div>
    <span className={budgetStatus?.active?"result-badge good":"result-badge pending"}>{budgetStatus?.active?"Active":budgetStatus?.configured===false?"Not configured":"Awaiting upload"}</span>
    <button className="icon-button" onClick={()=>void refreshBudget()} aria-label="Refresh budget status"><RefreshCw size={16}/></button>
   </div>
   {budgetStatus?.error&&<div className="issue warning"><AlertCircle size={17}/><span>{budgetStatus.error}</span></div>}
   <div className="budget-upload-grid">
    <label className="upload-card"><span className="upload-icon"><FileSpreadsheet size={22}/></span><b>Upload approved budget workbook</b><small>Excel .xlsx · Up to 10 MB. The newly uploaded version becomes active; earlier versions remain in history.</small><input type="file" accept=".xlsx" onChange={e=>setBudgetFile(e.target.files?.[0]??null)}/><span className="file-choice">{budgetFile?budgetFile.name:"Choose budget workbook"}</span></label>
    <div className="budget-fields"><label>Effective from<input type="date" value={effectiveFrom} onChange={e=>setEffectiveFrom(e.target.value)}/></label><label>Budget administrator token<div className="token-field"><LockKeyhole size={16}/><input type="password" value={token} onChange={e=>setToken(e.target.value)} placeholder="Enter configured upload token" autoComplete="off"/></div></label><button onClick={saveBudget} disabled={savingBudget||!budgetFile||!token.trim()}>{savingBudget?<><LoaderCircle className="spin" size={16}/>Saving budget…</>:<><FileUp size={16}/>Save and activate budget</>}</button></div>
   </div>
   {budgetMessage&&<div className="issue info"><CheckCircle2 size={17}/><span>{budgetMessage}</span></div>}
   <div className="history-heading"><b>Recent budget versions</b><small>Newest first · Previous versions are retained</small></div>
   {budgetStatus?.versions?.length?<div className="version-list">{budgetStatus.versions.map(v=><div className="version-row" key={v.id}><FileSpreadsheet size={16}/><span><b>{v.fileName}</b><small>Effective {v.effectiveFrom} · Uploaded {new Date(v.uploadedAt).toLocaleString()}</small></span>{v.active&&<span className="result-badge good">Active</span>}</div>)}</div>:<p className="empty-history">No saved budget versions yet.</p>}
  </section>
  <div className="section-heading" id="uploads"><div><h2>Daily MIS upload</h2><p>Only the consolidated MIS dump is required for each reporting day.</p></div><span className="date-pill">Excel .xlsx</span></div>
  <div className="upload-grid"><label className="upload-card"><span className="upload-icon"><FileSpreadsheet size={22}/></span><b>Consolidated MIS dump</b><small>One workbook containing SESME, MESME, MMSME, DDSL and MF worksheets.</small><input type="file" accept=".xlsx" onChange={e=>{setMis(e.target.files?.[0]??null);setResult(null);}}/><span className="file-choice">{mis?mis.name:"Choose MIS workbook"}</span></label><div className="daily-budget-card"><b>Budget linked to this report</b>{budgetStatus?.active?<><strong>{budgetStatus.active.fileName}</strong><small>Effective from {budgetStatus.active.effectiveFrom}. This version will be used automatically.</small></>:<><strong>No active budget</strong><small>Save an approved budget above before processing daily MIS.</small></>}</div></div>
  <div className="upload-actions"><button onClick={processMIS} disabled={loading||!mis||!budgetStatus?.active}>{loading?<><LoaderCircle className="spin" size={16}/>Processing MIS…</>:<><FileUp size={16}/>Process daily MIS</>}</button><span>Daily processing uses the saved active budget; no budget re-upload is needed.</span></div>
  {error&&<div className="alert error"><AlertCircle size={18}/><span>{error}</span></div>}
  {result&&<section className="results" id="validation"><div className="result-heading"><div><span className="eyebrow">PROCESSING RESULT</span><h2>Workbook validation</h2><p>MIS: {mis?.name} · Active budget: {result.budget.fileName}</p></div><span className={result.status==="complete"?"result-badge good":"result-badge pending"}>{result.status==="complete"?"Validated":"Pending validation"}</span></div>
   <div className="result-kpis"><article><small>Current reporting date</small><b>{result.reportingDate??"Not detected"}</b></article><article><small>Previous reporting date</small><b>{result.previousDate??"Not detected"}</b></article><article><small>Segments found</small><b>{result.segments.length} / 5</b></article><article><small>Budget effective from</small><b>{result.budget.effectiveFrom}</b></article></div>
   <h3 className="table-title">Segment summary <small>Amounts in NPR million; negative MIS balances are presented as positive portfolio balances.</small></h3>
   <div className="table-wrap"><table><thead><tr><th>Segment</th><th>Records</th><th>Previous day</th><th>Current day</th><th>Daily movement</th><th>MIS variance</th></tr></thead><tbody>{expected.map(name=>{const s=result.segments.find(x=>x.name===name);return <tr key={name}><td><b>{name}</b></td><td>{s?.rows??"—"}</td><td>{s?amount(s.previous):"—"}</td><td>{s?amount(s.current):"—"}</td><td>{s?amount(s.movement):"—"}</td><td>{s?amount(s.mismatch):"—"}</td></tr>;})}</tbody></table></div>
   <h3 className="table-title">Validation findings</h3><div className="issue-list">{result.issues.map((issue,i)=><div className={"issue "+issue.level} key={i}>{issue.level==="error"?<AlertCircle size={17}/>:issue.level==="warning"?<ShieldAlert size={17}/>:<CheckCircle2 size={17}/>}<span>{issue.message}</span></div>)}</div>
  </section>}
  <section className="section-heading" id="reports"><div><h2>Next reporting modules</h2><p>Budget calculations, SOL mapping and management report generation are the next milestones.</p></div></section>
  <div className="module-grid"><article className="module"><div className="module-icon">01</div><div><h3>Segment worksheet detection</h3><p>Recognises the five expected MIS sheets and flags any missing segment.</p><small>Included in this release</small></div></article><article className="module"><div className="module-icon">02</div><div><h3>Daily balance reconciliation</h3><p>Calculates current less previous day and compares the result with MIS DIFFERENCE.</p><small>Included in this release</small></div></article></div>
  <footer>SME Daily Report · Development release · Do not upload live customer-level banking data until authentication, access controls and secure storage are fully implemented.</footer>
 </section></main>;
}
