import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { createApi } from './api.mjs';
if (existsSync('.env') && typeof process.loadEnvFile === 'function') process.loadEnvFile('.env');
const dist=resolve('dist');
if(!existsSync(resolve(dist,'index.html'))) {
  console.error('Run npm run build before npm start.'); process.exit(1);
}
const api=createApi(process.env);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer((req,res)=>api(req,res,()=>{
  if (!['GET','HEAD'].includes(req.method)) {res.writeHead(405);return res.end();}
  let path;
  try {path=resolve(dist,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));}catch{res.writeHead(400);return res.end();}
  if(path!==dist&&!path.startsWith(dist+sep)) {res.writeHead(403);return res.end();}
  if(!existsSync(path)||!statSync(path).isFile()) path=resolve(dist,'index.html');
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
  if(req.method==='HEAD') return res.end();
  createReadStream(path).pipe(res);
}));
const port=Number(process.env.PORT||4173);
server.listen(port,'127.0.0.1',()=>console.log('L7 AI Assistant: http://127.0.0.1:'+port));
