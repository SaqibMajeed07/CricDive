import {NextRequest,NextResponse} from 'next/server';
import {randomUUID} from 'node:crypto';
import {hash} from 'bcryptjs';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {requireRole,sameOrigin} from '@/lib/auth';
import {query} from '@/lib/db';
import {articleSchema,canEdit,canPublish,roles,safeUrl} from '@/lib/validation';
export async function POST(req:NextRequest){try{
await sameOrigin();const user=await requireRole(['admin','editor','author']);if(Number(req.headers.get('content-length')||0)>2500000)return NextResponse.json({error:'Request too large'},{status:413});const body=await req.json();let target='';
if(body.action==='article'){
const a=articleSchema.parse(body.article);const id=a.id||randomUUID();const existing=a.id?await query<{authorId:string;status:string}>('SELECT authorId,status FROM Articles WHERE id=@id',{id}):[];
if(a.id&&!existing[0])return NextResponse.json({error:'Article not found'},{status:404});
if(existing[0]&&!canEdit(user.role,user.id,existing[0].authorId))return NextResponse.json({error:'Access denied'},{status:403});
if(!canPublish(user.role)&&(a.status==='published'||existing[0]?.status==='published'))return NextResponse.json({error:'An editor must manage published articles.'},{status:403});
const params={...a,id,authorId:user.id,blocks:JSON.stringify(a.blocks)};
if(existing[0])await query(`UPDATE Articles SET slug=@slug,title=@title,excerpt=@excerpt,category=@category,cover=@cover,kind=@kind,status=@status,blocks=@blocks,publishedAt=CASE WHEN @status='published' THEN COALESCE(publishedAt,SYSUTCDATETIME()) ELSE publishedAt END,updatedAt=SYSUTCDATETIME() WHERE id=@id`,params);
else await query(`INSERT INTO Articles(id,slug,title,excerpt,category,cover,kind,status,authorId,blocks,publishedAt) VALUES(@id,@slug,@title,@excerpt,@category,@cover,@kind,@status,@authorId,@blocks,CASE WHEN @status='published' THEN SYSUTCDATETIME() ELSE NULL END)`,params);
target=id;
}else if(body.action==='user'){
await requireRole(['admin']);const u=z.object({name:z.string().min(2).max(100),email:z.email().max(254),role:z.enum(roles),password:z.string().min(12).max(72)}).parse(body.user);target=randomUUID();await query('INSERT INTO Users(id,name,email,passwordHash,role) VALUES(@id,@name,@email,@hash,@role)',{id:target,name:u.name,email:u.email.toLowerCase(),hash:await hash(u.password,12),role:u.role});
}else if(body.action==='access'){
await requireRole(['admin']);const u=z.object({id:z.uuid(),role:z.enum(roles),active:z.boolean()}).parse(body.user);if(u.id===user.id)return NextResponse.json({error:'You cannot change your own access.'},{status:400});await query('UPDATE Users SET role=@role,active=@active WHERE id=@id; DELETE FROM Sessions WHERE userId=@id',u);target=u.id;
}else if(body.action==='broadcast'){
await requireRole(['admin','editor']);const b=z.object({matchId:z.string().min(1).max(100),territory:z.string().min(2).max(80),name:z.string().min(2).max(120),url:z.string().max(2000).refine(v=>safeUrl(v)),note:z.string().max(500)}).parse(body.broadcast);target=randomUUID();await query('INSERT INTO Broadcasts(id,matchId,territory,name,url,note) VALUES(@id,@matchId,@territory,@name,@url,@note)',{id:target,...b});
}else if(body.action==='remove-broadcast'){
await requireRole(['admin','editor']);target=z.uuid().parse(body.id);await query('DELETE FROM Broadcasts WHERE id=@id',{id:target});
}else return NextResponse.json({error:'Unknown action'},{status:400});
await query('INSERT INTO AuditLog(userId,action,target) VALUES(@userId,@action,@target)',{userId:user.id,action:body.action,target});revalidatePath('/','layout');return NextResponse.json({ok:true,id:target});
}catch(e){if(e instanceof z.ZodError)return NextResponse.json({error:e.issues.map(i=>i.message).join(' ')},{status:400});if(e instanceof Error&&['Access denied','Invalid request origin'].includes(e.message))return NextResponse.json({error:e.message},{status:403});return NextResponse.json({error:'Could not save. Check the database connection and ensure the email or slug is unique.'},{status:500});}}
