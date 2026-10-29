import {redirect} from 'next/navigation';
import {currentUser} from '@/lib/auth';
import {query} from '@/lib/db';
import {Dashboard} from '@/components/dashboard';
import type {Article,User,Broadcast} from '@/lib/types';
export const dynamic='force-dynamic';
export const metadata={title:'Editorial dashboard',robots:{index:false,follow:false}};
export default async function Page(){const u=await currentUser();if(!u)redirect('/login');const rows=u.role==='viewer'?[]:await query<Omit<Article,'blocks'>&{blocks:string}>(`SELECT a.*,u.name authorName FROM Articles a JOIN Users u ON u.id=a.authorId WHERE @role IN ('admin','editor') OR a.authorId=@id ORDER BY a.updatedAt DESC`,{role:u.role,id:u.id});const users=u.role==='admin'?await query<User&{active:boolean}>('SELECT id,name,email,role,active FROM Users ORDER BY name'):[];const broadcasts=['admin','editor'].includes(u.role)?await query<Broadcast>('SELECT * FROM Broadcasts ORDER BY verifiedAt DESC'):[];return <Dashboard user={u} articles={JSON.parse(JSON.stringify(rows.map(a=>({...a,blocks:JSON.parse(a.blocks)}))))} users={users} broadcasts={JSON.parse(JSON.stringify(broadcasts))}/>}
