import {after,NextRequest,NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
import {hash} from 'bcryptjs';
import {z} from 'zod';
import {query} from '@/lib/db';
import {sameOrigin,hashToken} from '@/lib/auth';
import {mailConfigured,sendPasswordReset} from '@/lib/mail';
const message='If an active account uses that email address, a password-reset link will be sent. Please check your inbox and spam folder.';
async function allow(key:string,limit:number,minutes:number){const rows=await query<{allowed:number}>(`SET XACT_ABORT ON; BEGIN TRAN; IF NOT EXISTS(SELECT 1 FROM RecoveryRequests WITH(UPDLOCK,HOLDLOCK) WHERE requestKey=@key) INSERT INTO RecoveryRequests(requestKey,attempts,windowStart) VALUES(@key,0,SYSUTCDATETIME()); UPDATE RecoveryRequests SET attempts=CASE WHEN windowStart<DATEADD(minute,-@minutes,SYSUTCDATETIME()) THEN 1 ELSE attempts+1 END,windowStart=CASE WHEN windowStart<DATEADD(minute,-@minutes,SYSUTCDATETIME()) THEN SYSUTCDATETIME() ELSE windowStart END WHERE requestKey=@key; SELECT CASE WHEN attempts<=@limit THEN 1 ELSE 0 END allowed FROM RecoveryRequests WHERE requestKey=@key; COMMIT;`,{key:hashToken(key),limit,minutes});return !!rows[0]?.allowed;}
export async function POST(req:NextRequest){try{
 await sameOrigin();if(Number(req.headers.get('content-length')||0)>4096)return NextResponse.json({error:'Request too large.'},{status:413});
 const body=await req.json();
 if(body.action==='request'){
  const email=z.email().max(254).parse(body.email).trim().toLowerCase();
  if(!mailConfigured())return NextResponse.json({error:'Email recovery is not available yet. Please contact the site administrator.'},{status:503});
  const globalAllowed=await allow('global-recovery',30,60);const permitted=globalAllowed&&await allow(`email:${email}`,3,15);
  if(permitted&&globalAllowed)after(async()=>{
   let tokenHash='';let userId='';try{
    const rows=await query<{id:string;email:string}>('SELECT id,email FROM Users WHERE email=@email AND active=1',{email});if(!rows[0])return;const u=rows[0];userId=u.id;const token=randomBytes(32).toString('hex');tokenHash=hashToken(token);
    await query(`SET XACT_ABORT ON; BEGIN TRAN; SELECT id FROM Users WITH(UPDLOCK,HOLDLOCK) WHERE id=@id; DELETE FROM PasswordResets WHERE userId=@id OR expiresAt<SYSUTCDATETIME(); INSERT INTO PasswordResets(tokenHash,userId,expiresAt) VALUES(@tokenHash,@id,DATEADD(minute,30,SYSUTCDATETIME())); COMMIT;`,{id:u.id,tokenHash});
    await sendPasswordReset(u.email,token);
    await query("INSERT INTO AuditLog(userId,action,target) VALUES(@id,'password-reset-email-sent',@id)",{id:u.id});
   }catch{if(tokenHash)await query('DELETE FROM PasswordResets WHERE tokenHash=@tokenHash',{tokenHash}).catch(()=>{});if(userId)await query("INSERT INTO AuditLog(userId,action,target) VALUES(@id,'password-reset-email-failed',@id)",{id:userId}).catch(()=>{});console.error('Password reset email could not be delivered. Check SMTP configuration.');}
  });
  return NextResponse.json({ok:true,message},{status:202});
 }
 if(body.action==='reset'){
  const data=z.object({token:z.string().regex(/^[a-f0-9]{64}$/),password:z.string().min(12).max(72)}).parse(body);
  if(Buffer.byteLength(data.password,'utf8')>72)return NextResponse.json({error:'Password must be no more than 72 UTF-8 bytes.'},{status:400});
  const passwordHash=await hash(data.password,12);
  const rows=await query<{changed:number}>(`SET XACT_ABORT ON; BEGIN TRAN; DECLARE @id uniqueidentifier; SELECT @id=r.userId FROM PasswordResets r WITH(UPDLOCK,HOLDLOCK) JOIN Users u ON u.id=r.userId WHERE r.tokenHash=@tokenHash AND r.expiresAt>SYSUTCDATETIME() AND u.active=1; IF @id IS NOT NULL BEGIN UPDATE Users SET passwordHash=@passwordHash WHERE id=@id; DELETE FROM Sessions WHERE userId=@id; DELETE FROM PasswordResets WHERE userId=@id; DELETE FROM LoginAttempts WHERE email=(SELECT email FROM Users WHERE id=@id); INSERT INTO AuditLog(userId,action,target) VALUES(@id,'password-reset-completed',@id); END; SELECT CASE WHEN @id IS NULL THEN 0 ELSE 1 END changed; COMMIT;`,{tokenHash:hashToken(data.token),passwordHash});
  if(!rows[0]?.changed)return NextResponse.json({error:'This reset link is invalid or has expired. Please request a new one.'},{status:400});
  return NextResponse.json({ok:true,message:'Your password has been changed. Sign in with your new password.'});
 }
 return NextResponse.json({error:'Invalid request.'},{status:400});
 }catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:'Enter a valid email or a password with 12–72 characters, using a valid reset link.'},{status:400});if(e instanceof Error&&e.message==='Invalid request origin')return NextResponse.json({error:'Invalid request origin.'},{status:403});return NextResponse.json({error:'Password recovery is temporarily unavailable. Please try again later.'},{status:503});}
}
