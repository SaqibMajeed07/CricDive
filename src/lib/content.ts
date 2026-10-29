import 'server-only';
import { query } from './db';
import type { Article,Broadcast } from './types';
type Row=Omit<Article,'blocks'> & {blocks:string};
export async function articles(kind?:string):Promise<Article[]>{const rows=await query<Row>(`SELECT TOP 100 a.*,u.name authorName FROM Articles a JOIN Users u ON u.id=a.authorId WHERE a.status='published' AND (@kind IS NULL OR a.kind=@kind) ORDER BY a.publishedAt DESC`,{kind:kind||null});return rows.map(r=>({...r,blocks:JSON.parse(r.blocks)}));}
export async function article(slug:string){const rows=await query<Row>(`SELECT a.*,u.name authorName FROM Articles a JOIN Users u ON u.id=a.authorId WHERE a.slug=@slug AND a.status='published'`,{slug});return rows[0]?{...rows[0],blocks:JSON.parse(rows[0].blocks)} as Article:null;}
export async function broadcasts(matchId:string){return query<Broadcast>('SELECT * FROM Broadcasts WHERE matchId=@matchId ORDER BY territory,name',{matchId});}
