// Preserve original bytes separately. Parse known export metadata conservatively.
export function parseArchive(input){
 const text=input.replace(/^\uFEFF/,"");
 let body=text, metadata={};
 const front=text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
 if(front){
  for(const line of front[1].split(/\r?\n/)){
   const m=line.match(/^(title|id|create_time|update_time):\s*(.*?)\s*$/);
   if(!m)continue;
   let v=m[2];if(v.startsWith('"')){try{v=JSON.parse(v)}catch{continue}}
   if(typeof v!=="string")continue;
   if(m[1].endsWith("_time")&&(!/^\d{4}-\d{2}-\d{2}T/.test(v)||!Number.isFinite(Date.parse(v))))continue;
   metadata[m[1]]=v;
  }
  if(metadata.id&&metadata.create_time){body=text.slice(front[0].length).replace(/^\s*# [^\r\n]+\r?\n/,"");}
  else metadata={};
 }
 const messages=[];let role="unknown",lines=[],fence=null;
 const flush=()=>{
  const content=lines.join("\n").trim();lines=[];
  if(!content)return;
  let kind="dialogue",r=role;
  if(role==="assistant"){
   const block=content.match(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*$/i);
   if(block){try{const v=JSON.parse(block[1]);if(v&&typeof v==="object"&&!Array.isArray(v)&&typeof v.query==="string"){kind="possible_tool_trace";r="unknown"}}catch{}}
  }
  messages.push({role:r,content,kind});
 };
 for(const line of body.split(/\r?\n/)){
  const marker=line.match(/^\s{0,3}(`{3,}|~{3,})/);
  if(marker){const c=marker[1][0];if(!fence)fence={c,n:marker[1].length};else if(c===fence.c&&marker[1].length>=fence.n&&/^\s*[`~]+\s*$/.test(line))fence=null;lines.push(line);continue;}
  const header=!fence&&line.match(/^\s{0,3}#{1,6}\s+(user|assistant|chatgpt|用户|助手|AI)\s*[:：]?\s*$/i);
  if(header){flush();role=/^(user|用户)$/i.test(header[1])?"user":"assistant";}else lines.push(line);
 }
 flush();return {metadata,messages};
}
export function parseMarkdown(text){return parseArchive(text).messages.map(({role,content})=>({role,content}));}
export function searchableText(content){
 return content.replace(/<MemoryCite\s*\/>/g,"[historical memory reference]")
  .replace(/<Cite\b[^\n]*?\/>/g,"[external source reference]")
  .replace(/\[Image:\s*[^\]\r\n]+\]/g,"[image attachment not included]")
  .replace(/<AsyncImage\b[^\n]*?\/>/g,"[image reference]");
}
export function splitChunks(text,max=1000,overlap=120){
 if(!Number.isInteger(max)||!Number.isInteger(overlap)||max<=overlap||overlap<0)throw new Error("Invalid chunk size");
 const chars=Array.from(text),out=[];
 for(let i=0;i<chars.length;i+=max-overlap){out.push(chars.slice(i,i+max).join(""));if(i+max>=chars.length)break;}
 return out;
}
// Conservative secret detection is not a guarantee; human review is still required.
export const looksSensitive=s=>/-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}|sb_secret_[A-Za-z0-9_-]{16,})\b/i.test(s);
