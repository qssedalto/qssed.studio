import test from "node:test";
import assert from "node:assert/strict";
import {parseArchive,searchableText,parseMarkdown,splitChunks,looksSensitive} from "../src/parse.mjs";
import {acceptedToken,authenticate} from "../src/auth.mjs";
test("parser preserves roles and fenced headings",()=>{
 const text="intro\n## User\nHello\n## Assistant\nAnswer\n```md\n## User\n```";
 const messages=parseMarkdown(text);assert.deepEqual(messages.map(x=>x.role),["unknown","user","assistant"]);
 assert.ok(messages[2].content.includes("## User"));
});
test("Unicode chunking",()=>assert.deepEqual(splitChunks("甲乙😀丁戊",3,1),["甲乙😀","😀丁戊"]));
test("secret-like content flagged",()=>assert.ok(looksSensitive("-----BEGIN PRIVATE KEY-----")));
const env={ISSUER:"https://issuer.example",RESOURCE_URL:"https://memory.example/mcp",OAUTH_CLIENT_ID:"test",MEMORY_OWNER_ID:"11111111-1111-1111-1111-111111111111"};
const token={active:true,iss:env.ISSUER,aud:env.RESOURCE_URL,client_id:"test",sub:env.MEMORY_OWNER_ID,scope:"memory:read",exp:200};
test("accept only correct issuer, audience, owner, client, scope and expiry",()=>{
 assert.ok(acceptedToken(token,env,100));
 for(const [k,v] of Object.entries({active:false,iss:"wrong",aud:"wrong",client_id:"wrong",sub:"wrong",scope:"profile.read",exp:90}))assert.equal(acceptedToken({...token,[k]:v},env,100),false,k);
 assert.equal(acceptedToken({...token,aud:undefined},env,100),false);
});
test("disabled server never calls auth service",async()=>{
 assert.equal(await authenticate(new Request("https://memory.example/mcp"),env,()=>{throw Error("must not call")}),null);
});

test("export metadata and possible trace separation",()=>{
 const sample=['---','title: "Synthetic conversation"','id: example-id','create_time: 2025-01-01T00:00:00Z','update_time: 2025-01-01T00:01:00Z','---','# Synthetic conversation','## User','Hello','## Assistant','```','{"query":"example"}','```','## Assistant','Reply <MemoryCite />'].join('\n');
 const parsed=parseArchive(sample);
 assert.equal(parsed.metadata.title,"Synthetic conversation");
 assert.equal(parsed.metadata.id,"example-id");
 assert.deepEqual(parsed.messages.map(x=>x.role),["user","unknown","assistant"]);
 assert.equal(parsed.messages[1].kind,"possible_tool_trace");
 assert.ok(searchableText(parsed.messages[2].content).includes("[historical memory reference]"));
 assert.equal(searchableText("[Image: example-id]"),"[image attachment not included]");
});
