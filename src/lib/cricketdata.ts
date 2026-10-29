import 'server-only';
import {query} from './db';
import type {Feed,Match} from './types';
import {normalizeCricketData,normalizeCricScore,prioritizeMatches} from './cricketdata-normalize';
type Data=Record<string,any>;
type Cached={payload:string;fetchedAt:Date;expiresAt:Date};
type Result={body:Data;fetchedAt:string;stale:boolean;error?:string};
const inflight=new Map<string,Promise<Result>>();
async function cachedRequest(endpoint:string,params:Record<string,string>,ttl:number,scope=''):Promise<Result>{
 const key=`cricketdata:${endpoint}:${new URLSearchParams(params)}${scope}`;
 const old=inflight.get(key);if(old)return old;
 const task=(async()=>{
 const rows=await query<Cached>('SELECT payload,fetchedAt,expiresAt FROM ProviderCache WHERE cacheKey=@key',{key});const cached=rows[0];
 if(cached&&new Date(cached.expiresAt).getTime()>Date.now())return{body:JSON.parse(cached.payload),fetchedAt:new Date(cached.fetchedAt).toISOString(),stale:false};
 try{
 // Atomic, persistent daily budget shared by every page and process. Never expose the key.
 const usage=await query<{allowed:number}>(`SET XACT_ABORT ON; BEGIN TRAN; DECLARE @today date=CONVERT(date,SYSUTCDATETIME()); IF NOT EXISTS(SELECT 1 FROM ProviderUsage WITH(UPDLOCK,HOLDLOCK) WHERE provider='cricketdata' AND usageDate=@today) INSERT INTO ProviderUsage VALUES('cricketdata',@today,0); UPDATE ProviderUsage SET calls=calls+1 WHERE provider='cricketdata' AND usageDate=@today AND calls<@limit; SELECT @@ROWCOUNT allowed; COMMIT;`,{limit:Math.max(1,Number(process.env.CRICKETDATA_DAILY_LIMIT)||90)});
 if(!usage[0]?.allowed)throw new Error('Daily score-data allowance reached. Updates resume when the allowance resets.');
 const url=new URL(`https://api.cricapi.com/v1/${endpoint}`);url.searchParams.set('apikey',process.env.CRICKETDATA_API_KEY!);for(const[k,v]of Object.entries(params))url.searchParams.set(k,v);
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)}).catch(()=>{throw new Error('The score provider could not be reached. Please try again shortly.');});
 if(!r.ok)throw new Error('The cricket-data provider is temporarily unavailable.');
 const raw=await r.json();if(raw.status!=='success'||!raw.data)throw new Error('The cricket-data provider rejected the request. Check the API key and account allowance.');
 // Provider responses can echo apikey. Persist only data and nonsecret pagination metadata.
 const body={data:raw.data,info:{totalRows:raw.info?.totalRows}};const fetchedAt=new Date().toISOString();
 await query(`SET XACT_ABORT ON; BEGIN TRAN; UPDATE ProviderCache WITH(UPDLOCK,SERIALIZABLE) SET payload=@payload,fetchedAt=SYSUTCDATETIME(),expiresAt=DATEADD(second,@ttl,SYSUTCDATETIME()) WHERE cacheKey=@key; IF @@ROWCOUNT=0 INSERT INTO ProviderCache VALUES(@key,@payload,SYSUTCDATETIME(),DATEADD(second,@ttl,SYSUTCDATETIME())); COMMIT;`,{key,payload:JSON.stringify(body),ttl});
 return{body,fetchedAt,stale:false};
 }catch(e){if(cached)return{body:JSON.parse(cached.payload),fetchedAt:new Date(cached.fetchedAt).toISOString(),stale:true,error:e instanceof Error?e.message:'Scores unavailable.'};throw e;}
 })();inflight.set(key,task);try{return await task;}finally{inflight.delete(key);}
}
async function list(endpoint:string,ttl:number){const matches:Match[]=[];let offset=0;let last='';let stale=false;let error='';let pages=0;do{const result=await cachedRequest(endpoint,{offset:String(offset)},ttl);const data=result.body.data;if(!Array.isArray(data))throw new Error('Unexpected cricket-data response.');matches.push(...data.filter((x:Data)=>x.id&&x.dateTimeGMT&&x.teams?.length===2).map(normalizeCricketData));last=!last||result.fetchedAt<last?result.fetchedAt:last;stale||=result.stale;error||=result.error||'';offset+=data.length;pages++;if(!data.length||offset>=(Number(result.body.info?.totalRows)||data.length))break;if(pages>=20)break;}while(true);return{matches,updatedAt:last,stale,error};}
async function nearTerm(ttl:number){const result=await cachedRequest('cricScore',{},ttl);if(!Array.isArray(result.body.data))throw new Error('Unexpected cricket-data response.');return{matches:result.body.data.filter((x:Data)=>x.id&&x.dateTimeGMT).map(normalizeCricScore),updatedAt:result.fetchedAt,stale:result.stale,error:result.error||''};}
export async function cricketDataFeed():Promise<Feed>{
 if(!process.env.CRICKETDATA_API_KEY)return{matches:[],mode:'unavailable',updatedAt:new Date().toISOString(),provider:'CricketData',error:'Live scores are awaiting a data connection. Please check back soon.'};
 const ttl=Math.max(60,Number(process.env.CRICKETDATA_CACHE_SECONDS)||1800);
 const results=await Promise.allSettled([nearTerm(ttl),list('matches',Math.max(ttl,86400))]);
 const all=new Map<string,Match>();let updatedAt='';let error='';
 // Current-match scores override the less frequently fetched fixture list.
 for(const result of [...results].reverse())if(result.status==='fulfilled'){for(const m of result.value.matches){const existing=all.get(m.id);all.set(m.id,existing&&m.venue==='Venue to be announced'?{...m,venue:existing.venue}:m);}if(!updatedAt||result.value.updatedAt<updatedAt)updatedAt=result.value.updatedAt;if(result.value.stale)error=result.value.error;}else error=result.reason instanceof Error?result.reason.message:'Scores unavailable.';
 if(results[0].status==='fulfilled')updatedAt=results[0].value.updatedAt;
 // The compact feed omits venues. Enrich the nearest three upcoming fixtures once a day.
 const missing=[...all.values()].filter(m=>m.status==='upcoming'&&m.venue==='Venue to be announced').sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt)).slice(0,3);
 await Promise.all(missing.map(async m=>{try{const detail=await cachedRequest('match_info',{id:m.id.slice(3)},86400,':venue');if(detail.body.data?.venue)all.set(m.id,{...m,venue:String(detail.body.data.venue)});}catch{/* Preserve an honest unavailable venue when the free quota is exhausted. */}}));
 // Historical fixture records cannot establish that an old match is live today.
 const nearIds=new Set(results[0].status==='fulfilled'?results[0].value.matches.map(m=>m.id):[]);
 const visible=[...all.values()].filter(m=>(m.status!=='completed'||Date.parse(m.startsAt)>Date.now()-7*86400000)&&(m.status!=='live'||nearIds.has(m.id)));
 return{matches:prioritizeMatches(visible),mode:error?'unavailable':'live',updatedAt:updatedAt||new Date().toISOString(),provider:'CricketData',notice:`CricketData · Delayed scores · refreshed every ${Math.round(ttl/60)} minutes. Extended fixture coverage may be incomplete.`,...(error?{error}: {})};
}
export async function cricketDataMatch(id:string):Promise<Match|null>{if(!/^cd-[a-f0-9-]{36}$/i.test(id)||!process.env.CRICKETDATA_API_KEY)return null;const result=await cachedRequest('match_info',{id:id.slice(3)},Math.max(60,Number(process.env.CRICKETDATA_CACHE_SECONDS)||3600));const match=normalizeCricketData(result.body.data);return{...match,dataNotice:result.stale?`Cached score · ${result.error}`:'Scores may be delayed. Detailed player statistics and commentary are unavailable from this feed.',fetchedAt:result.fetchedAt};}
