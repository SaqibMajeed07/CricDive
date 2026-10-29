import 'server-only';
import { cookies, headers } from 'next/headers';
import { randomBytes, createHash } from 'node:crypto';
import { query } from './db';
import type { User,Role } from './types';
export const hashToken=(value:string)=>createHash('sha256').update(value).digest('hex');
export async function currentUser():Promise<User|null>{
  const token=(await cookies()).get('cricdrive_session')?.value;
  if(!token) return null;
  const rows=await query<User>(`SELECT u.id,u.name,u.email,u.role FROM Sessions s JOIN Users u ON u.id=s.userId WHERE s.tokenHash=@hash AND s.expiresAt>SYSUTCDATETIME() AND u.active=1`,{hash:hashToken(token)});
  return rows[0]||null;
}
export async function requireRole(roles:Role[]) {const u=await currentUser();if(!u||!roles.includes(u.role))throw new Error('Access denied');return u;}
export async function session(userId:string){const token=randomBytes(32).toString('hex');await query('INSERT INTO Sessions(tokenHash,userId,expiresAt) VALUES(@hash,@userId,DATEADD(day,7,SYSUTCDATETIME()))',{hash:hashToken(token),userId});(await cookies()).set('cricdrive_session',token,{httpOnly:true,sameSite:'lax',secure:(process.env.SITE_URL||'').startsWith('https://'),path:'/',maxAge:604800});}
export async function sameOrigin(){const h=await headers();const origin=h.get('origin');if(!origin||origin!==new URL(process.env.SITE_URL||'http://localhost:3000').origin)throw new Error('Invalid request origin');}
