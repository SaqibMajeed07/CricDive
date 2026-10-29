import {ImageResponse} from 'next/og';
import {article} from '@/lib/content';
export const alt='CricDive cricket story';
export const size={width:1200,height:630};
export const contentType='image/png';
export const dynamic='force-dynamic';
export default async function Image({params}:{params:Promise<{slug:string}>}){const{slug}=await params;const a=await article(slug);return new ImageResponse(<div style={{display:'flex',width:'100%',height:'100%',flexDirection:'column',justifyContent:'space-between',padding:'65px',background:'#123e31',color:'#f8faf3'}}><div style={{display:'flex',fontSize:38,color:'#d4e8a4'}}>cricdive. / {a?.category||'Cricket'}</div><div style={{display:'flex',fontSize:62,lineHeight:1.15,fontWeight:700}}>{a?.title||'Every ball. Every story.'}</div><div style={{display:'flex',fontSize:24}}>cricdive.com</div></div>,size)}
