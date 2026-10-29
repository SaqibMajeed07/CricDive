import {getFeed} from '@/lib/cricket';
import {Schedule} from '@/components/matches';
export const dynamic='force-dynamic';
export const metadata={title:'International cricket schedule',alternates:{canonical:'/schedule'}};
export default async function Page(){return <><div className="page-intro"><span className="eyebrow">NEVER MISS THE FIRST BALL</span><h1>The international calendar<span>.</span></h1><p>Upcoming and ongoing international matches. Dates, venues, and start times wherever you are.</p></div><Schedule initial={await getFeed()} mode="international"/></>}
