import http from 'node:http';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const port=Number(process.env.LEG_REVIEW_PORT||3001);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.gif':'image/gif','.ogg':'audio/ogg'};
http.createServer(async(req,res)=>{
 try{
  if(req.method!=='GET'){res.writeHead(405);res.end();return;}
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  res.setHeader('Cache-Control','no-store');
  if(path==='/roster.json'){
   const folders=await readdir(resolve(root,'output/leg-offset-review'),{withFileTypes:true}),heroes=[];
   for(const folder of folders)if(folder.isDirectory())try{await readFile(resolve(root,'output/leg-offset-review',folder.name,'variants.json'));heroes.push(folder.name);}catch{}
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify(heroes));return;
  }
  const base=path.startsWith('/evidence/')?resolve(root,'output/leg-offset-review'):/^\/(js|assets|img|audio)\//.test(path)?resolve(root,'public'):resolve(root,'tools/leg-offset-review');
  const relative=path.startsWith('/evidence/')?path.slice(10):path==='/'?'index.html':path.slice(1);
  const file=resolve(base,relative);if(!file.startsWith(base+sep))throw Error('Path outside review');
  res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`Hero leg review: http://127.0.0.1:${port}`));
