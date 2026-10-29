import {loadEnvConfig} from '@next/env';
import sql from 'mssql';
import {hash} from 'bcryptjs';
import {randomBytes,randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
loadEnvConfig(process.cwd());
async function main(){
const pool=await sql.connect({server:process.env.DB_SERVER!,port:Number(process.env.DB_PORT||1433),database:process.env.DB_NAME!,user:process.env.DB_USER,password:process.env.DB_PASSWORD,options:{encrypt:process.env.DB_ENCRYPT!=='false',trustServerCertificate:process.env.DB_TRUST_CERTIFICATE==='true'}});
try{
const existing=await pool.request().query('SELECT TOP 1 id FROM Users');
if(existing.recordset.length){console.log('Users already exist; bootstrap skipped.');return;}
const password=randomBytes(18).toString('base64url')+'!9a';const userId=randomUUID();
await pool.request().input('id',userId).input('hash',await hash(password,12)).query("INSERT INTO Users(id,name,email,passwordHash,role) VALUES(@id,'CricDive Admin','admin@cricdive.com',@hash,'admin')");
writeFileSync('LOCAL-ACCESS.txt',`CricDive local administrator\nURL: http://localhost:3000/login\nEmail: admin@cricdive.com\nPassword: ${password}\n\nKeep this file private. Change the password from the dashboard before deployment.\n`);
const stories=[
 ['The game never stops. Neither do we.','Welcome to CricDive, a new home for the stories, numbers and moments that make cricket extraordinary.','CricDive','news','stadium', 'Cricket brings us together, from the first ball of a morning Test to the final over under lights. CricDive is built for the people who follow every moment.','Our editorial promise is simple: original stories, clear sources, and a love for the game. This launch article introduces the platform; it does not report a current match.'],
 ['Beyond the boundary: a guide to reading the game','The small details that change a match, from field placements to the rhythm of an innings.','The Long Read','news','pitch','A score tells you what happened. The field can tell you what might happen next. Watch where the captain places the close catchers and how that changes as the ball gets older.','Follow the contest in phases: the opening spell, the middle overs and the finish. Each asks different questions of the batter and bowler.'],
 ['T20 and T10: small formats, big possibilities','Understanding the pace, tactics and appeal of cricket’s shortest competitions.','Leagues','news','ball','Twenty-over and ten-over cricket reward quick decisions. A quiet over can become a turning point, while a boundary changes both the equation and the field.','CricDive’s league calendar separates these competitions from international fixtures, with start times adjusted to your timezone.'],
 ['Your matchday companion, wherever you are','Explore scorecards, upcoming fixtures and a simpler way to find official viewing information.','Inside CricDive','news','stadium','Use the bottom navigation to move between scores, schedules, leagues and stories. Each fixture has its own match centre.','Broadcaster availability differs by territory. Our watch guide lists verified official links when the editorial team has added them.']
];
for(const [title,excerpt,category,kind,art,p1,p2] of stories){const slug=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');const blocks=[{id:randomUUID(),type:'paragraph',text:p1,url:'',caption:''},{id:randomUUID(),type:'heading',text:'A closer look',url:'',caption:''},{id:randomUUID(),type:'paragraph',text:p2,url:'',caption:''}];await pool.request().input('id',randomUUID()).input('slug',slug).input('title',title).input('excerpt',excerpt).input('category',category).input('kind',kind).input('author',userId).input('blocks',JSON.stringify(blocks)).query("INSERT INTO Articles(id,slug,title,excerpt,category,cover,kind,status,authorId,blocks,publishedAt) VALUES(@id,@slug,@title,@excerpt,@category,'',@kind,'published',@author,@blocks,SYSUTCDATETIME())");}
console.log('Admin and four original launch articles created. Read LOCAL-ACCESS.txt for private login details.');
} finally {await pool.close();}}
main().catch(()=>{console.error('Bootstrap failed. Verify the database configuration.');process.exit(1)});
