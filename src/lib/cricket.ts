import 'server-only';
import type {Feed,Match} from './types';
import {sampleMatches} from './sample';
import {cricketDataFeed,cricketDataMatch} from './cricketdata';
// Provider objects are normalized here; no API credentials are returned to clients.
type Data=Record<string,any>;
let cached:Feed|undefined;let expires=0;let pending:Promise<Feed>|undefined;
async function request(path:string,params:Record<string,string>={}){const url=new URL(`https://cricket.sportmonks.com/api/v2.0/${path}`);url.searchParams.set('api_token',process.env.SPORTMONKS_API_TOKEN!);for(const[k,v]of Object.entries(params))url.searchParams.set(k,v);const res=await fetch(url,{signal:AbortSignal.timeout(12000),cache:'no-store'});if(!res.ok)throw new Error('Cricket provider unavailable');const body=await res.json();if(!body.data)throw new Error('Invalid cricket provider response');return body;}
export function normalize(x:Data):Match{
const players=new Map<number,string>((x.lineup||[]).map((p:Data)=>[p.id,p.fullname]));
const name=(id:number)=>players.get(id)||`Player ${id}`;
const teams=[x.localteam,x.visitorteam].filter(Boolean).map((t:Data)=>{const runs=(x.runs||[]).filter((r:Data)=>r.team_id===t.id);return{id:t.id,name:t.name,code:t.code||t.name.slice(0,3).toUpperCase(),color:'#16765b',score:runs.map((r:Data)=>`${r.score}/${r.wickets}`).join(' & '),overs:runs.length?String(runs.at(-1).overs):''};});
const status:Match['status']=['Finished','Aban.','Cancl.','Postp.'].includes(x.status)?'completed':x.live?'live':x.status==='NS'?'upcoming':new Date(x.starting_at).getTime()>Date.now()?'upcoming':'live';
return{id:String(x.id),competition:x.league?.name||'Cricket',round:x.round||'',format:x.type||'',category:x.localteam?.national_team&&x.visitorteam?.national_team?'international':'league',status,startsAt:x.starting_at,venue:[x.venue?.name,x.venue?.city].filter(Boolean).join(', ')||'Venue to be announced',note:x.note||x.status||'',teams,toss:x.toss_won_team_id?`${teams.find(t=>t.id===x.toss_won_team_id)?.name||'Team'} won the toss and elected ${x.elected||'—'}`:undefined,batting:(x.batting||[]).map((b:Data)=>({name:b.batsman?.fullname||name(b.player_id),teamId:b.team_id,r:b.score,b:b.ball,fours:b.four_x,sixes:b.six_x,sr:String(b.rate??'—')})),bowling:(x.bowling||[]).map((b:Data)=>({name:b.bowler?.fullname||name(b.player_id),teamId:b.team_id,overs:String(b.overs),maidens:b.medians,runs:b.runs,wickets:b.wickets,economy:String(b.rate??'—')})),balls:(x.balls||[]).slice(-60).reverse().map((b:Data)=>({ball:String(b.ball),text:`${name(b.bowler_id)} to ${name(b.batsman_id)} — ${b.score?.name||'Delivery'}`,runs:b.score?.is_wicket?'W':String(b.score?.runs??'•')})),lineup:(x.lineup||[]).map((p:Data)=>({name:p.fullname,teamId:p.lineup?.team_id,captain:!!p.lineup?.captain}))};}
async function load():Promise<Feed>{
if(!process.env.SPORTMONKS_API_TOKEN)return{matches:process.env.DEMO_MODE==='true'?sampleMatches():[],mode:process.env.DEMO_MODE==='true'?'sample':'unavailable',updatedAt:new Date().toISOString()};
try{
const from=new Date(Date.now()-86400000).toISOString().slice(0,10);const to=new Date(Date.now()+180*86400000).toISOString().slice(0,10);
const fixtures:Data[]=[];let page=1;let last=1;
do{const response=await request('fixtures',{'filter[starts_between]':`${from},${to}`,include:'localteam,visitorteam,venue,league,runs',page:String(page),sort:'starting_at'});fixtures.push(...response.data);last=response.meta?.pagination?.total_pages||1;page++;if(page>100&&page<=last)throw new Error('Provider pagination exceeds limit');}while(page<=last);
const live=await request('livescores',{include:'localteam,visitorteam,venue,league,runs'});
const all=new Map<string,Match>();for(const x of [...fixtures,...live.data])all.set(String(x.id),normalize(x));
return{matches:[...all.values()].sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt)),mode:'live',updatedAt:new Date().toISOString()};
}catch{return{matches:cached?.mode==='live'?cached.matches:[],mode:'unavailable',updatedAt:cached?.updatedAt||new Date().toISOString(),error:'The score provider is temporarily unavailable. Previously fetched scores may be out of date.'};}}
async function getSportmonksFeed(){if(cached&&Date.now()<expires)return cached;if(!pending)pending=load().then(r=>{cached=r;expires=Date.now()+Math.max(30,Number(process.env.CRICKET_CACHE_SECONDS)||60)*1000;return r;}).finally(()=>{pending=undefined;});return pending;}
const detailCache=new Map<string,{match:Match;expires:number}>();
async function getSportmonksMatch(id:string):Promise<Match|null>{if(id.startsWith('demo-'))return process.env.DEMO_MODE==='true'?sampleMatches().find(m=>m.id===id)||null:null;if(!/^\d+$/.test(id)||!process.env.SPORTMONKS_API_TOKEN)return null;const old=detailCache.get(id);if(old&&old.expires>Date.now())return old.match;const response=await request(`fixtures/${id}`,{include:'localteam,visitorteam,venue,league,runs,batting,bowling,lineup,balls'});const match=normalize(response.data);if(detailCache.size>300)detailCache.clear();detailCache.set(id,{match,expires:Date.now()+60000});return match;}


export async function getFeed():Promise<Feed>{ return process.env.CRICKET_PROVIDER==='cricketdata' ? cricketDataFeed() : getSportmonksFeed(); }
export async function getMatch(id:string):Promise<Match|null>{ return id.startsWith('cd-') ? cricketDataMatch(id) : getSportmonksMatch(id); }
