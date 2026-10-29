import type {MetadataRoute} from 'next';
import {siteUrl,canIndex} from '@/lib/site';
export const dynamic='force-dynamic';
export default function robots():MetadataRoute.Robots{return{rules:canIndex()?{userAgent:'*',allow:'/',disallow:['/admin','/api/','/login','/forgot-password','/reset-password']}:{userAgent:'*',disallow:'/'},sitemap:`${siteUrl}/sitemap.xml`}}
