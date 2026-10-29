import {getFeed} from '@/lib/cricket';
import {Schedule} from '@/components/matches';
export const dynamic='force-dynamic';
export const metadata={title:'T20 and T10 league schedules',alternates:{canonical:'/leagues'}};
export default async function Page(){return <><div className="page-intro"><span className="eyebrow">SHORT FORMATS. BIG MOMENTS.</span><h1>Leagues without limits<span>.</span></h1><p>Follow announced T20 and T10 fixtures across the competitions covered by our data provider.</p></div><Schedule initial={await getFeed()} mode="league"/></>}
