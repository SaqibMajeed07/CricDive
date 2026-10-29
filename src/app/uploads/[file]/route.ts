import {readFile} from 'node:fs/promises';
import path from 'node:path';
export async function GET(_request:Request,{params}:{params:Promise<{file:string}>}){
 const{file}=await params;if(!/^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/.test(file))return new Response('Not found',{status:404});
 try{const data=await readFile(path.join(process.cwd(),'public','uploads',file));const types:Record<string,string>={jpg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'};return new Response(new Uint8Array(data),{headers:{'Content-Type':types[file.split('.').pop()!],'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});}catch{return new Response('Not found',{status:404});}
}
