import Link from 'next/link';
import {ArrowUpRight,MoveRight} from 'lucide-react';
import {getFeed} from '@/lib/cricket';
import {articles} from '@/lib/content';
import {MatchStrip} from '@/components/matches';
import {Hero,StoryCard} from '@/components/editorial';
import {AdSlot} from '@/components/ads';
export const dynamic='force-dynamic';
export const metadata={alternates:{canonical:'/'}};
export default async function Home(){const[feed,stories]=await Promise.all([getFeed(),articles()]);return <><div className="welcome-line"><span><i/> THE WORLD OF CRICKET, IN ONE PLACE</span><span className="edition">THE CRICDIVE DAILY</span></div><Hero article={stories[0]}/><div className="topic-bar"><span>IN THE SPOTLIGHT</span><Link href="/live">Live cricket <MoveRight size={14}/></Link><Link href="/leagues">T20 & T10 leagues <MoveRight size={14}/></Link><Link href="/schedule">International calendar <MoveRight size={14}/></Link></div><div className="section-heading"><div><span className="eyebrow">FROM AROUND THE CRICKET WORLD</span><h2>The latest innings<span>.</span></h2></div><Link href="/news">All stories <ArrowUpRight size={17}/></Link></div><div className="stories-grid">{stories.slice(1,4).map((a,i)=><StoryCard key={a.id} article={a} index={i+1}/>)}{!stories.length&&<p className="empty">Our opening stories are on their way.</p>}</div><AdSlot/><section className="home-scores"><MatchStrip initial={feed}/></section><div className="mission-banner"><span className="eyebrow">MORE THAN A SCORE</span><h2>Cricket has a story.<br/>Let’s follow it together.</h2><Link href="/about">Meet CricDive <ArrowUpRight size={18}/></Link></div></>}
