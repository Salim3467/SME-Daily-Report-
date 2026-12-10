const segments = ["SESME", "MESME", "MMSME", "DDSL", "MF"];
const modules = [
  { title: "MIS Upload Centre", description: "Upload the consolidated daily MIS dump.", status: "Ready for build", icon: "↑" },
  { title: "Budget Management", description: "Upload monthly and annual budget workbook.", status: "Ready for build", icon: "▤" },
  { title: "Data Validation", description: "Check dates, SOL mapping, duplicates and reconciliation.", status: "Planned", icon: "✓" },
  { title: "Reports & Exports", description: "Generate branch, cluster, segment and overall reports.", status: "Planned", icon: "▥" }
];

export default function Home() {
  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">SME</div><div><strong>Daily Report</strong><small>Business Monitoring</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <a className="nav-item active" href="#overview">▦ <span>Dashboard</span></a>
      <a className="nav-item" href="#uploads">↑ <span>MIS Upload Centre</span></a>
      <a className="nav-item" href="#budget">▤ <span>Budget Management</span></a>
      <a className="nav-item" href="#validation">✓ <span>Data Validation</span></a>
      <a className="nav-item" href="#reports">▥ <span>Reports & Exports</span></a>
      <div className="sidebar-note"><strong>Daily workflow</strong><p>Upload MIS dump → Upload budget → Validate → Generate report.</p></div>
      <div className="sidebar-foot">Development workspace<br/>Version 0.1.0</div>
    </aside>
    <section className="content" id="overview">
      <header className="topbar"><div><span className="eyebrow">SME & MF LENDING</span><h1>Risk & Portfolio Overview</h1><p>Daily business monitoring and reporting workspace</p></div><div className="user-chip"><span className="avatar">RM</span><span><b>Reporting Workspace</b><small>Administrator</small></span></div></header>
      <section className="welcome"><div><span className="eyebrow light">DAILY REPORTING</span><h2>Good day, Team.</h2><p>Your consolidated SME performance report will appear here after the MIS and budget files are processed.</p></div><div className="welcome-symbol">↗</div></section>
      <div className="section-heading"><div><h2>Portfolio snapshot</h2><p>Figures will populate after the first successful data processing run.</p></div><span className="date-pill">Reporting date: Not selected</span></div>
      <div className="kpi-grid">{[{label:"Current portfolio",value:"—",note:"Awaiting MIS upload"},{label:"Daily movement",value:"—",note:"Current day vs previous day"},{label:"YTD growth",value:"—",note:"From Ashad end"},{label:"Budget achievement",value:"—",note:"Monthly and annual"}].map(k=><article className="kpi" key={k.label}><span>{k.label}</span><strong>{k.value}</strong><small>{k.note}</small></article>)}</div>
      <div className="section-heading"><div><h2>Reporting segments</h2><p>Five expected MIS segments in the consolidated dump.</p></div><span className="status-pill">0 / 5 processed</span></div>
      <div className="segment-grid">{segments.map((s,i)=><article className="segment" key={s}><div className="segment-icon">{String(i+1).padStart(2,"0")}</div><div><b>{s}</b><small>Awaiting data</small></div><span className="dot"></span></article>)}</div>
      <div className="section-heading" id="uploads"><div><h2>System modules</h2><p>Core capabilities planned for the first release.</p></div></div>
      <div className="module-grid">{modules.map(m=><article className="module" key={m.title}><div className="module-icon">{m.icon}</div><div><h3>{m.title}</h3><p>{m.description}</p><small>{m.status}</small></div></article>)}</div>
      <footer>SME Daily Report · Initial application scaffold · No banking data is stored in this preview.</footer>
    </section>
  </main>;
}
