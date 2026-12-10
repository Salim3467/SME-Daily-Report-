import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
export const runtime="nodejs";
export const maxDuration=30;
const EXPECTED=["SESME","MESME","MMSME","DDSL","MF"] as const;
type Issue={level:"error"|"warning"|"info";message:string};
function clean(v:unknown):string{
 if(v===null||v===undefined)return "";
 if(typeof v==="object"&&v&&"text" in v)return String((v as {text:unknown}).text??"");
 if(typeof v==="object"&&v&&"result" in v)return String((v as {result:unknown}).result??"");
 return String(v).trim();
}
function num(v:unknown):number{if(typeof v==="number")return Number.isFinite(v)?v:0;const n=Number(clean(v).replace(/,/g,""));return Number.isFinite(n)?n:0;}
function date(v:unknown):string|null{
 if(v instanceof Date&&!Number.isNaN(v.getTime()))return v.toISOString().slice(0,10);
 const s=clean(v);if(!s)return null;if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);
 const d=new Date(s);return Number.isNaN(d.getTime())?null:d.toISOString().slice(0,10);
}
function header(v:unknown):string{return clean(v).toUpperCase().replace(/[^A-Z0-9]/g,"");}
async function workbook(file:File){const w=new ExcelJS.Workbook();await w.xlsx.load(Buffer.from(await file.arrayBuffer()));return w;}
function rows(sheet:ExcelJS.Worksheet):unknown[][]{const result:unknown[][]=[];sheet.eachRow({includeEmpty:false},r=>result.push(r.values.slice(1) as unknown[]));return result;}
export async function POST(request:Request){
 try{
  const form=await request.formData(),mis=form.get("mis"),budget=form.get("budget");
  if(!(mis instanceof File)||!(budget instanceof File))return NextResponse.json({error:"Both the consolidated MIS dump and budget workbook are required."},{status:400});
  for(const f of [mis,budget]){if(!/\.xlsx$/i.test(f.name))return NextResponse.json({error:f.name+" must be an .xlsx workbook."},{status:400});if(f.size>25*1024*1024)return NextResponse.json({error:f.name+" exceeds the 25 MB upload limit."},{status:413});}
  const [misBook,budgetBook]=await Promise.all([workbook(mis),workbook(budget)]);
  const issues:Issue[]=[],map=new Map<string,ExcelJS.Worksheet>();
  misBook.worksheets.forEach(s=>map.set(s.name.trim().toUpperCase().replace(/[^A-Z0-9]/g,""),s));
  const segments:{name:string;rows:number;current:number;previous:number;movement:number;mismatch:number}[]=[];
  const currentDates=new Set<string>(),previousDates=new Set<string>();
  for(const name of EXPECTED){
   const sheet=map.get(name);
   if(!sheet){issues.push({level:"error",message:"Required segment worksheet "+name+" is missing from the MIS workbook."});continue;}
   const grid=rows(sheet),h=grid.findIndex(r=>r.some(c=>header(c)==="SOLID")&&r.some(c=>header(c)==="TOTAL"));
   if(h<0){issues.push({level:"error",message:name+": could not locate the required header row."});continue;}
   const heads=grid[h].map(header),idx=(k:string)=>heads.indexOf(k);
   const missing=["TODAY","SOLID","TOTAL","PREVDAY","PREVDAYTOTAL"].filter(k=>idx(k)<0);
   if(missing.length){issues.push({level:"error",message:name+": missing required columns "+missing.join(", ")+ "."});continue;}
   const records=grid.slice(h+1).filter(r=>r.some(c=>clean(c)!==""));
   let curr=0,prev=0,reported=0,invalid=0;const sols=new Set<string>(),dups=new Set<string>();
   for(const r of records){
    const sol=clean(r[idx("SOLID")]),today=date(r[idx("TODAY")]),yesterday=date(r[idx("PREVDAY")]);
    const rawA=clean(r[idx("TOTAL")]),rawB=clean(r[idx("PREVDAYTOTAL")]),a=Number(rawA.replace(/,/g,"")),b=Number(rawB.replace(/,/g,""));
    if(!sol||!today||!yesterday||!rawA||!rawB||!Number.isFinite(a)||!Number.isFinite(b)){invalid++;continue;}
    if(sols.has(sol))dups.add(sol);sols.add(sol);currentDates.add(today);previousDates.add(yesterday);curr+=a;prev+=b;
    if(idx("DIFFERENCE")>=0)reported+=num(r[idx("DIFFERENCE")]);
   }
   if(!records.length)issues.push({level:"error",message:name+": worksheet has no data rows."});
   if(invalid)issues.push({level:"warning",message:name+": "+invalid+" row(s) skipped due to missing or invalid SOL/date/balance values."});
   if(dups.size)issues.push({level:"error",message:name+": duplicate SOL_ID values found: "+[...dups].slice(0,8).join(", ")+(dups.size>8?", …":"")+"."});
   const movement=curr-prev,mismatch=reported-movement;
   if(Math.abs(mismatch)>10000)issues.push({level:"warning",message:name+": MIS DIFFERENCE total differs from calculated current-minus-previous by NPR "+Math.abs(mismatch).toLocaleString("en-IN",{maximumFractionDigits:2})+"."});
   segments.push({name,rows:records.length,current:-curr/1e6,previous:-prev/1e6,movement:-movement/1e6,mismatch:-mismatch/1e6});
  }
  if(currentDates.size>1)issues.push({level:"error",message:"Multiple current reporting dates found: "+[...currentDates].sort().join(", ")+"."});
  if(previousDates.size>1)issues.push({level:"error",message:"Multiple previous reporting dates found: "+[...previousDates].sort().join(", ")+"."});
  if(currentDates.size===1&&previousDates.size===1){const c=[...currentDates][0],p=[...previousDates][0],d=new Date(c+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-1);if(d.toISOString().slice(0,10)!==p)issues.push({level:"warning",message:"Previous date "+p+" is not the calendar day immediately before current date "+c+"."});}
  const budgetSheets=budgetBook.worksheets.map(s=>({name:s.name,rows:Math.max(0,s.rowCount-1)}));
  if(!budgetSheets.length)issues.push({level:"error",message:"Budget workbook contains no worksheets."});
  else issues.push({level:"info",message:"Budget workbook opened successfully. Budget field mapping and achievement calculations are the next development step."});
  return NextResponse.json({status:issues.some(i=>i.level==="error")?"pending_validation":"complete",reportingDate:currentDates.size===1?[...currentDates][0]:null,previousDate:previousDates.size===1?[...previousDates][0]:null,segments,issues,budget:{fileName:budget.name,sheets:budgetSheets}});
 }catch(e){const message=e instanceof Error?e.message:"Unknown workbook processing error.";return NextResponse.json({error:"Unable to read the uploaded workbook: "+message},{status:422});}
}