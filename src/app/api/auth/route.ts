import {NextRequest,NextResponse} from 'next/server';
import {compare,hash} from 'bcryptjs';
import {cookies} from 'next/headers';
import {query} from '@/lib/db';
import {sameOrigin,session,hashToken,currentUser} from '@/lib/auth';
export async function POST(req:NextRequest){try{
await sameOrigin();if(Number(req.headers.get('content-length')||0)>4096)return NextResponse.json({error:'Request too large'},{status:413});
const body=await req.json();
if(body.action==='logout'){const c=await cookies();const token=c.get('cricdrive_session')?.value;if(token)await query('DELETE FROM Sessions WHERE tokenHash=@hash',{hash:hashToken(token)});c.delete('cricdrive_session');return NextResponse.json({ok:true});}
if(body.action==='password'){const u=await currentUser();if(!u)return NextResponse.json({error:'Sign in required'},{status:401});if(typeof body.password!=='string'||body.password.length<12||body.password.length>72||Buffer.byteLength(body.password,'utf8')>72)return NextResponse.json({error:'Use a password with 12–72 characters.'},{status:400});const rows=await query<{passwordHash:string}>('SELECT passwordHash FROM Users WHERE id=@id',{id:u.id});if(typeof body.current!=='string'||!(await compare(body.current,rows[0].passwordHash)))return NextResponse.json({error:'Current password is incorrect.'},{status:400});await query('UPDATE Users SET passwordHash=@hash WHERE id=@id; DELETE FROM Sessions WHERE userId=@id; DELETE FROM PasswordResets WHERE userId=@id',{hash:await hash(body.password,12),id:u.id});(await cookies()).delete('cricdrive_session');return NextResponse.json({ok:true});}
const email=String(body.email||'').trim().toLowerCase();const password=body.password;
if(!email||email.length>254||typeof password!=='string'||password.length>72)return NextResponse.json({error:'Invalid email or password.'},{status:400});
const attempts=await query<{attempts:number}>(`SET XACT_ABORT ON; BEGIN TRAN; IF NOT EXISTS(SELECT 1 FROM LoginAttempts WITH(UPDLOCK,HOLDLOCK) WHERE email=@email) INSERT INTO LoginAttempts(email) VALUES(@email); UPDATE LoginAttempts SET attempts=CASE WHEN windowStart<DATEADD(minute,-15,SYSUTCDATETIME()) THEN 1 ELSE attempts+1 END,windowStart=CASE WHEN windowStart<DATEADD(minute,-15,SYSUTCDATETIME()) THEN SYSUTCDATETIME() ELSE windowStart END WHERE email=@email; SELECT attempts FROM LoginAttempts WHERE email=@email; COMMIT;`,{email});
if(attempts[0].attempts>10)return NextResponse.json({error:'Too many attempts. Please try again in 15 minutes.'},{status:429});
const users=await query<{id:string;passwordHash:string}>('SELECT id,passwordHash FROM Users WHERE email=@email AND active=1',{email});
const valid=await compare(password,users[0]?.passwordHash||'$2b$12$GkDZs4ZKd6CUOfqeMSjYGe9jS3QIHDnDkNOjBybRbCMCX3XZt3IfK');
if(!users[0]||!valid)return NextResponse.json({error:'Invalid email or password.'},{status:401});
await query('DELETE FROM LoginAttempts WHERE email=@email; DELETE FROM Sessions WHERE expiresAt<SYSUTCDATETIME()',{email});await session(users[0].id);return NextResponse.json({ok:true});
}catch{return NextResponse.json({error:'Sign-in is unavailable. Check your connection or contact the administrator.'},{status:503});}}
