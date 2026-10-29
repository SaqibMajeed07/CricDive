import type {MetadataRoute} from 'next';
import {query} from '@/lib/db';
import {siteUrl} from '@/lib/site';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const rows=await query<{slug:string;updatedAt:Date}>('SELECT slug,updatedAt FROM Articles WHERE status=\'published\' ORDER BY publishedAt DESC');
 return[...['','/schedule','/leagues','/news','/videos','/live','/about','/contact','/privacy','/terms'].map(p=>({url:`${siteUrl}${p}`,changeFrequency:'daily' as const,priority:p?0.6:1})),...rows.map(a=>({url:`${siteUrl}/news/${a.slug}`,lastModified:new Date(a.updatedAt),changeFrequency:'weekly' as const,priority:0.8}))];
}
