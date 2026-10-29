// Plesk Windows / iisnode startup. PORT may be a Windows named pipe.
const http=require('node:http');const next=require('next');
const target=process.env.PORT||'3000';const isNumber=/^\d+$/.test(target);
const app=next({dev:false,dir:__dirname});
app.prepare().then(()=>{const server=http.createServer(app.getRequestHandler());const ready=()=>console.log('CricDive is ready');if(isNumber)server.listen(Number(target),process.env.BIND_HOST||'127.0.0.1',ready);else server.listen(target,ready);}).catch(()=>{console.error('CricDive startup failed. Check the build, Node version and environment.');process.exit(1)});
