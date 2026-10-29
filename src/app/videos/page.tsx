import {articles} from '@/lib/content';
import {StoryCard} from '@/components/editorial';
import {PlayCircle} from 'lucide-react';
export const dynamic='force-dynamic';
export const metadata={title:'Cricket videos',alternates:{canonical:'/videos'}};
export default async function Page(){const list=await articles('video');return <><div className="page-intro"><span className="eyebrow">PRESS PLAY ON CRICKET</span><h1>The game in motion<span>.</span></h1><p>Original videos, conversations, and officially shared cricket moments.</p></div><div className="stories-grid">{list.map((a,i)=><StoryCard key={a.id} article={a} index={i}/>)}</div>{!list.length&&<div className="empty video-empty"><PlayCircle size={48}/><h2>A new perspective is coming.</h2><p>Our video collection is getting ready for its first innings.<br/>Follow CricDive on Facebook for community updates.</p><a className="button" href="https://www.facebook.com/CricDive1" target="_blank" rel="noreferrer">Visit our Facebook page ↗</a></div>}</>}
