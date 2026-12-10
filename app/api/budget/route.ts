import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import ExcelJS from "exceljs";
export const runtime = "nodejs";
export const maxDuration = 30;
function db(){const url=process.env.DATABASE_URL;if(!url)throw new Error("Persistent budget storage is not configured. Add DATABASE_URL for the Neon PostgreSQL database in the deployment environment.");return neon(url);}
async function ensureSchema(sql:ReturnType<typeof neon>){await sql`CREATE TABLE IF NOT EXISTS sme_budget_versions (id BIGSERIAL PRIMARY KEY, file_name TEXT NOT NULL, effective_from DATE NOT NULL, uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), is_active BOOLEAN NOT NULL DEFAULT FALSE, workbook_base64 TEXT NOT NULL, sheet_summary JSONB NOT NULL)`;await sql`CREATE UNIQUE INDEX IF NOT EXISTS sme_budget_one_active_idx ON sme_budget_versions (is_active) WHERE is_active = TRUE`;}
export async function GET(){
 try{const sql=db();await ensureSchema(sql);const rows=await sql`SELECT id,file_name,effective_from,uploaded_at,is_active,sheet_summary FROM sme_budget_versions ORDER BY uploaded_at DESC LIMIT 10`;const versions=rows.map((r:any)=>({id:Number(r.id),fileName:r.file_name,effectiveFrom:String(r.effective_from).slice(0,10),uploadedAt:new Date(r.uploaded_at).toISOString(),active:Boolean(r.is_active)}));const active=rows.find((r:any)=>r.is_active);return NextResponse.json({configured:true,active:active?{id:Number(active.id),fileName:active.file_name,effectiveFrom:String(active.effective_from).slice(0,10),uploadedAt:new Date(active.uploaded_at).toISOString(),sheets:active.sheet_summary}:null,versions});}
 catch(e){return NextResponse.json({configured:false,active:null,versions:[],error:e instanceof Error?e.message:"Unable to read budget storage."},{status:503});}
}
export async function POST(request:Request){
 try{
  const expected=process.env.BUDGET_ADMIN_TOKEN;if(!expected||expected.length<24)return NextResponse.json({error:"Budget upload protection is not configured. Set BUDGET_ADMIN_TOKEN to a random secret of at least 24 characters."},{status:503});
  if(request.headers.get("x-budget-admin-token")!==expected)return NextResponse.json({error:"The budget administrator token is incorrect."},{status:401});
  const form=await request.formData(),file=form.get("budget"),effectiveFrom=String(form.get("effectiveFrom")||"");
  if(!(file instanceof File))return NextResponse.json({error:"Choose an .xlsx budget workbook."},{status:400});
  if(!/\.xlsx$/i.test(file.name))return NextResponse.json({error:"Budget file must be an .xlsx workbook."},{status:400});
  if(file.size===0||file.size>10*1024*1024)return NextResponse.json({error:"Budget workbook must be between 1 byte and 10 MB."},{status:413});
  if(!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)||Number.isNaN(Date.parse(effectiveFrom+"T00:00:00Z")))return NextResponse.json({error:"Enter a valid budget effective date."},{status:400});
  const bytes=Buffer.from(await file.arrayBuffer()),book=new ExcelJS.Workbook();await book.xlsx.load(bytes);
  const sheets=book.worksheets.map(s=>({name:s.name,rows:Math.max(0,s.rowCount-1)}));
  if(!sheets.length)return NextResponse.json({error:"The budget workbook has no worksheets."},{status:400});
  const sql=db();await ensureSchema(sql);
  const transaction=await sql.transaction([sql`UPDATE sme_budget_versions SET is_active = FALSE WHERE is_active = TRUE`,sql`INSERT INTO sme_budget_versions (file_name,effective_from,is_active,workbook_base64,sheet_summary) VALUES (${file.name},${effectiveFrom},TRUE,${bytes.toString("base64")},${JSON.stringify(sheets)}::jsonb) RETURNING id`]);
  const inserted=transaction[1] as {id:number|string}[];
  return NextResponse.json({success:true,id:Number(inserted[0].id),fileName:file.name,effectiveFrom,sheets});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Unable to save budget workbook."},{status:422});}
}
