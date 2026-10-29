import { z } from 'zod';
export const roles = ['admin','editor','author','viewer'] as const;
export function safeUrl(value:string, media=false) {
  if (media && /^\/uploads\/[a-f0-9-]+\.(jpg|png|webp|mp4|webm)$/.test(value)) return true;
  try { const u=new URL(value); return u.protocol==='https:' && !u.username && !u.password; } catch { return false; }
}
export function embedUrl(value:string):string|null {
  const src = value.trim().startsWith('<iframe') ? value.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1] : value;
  if (!src || !safeUrl(src)) return null;
  const u = new URL(src);
  if (['www.youtube.com','youtube.com','youtu.be','www.youtube-nocookie.com'].includes(u.hostname)) {
    const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v') || u.pathname.split('/')[2];
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (['vimeo.com','player.vimeo.com'].includes(u.hostname)) { const id=u.pathname.split('/').pop(); return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}`:null; }
  if (u.hostname==='www.facebook.com' && /^\/plugins\/(video|post)\.php$/.test(u.pathname)) return u.href;
  return null;
}
const block=z.object({id:z.string().max(100),type:z.enum(['paragraph','heading','image','video','embed','quote']),text:z.string().max(20000),url:z.string().max(2000),caption:z.string().max(500)}).superRefine((b,c)=>{
  if (['image','video'].includes(b.type) && !safeUrl(b.url,true)) c.addIssue({code:'custom',message:'Media needs an uploaded file or an HTTPS URL.'});
  if (b.type==='embed' && !embedUrl(b.url)) c.addIssue({code:'custom',message:'Use a YouTube, Vimeo, or Facebook embed.'});
});
export const articleSchema=z.object({id:z.string().uuid().optional(),title:z.string().min(8).max(180),slug:z.string().min(3).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),excerpt:z.string().min(20).max(320),category:z.string().min(2).max(60),cover:z.string().max(2000).refine(s=>!s||safeUrl(s,true),'Use an HTTPS image or uploaded image.'),kind:z.enum(['news','video']),status:z.enum(['draft','published']),blocks:z.array(block).min(1).max(100)});
export function canEdit(role:string, actor:string, owner:string) {return role==='admin'||role==='editor'||(role==='author'&&actor===owner);}
export function canPublish(role:string) {return role==='admin'||role==='editor';}
