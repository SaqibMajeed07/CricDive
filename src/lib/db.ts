import 'server-only';
import sql from 'mssql';
const globalDb=globalThis as unknown as {cricPool?:Promise<sql.ConnectionPool>};
export async function db() {
  if(!process.env.DB_PASSWORD) throw new Error('Database is not configured. Run the setup script.');
  if(!globalDb.cricPool) globalDb.cricPool=new sql.ConnectionPool({server:process.env.DB_SERVER||'localhost',port:Number(process.env.DB_PORT||1433),database:process.env.DB_NAME||'CricDrive',user:process.env.DB_USER,password:process.env.DB_PASSWORD,options:{encrypt:process.env.DB_ENCRYPT!=='false',trustServerCertificate:process.env.DB_TRUST_CERTIFICATE==='true'},pool:{max:10,min:0,idleTimeoutMillis:30000},connectionTimeout:10000}).connect().catch(e=>{globalDb.cricPool=undefined;throw e;});
  return globalDb.cricPool;
}
export async function query<T=Record<string,unknown>>(statement:string,params:Record<string,unknown>={}) {const req=(await db()).request(); for(const [key,value] of Object.entries(params)) req.input(key,value);return (await req.query<T>(statement)).recordset;}
export { sql };
