import {ImageResponse} from 'next/og';
export const alt='CricDive — Every ball. Every story.';
export const size={width:1200,height:630};
export const contentType='image/png';
export default function Image(){return new ImageResponse(<div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',justifyContent:'space-between',padding:'64px 76px',background:'#123e31',color:'#f5f7ed'}}><div style={{display:'flex',fontSize:65,fontWeight:700}}>cric<span style={{color:'#d4e8a4'}}>dive.</span></div><div style={{display:'flex',flexDirection:'column'}}><div style={{display:'flex',fontSize:76,fontWeight:700}}>Every ball.</div><div style={{display:'flex',fontSize:76,fontWeight:700,color:'#d4e8a4'}}>Every story.</div></div><div style={{display:'flex',fontSize:24,justifyContent:'space-between'}}><span>Scores · Schedules · News · Videos</span><span>cricdive.com</span></div></div>,size)}
