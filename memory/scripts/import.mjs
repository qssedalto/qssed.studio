import {readdir,readFile,realpath,stat} from "node:fs/promises";
import {resolve,relative,extname,basename} from "node:path";
import {createHash} from "node:crypto";
import {parseArchive,searchableText,splitChunks,looksSensitive} from "../src/parse.mjs";
const args=process.argv.slice(2),rootArg=args[0],apply=args.includes("--apply"),cloud=args.includes("--cloud-embeddings");
if(!rootArg||rootArg.startsWith("--")){console.error("Usage: node scripts/import.mjs /external/archive [--apply] [--cloud-embeddings]");process.exit(2);}
const root=await realpath(rootArg),repo=await realpath(new URL("../../",import.meta.url));
if(root===repo||root.startsWith(repo+"/"))throw new Error("Archive must be outside the public repository");
const owner=process.env.MEMORY_OWNER_ID,dsn=process.env.MEMORY_IMPORT_DSN;
if(apply&&(!owner||!dsn))throw new Error("Missing importer configuration");
if(cloud&&(!apply||!process.env.CF_ACCOUNT_ID||!process.env.CF_AI_TOKEN))throw new Error("Cloud embeddings require explicit apply and credentials");
async function* walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){
 if(e.name.startsWith(".")||e.name==="__MACOSX"||e.isSymbolicLink())continue;
 const p=resolve(dir,e.name);if(e.isDirectory())yield* walk(p);
 else if(e.isFile()&&[".md",".markdown"].includes(extname(e.name).toLowerCase()))yield p;
}}
async function embed(texts){
 if(!cloud)return texts.map(()=>null);
 const r=await fetch("https://api.cloudflare.com/client/v4/accounts/"+encodeURIComponent(process.env.CF_ACCOUNT_ID)+"/ai/run/@cf/baai/bge-m3",{
 method:"POST",redirect:"error",headers:{"Authorization":"Bearer "+process.env.CF_AI_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({text:texts})});
 if(!r.ok)throw new Error("Embedding request failed");
 const vectors=(await r.json()).result?.data;
 if(!Array.isArray(vectors)||vectors.length!==texts.length||vectors.some(v=>!Array.isArray(v)||v.length!==1024||!v.every(Number.isFinite)))throw new Error("Embedding shape mismatch");
 return vectors.map(v=>JSON.stringify(v));
}
let db,files=0,messages=0,skipped=0;
if(apply){const {default:pg}=await import("pg");db=new pg.Client({connectionString:dsn});await db.connect();}
try{
 for await(const path of walk(root)){
  if((await stat(path)).size>20*1024*1024){skipped++;continue;}
  const raw=await readFile(path),text=raw.toString("utf8");
  if(text.includes("\uFFFD")||looksSensitive(text)){skipped++;continue;}
  const {metadata,messages:parsed}=parseArchive(text);
  files++;messages+=parsed.length;if(!apply)continue;
  const hash=createHash("sha256").update(raw).digest("hex");
  await db.query("begin");
  try{
   await db.query("select set_config('memory.owner_id',$1,true)",[owner]);
   const a=await db.query("insert into memory.archives(owner_id,filename,sha256,raw_bytes,source_kind) values($1,$2,$3,$4,'markdown') on conflict(owner_id,sha256) do nothing returning id",[owner,relative(root,path),hash,raw]);
   if(!a.rowCount){await db.query("rollback");continue;}
   const c=await db.query("insert into memory.conversations(owner_id,archive_id,title,started_at,source_id,source_updated_at) values($1,$2,$3,$4,$5,$6) returning id",[owner,a.rows[0].id,metadata.title||basename(path),metadata.create_time||null,metadata.id||null,metadata.update_time||null]);
   for(const [i,m] of parsed.entries()){
    const msg=await db.query("insert into memory.messages(owner_id,conversation_id,sequence_no,role,content) values($1,$2,$3,$4,$5) returning id",[owner,c.rows[0].id,i,m.role,m.content]);
    // Ambiguous messages are preserved, not indexed until a parser is reviewed.
    if(m.role==="unknown")continue;
    const chunks=splitChunks(searchableText(m.content));
    for(let j=0;j<chunks.length;j+=16){
     const batch=chunks.slice(j,j+16),vectors=await embed(batch);
     for(let k=0;k<batch.length;k++)await db.query("insert into memory.chunks(owner_id,message_id,chunk_no,content,embedding,embedding_model) values($1,$2,$3,$4,$5,$6)",[owner,msg.rows[0].id,j+k,batch[k],vectors[k],cloud?"@cf/baai/bge-m3":null]);
    }
   }
   await db.query("commit");
  }catch{await db.query("rollback");throw new Error("Import transaction failed; no private details logged");}
 }
 console.log(JSON.stringify({mode:apply?"apply":"dry-run",files,messages,skipped}));
}catch{console.error("Import failed; inspect configuration privately.");process.exitCode=1;}
finally{if(db)await db.end();}
