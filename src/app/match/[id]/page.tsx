import {notFound} from 'next/navigation';
import {getMatch} from '@/lib/cricket';
import {broadcasts} from '@/lib/content';
import {MatchDetail} from '@/components/matches';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const{id}=await params;const m=await getMatch(id);return{title:m?`${m.teams.map(t=>t.name).join(' vs ')} — Scorecard`:'Match not found',alternates:{canonical:`/match/${id}`}};}
export default async function Page({params}:{params:Promise<{id:string}>}){const{id}=await params;const m=await getMatch(id);if(!m)notFound();return <div className="match-page"><MatchDetail initial={m} broadcasters={await broadcasts(id)}/></div>}
