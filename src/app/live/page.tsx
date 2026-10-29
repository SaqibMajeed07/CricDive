import {getFeed} from '@/lib/cricket';
import {Schedule} from '@/components/matches';
import {query} from '@/lib/db';
import type {Broadcast} from '@/lib/types';
export const dynamic='force-dynamic';
export const metadata={title:'Live cricket matches and how to watch',alternates:{canonical:'/live'}};
export default async function Page(){const[feed,broadcasters]=await Promise.all([getFeed(),query<Broadcast>('SELECT * FROM Broadcasts')]);return <><div className="page-intro"><span className="eyebrow">RIGHT HERE. RIGHT NOW.</span><h1>Feel every over<span>.</span></h1><p>International cricket and league action, with scorecards and official viewing guides.</p></div><Schedule initial={feed} broadcasters={JSON.parse(JSON.stringify(broadcasters))} mode="live"/></>}
