export const siteUrl=(process.env.SITE_URL||'https://cricdive.com').replace(/\/$/,'');
export function canIndex(){const u=new URL(siteUrl);return process.env.INDEXING_ENABLED==='true'&&process.env.DEMO_MODE!=='true'&&u.protocol==='https:'&&!['localhost','127.0.0.1'].includes(u.hostname);}
export function jsonLd(value:unknown){return JSON.stringify(value).replace(/</g,'\\u003c');}
