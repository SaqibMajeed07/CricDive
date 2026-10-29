import {NextResponse} from 'next/server';
import {getFeed,getMatch} from '@/lib/cricket';
export async function GET(req:Request){try{const id=new URL(req.url).searchParams.get('id');const data=id?await getMatch(id):await getFeed();return NextResponse.json(data,{status:data?200:404,headers:{'Cache-Control':'public, s-maxage=30, stale-while-revalidate=30'}});}catch{return NextResponse.json({error:'Match data is temporarily unavailable.'},{status:503});}}
