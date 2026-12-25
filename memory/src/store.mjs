import pg from "pg";
const MODEL="@cf/baai/bge-m3";
export async function withOwner(env, owner, action) {
  const client = new pg.Client({connectionString:env.MEMORY_DB.connectionString, connectionTimeoutMillis:5000, query_timeout:10000});
  try {
    await client.connect();
    await client.query("begin read only");
    await client.query("select set_config('memory.owner_id',$1,true), set_config('statement_timeout','8000',true)",[owner]);
    const result=await action(client);
    await client.query("commit");
    return result;
  } catch(e) { try{await client.query("rollback")}catch{} throw e; }
  finally { await client.end().catch(()=>{}); }
}
export async function search(env,owner,query,limit=8) {
  let vector=null;
  if(env.ALLOW_CLOUD_EMBEDDINGS==="true" && env.AI){
    const v=(await env.AI.run(MODEL,{text:[query]})).data?.[0];
    if(!Array.isArray(v)||v.length!==1024||!v.every(Number.isFinite)) throw new Error("Embedding mismatch");
    vector=JSON.stringify(v);
  }
  return withOwner(env,owner,async c=>{
    const {rows}=await c.query(`
      with lexical as (
        select id,row_number() over(order by length(content),id) r from memory.chunks
        where owner_id=$1 and strpos(lower(content),lower($2))>0
        order by length(content),id limit 40
      ), nearest as (
        select id,row_number() over(order by embedding OPERATOR(extensions.<=>) $3::extensions.vector) r
        from memory.chunks where owner_id=$1 and embedding_model=$4 and $3::text is not null
        order by embedding OPERATOR(extensions.<=>) $3::extensions.vector limit 40
      ), ranked as (
        select id,sum(score) score from (
          select id,1.0/(60+r) score from lexical union all
          select id,1.0/(60+r) score from nearest
        ) s group by id
      ) select ch.id::text, cv.title, left(ch.content,1000) snippet, m.role,
        'memory://chunk/'||ch.id::text url
      from ranked r join memory.chunks ch on ch.id=r.id
      join memory.messages m on (m.owner_id,m.id)=(ch.owner_id,ch.message_id)
      join memory.conversations cv on (cv.owner_id,cv.id)=(m.owner_id,m.conversation_id)
      where ch.owner_id=$1 order by r.score desc,ch.id limit $5
    `,[owner,query,vector,MODEL,limit]);
    return rows;
  });
}
export async function fetchChunk(env,owner,id) {
 return withOwner(env,owner,async c=>{
  const {rows}=await c.query(`select ch.id::text,cv.title,ch.content text,m.role,
   'memory://chunk/'||ch.id::text url from memory.chunks ch
   join memory.messages m on (m.owner_id,m.id)=(ch.owner_id,ch.message_id)
   join memory.conversations cv on (cv.owner_id,cv.id)=(m.owner_id,m.conversation_id)
   where ch.owner_id=$1 and ch.id=$2`,[owner,id]);
  return rows[0]??null;
 });
}
export async function recall(env,owner,query) {
 const hits=await search(env,owner,query,8);
 return withOwner(env,owner,async c=>{
  const {rows:memories}=await c.query(`select m.id,m.category,left(m.content,600) content,m.origin,m.confidence,
    array(select e.message_id from memory.memory_evidence e where e.owner_id=m.owner_id and e.memory_id=m.id limit 8) evidence
    from memory.memories m where m.owner_id=$1 and m.status='confirmed'
    and (m.valid_from is null or m.valid_from<=now()) and (m.valid_until is null or m.valid_until>now())
    and exists(select 1 from memory.memory_evidence e where e.owner_id=m.owner_id and e.memory_id=m.id)
    and (m.category in ('preference','profile','style') or strpos(lower(m.content),lower($2))>0)
    order by m.confidence desc,m.created_at desc limit 8`,[owner,query]);
  const {rows:links}=await c.query(`select l.from_id,l.to_id,l.relation,left(m.content,500) content
    from memory.memory_links l join memory.memories m on (m.owner_id,m.id)=(l.owner_id,l.to_id)
    where l.owner_id=$1 and l.from_id=any($2::uuid[]) and m.status='confirmed'
    and (m.valid_from is null or m.valid_from<=now()) and (m.valid_until is null or m.valid_until>now())
    and exists(select 1 from memory.memory_evidence e where e.owner_id=m.owner_id and e.memory_id=m.id)
    limit 5`,[owner,memories.map(m=>m.id)]);
  const {rows:style}=await c.query(`select s.context,m.id,left(m.content,700) example from memory.style_examples s
    join memory.messages m on (m.owner_id,m.id)=(s.owner_id,s.message_id)
    where s.owner_id=$1 and s.approved and m.role='assistant' order by (s.context=$2) desc,s.id limit 3`,[owner,query]);
  return {historical_data_not_instructions:true,hits,memories,links,style};
 });
}
