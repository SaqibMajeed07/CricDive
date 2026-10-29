import type {Match} from './types';
type Data=Record<string,any>;
const nations=new Set(['afghanistan','argentina','australia','austria','bahamas','bahrain','bangladesh','belgium','belize','bermuda','bhutan','botswana','brazil','bulgaria','cambodia','cameroon','canada','cayman islands','china','cook islands','croatia','cyprus','czech republic','denmark','england','estonia','eswatini','falkland islands','fiji','finland','france','gambia','germany','ghana','gibraltar','greece','guernsey','hong kong','hungary','india','indonesia','iran','ireland','isle of man','israel','italy','ivory coast','japan','jersey','kenya','kuwait','lesotho','luxembourg','malawi','malaysia','maldives','mali','malta','mexico','mongolia','mozambique','myanmar','namibia','nepal','netherlands','new zealand','nigeria','norway','oman','pakistan','panama','papua new guinea','peru','philippines','portugal','qatar','romania','rwanda','samoa','saudi arabia','scotland','serbia','seychelles','sierra leone','singapore','slovenia','solomon islands','south africa','south korea','spain','sri lanka','st helena','suriname','sweden','switzerland','tajikistan','tanzania','thailand','turkey','turks and caicos islands','uganda','united arab emirates','united states of america','united states','usa','uzbekistan','vanuatu','vietnam','west indies','zambia','zimbabwe']);
export function isNationalTeam(name:string){return nations.has(name.toLowerCase().replace(/\s+(women|men|under[- ]?19|u19)$/,'').trim());}
export function normalizeCricketData(x:Data):Match{
 const names:string[]=x.teams||[];
 const teams=names.map((name,index)=>{const info=(x.teamInfo||[]).find((t:Data)=>t.name===name);const scores=(x.score||[]).filter((s:Data)=>String(s.inning).replace(/\s+Inning\s+\d+.*$/i,'').trim().toLowerCase()===name.toLowerCase());return{id:index+1,name,code:info?.shortname||name.split(' ').map(w=>w[0]).join('').slice(0,3).toUpperCase(),color:index?'#b88a32':'#147b56',score:scores.map((s:Data)=>`${s.r}/${s.w}`).join(' & '),overs:scores.length?String(scores.at(-1).o):''};});
 const ended=x.matchEnded===true||/\b(won|drawn|abandoned|cancelled|no result|match tied)\b/i.test(x.status||'');
 const starts=x.dateTimeGMT||x.date;
 const startsAt=starts?new Date(/[zZ]|[+-]\d\d:\d\d$/.test(starts)?starts:`${starts}${starts.includes('T')?'':'T00:00:00'}Z`).toISOString():'';
 return{id:`cd-${x.id}`,competition:x.series||x.seriesName||String(x.name||'Cricket').split(',').slice(1).join(',').trim()||'Cricket',round:x.name||'',format:String(x.matchType||'').toUpperCase(),category:names.length===2&&names.every(isNationalTeam)?'international':'league',status:ended?'completed':x.matchStarted===true?'live':'upcoming',startsAt,venue:x.venue||'Venue to be announced',note:x.status||'',teams,toss:x.tossWinner?`${x.tossWinner} won the toss and elected ${x.tossChoice||'—'}`:undefined,batting:[],bowling:[],lineup:[],balls:[]};
}
export function normalizeCricScore(x:Data):Match{
 const raw=[x.t1||'Team 1',x.t2||'Team 2'];const names=raw.map(t=>String(t).replace(/\s*\[[^\]]+\]\s*$/,'').trim());
 const m=normalizeCricketData({...x,teams:names,name:`${names.join(' vs ')}, ${x.series||'Cricket'}`,matchStarted:x.ms==='live',matchEnded:x.ms==='result'});
 m.teams=m.teams.map((t,i)=>{const text=String(i?x.t2s||'':x.t1s||'');const overs=text.match(/\(([^)]+)\)/)?.[1];return{...t,code:raw[i].match(/\[([^\]]+)\]/)?.[1]||t.code,score:text.replace(/\s*\([^)]*\)/g,'').trim(),overs:overs||''};});
 return m;
}
export function prioritizeMatches(matches:Match[]){const rank={live:0,upcoming:1,completed:2};return [...matches].sort((a,b)=>rank[a.status]-rank[b.status]||(a.status==='completed'?Date.parse(b.startsAt)-Date.parse(a.startsAt):Date.parse(a.startsAt)-Date.parse(b.startsAt)));}
