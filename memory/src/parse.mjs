// Conservative parser: unknown formats stay unknown, never invent role or date.
export function parseMarkdown(text){
 const messages=[]; let role="unknown",lines=[],fence=null;
 const flush=()=>{const content=lines.join("\n").trim();if(content)messages.push({role,content});lines=[];};
 for(const line of text.split(/\r?\n/)){
  const marker=line.match(/^\s{0,3}(`{3,}|~{3,})/);
  if(marker){const c=marker[1][0];if(!fence)fence={c,n:marker[1].length};else if(c===fence.c&&marker[1].length>=fence.n&&/^\s*[`~]+\s*$/.test(line))fence=null;lines.push(line);continue;}
  const header=!fence&&line.match(/^\s{0,3}#{1,6}\s+(user|assistant|chatgpt|用户|助手|AI)\s*[:：]?\s*$/i);
  if(header){flush();role=/^(user|用户)$/i.test(header[1])?"user":"assistant";}else lines.push(line);
 }
 flush();return messages;
}
export function splitChunks(text,max=1000,overlap=120){
 if(!Number.isInteger(max)||!Number.isInteger(overlap)||max<=overlap||overlap<0)throw new Error("Invalid chunk size");
 const chars=Array.from(text),out=[];
 for(let i=0;i<chars.length;i+=max-overlap){out.push(chars.slice(i,i+max).join(""));if(i+max>=chars.length)break;}
 return out;
}
// Conservative secret detection is not a guarantee; human review is still required.
export const looksSensitive=s=>/-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}|sb_secret_[A-Za-z0-9_-]{16,})\b/i.test(s);
