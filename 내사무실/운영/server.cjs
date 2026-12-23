// 읽기 전용 운영 화면 서버. 내 컴퓨터(127.0.0.1)에서만 열리고, 파일 두 개만 보여 준다.
//   /            → 내사무실/운영.html
//   /state.json  → 내사무실/운영/상태.json
// 그 밖의 주소는 모두 404. 쓰기 요청(POST 등)은 받지 않는다.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const OPS=__dirname,OFFICE=path.dirname(OPS),PORT=Number(process.env.OFFICE_PORT)||8765;
const ROUTES={'/':[path.join(OFFICE,'운영.html'),'text/html; charset=utf-8'],'/state.json':[path.join(OPS,'상태.json'),'application/json; charset=utf-8']};
const server=http.createServer((req,res)=>{
 const base={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,base);return res.end()}
 const p=new URL(req.url,'http://127.0.0.1').pathname;const r=ROUTES[p==='/운영.html'||p==='/index.html'?'/':p];
 if(!r){res.writeHead(404,{...base,'Content-Type':'text/plain; charset=utf-8'});return res.end('없음')}
 fs.readFile(r[0],(err,buf)=>{
  if(err){ if(p==='/state.json'){res.writeHead(200,{...base,'Content-Type':r[1]});return res.end('{}')}
   res.writeHead(500,base);return res.end()}
  res.writeHead(200,{...base,'Content-Type':r[1]});res.end(req.method==='HEAD'?undefined:buf)})});
server.listen(PORT,'127.0.0.1',()=>{
 fs.writeFileSync(path.join(OPS,'server.pid'),String(process.pid));
 console.log('운영 화면: http://127.0.0.1:'+PORT+'/   (이 창을 닫거나 운영-종료.cmd를 실행하면 꺼져요)')});
const bye=()=>{try{fs.unlinkSync(path.join(OPS,'server.pid'))}catch{}process.exit(0)};
process.on('SIGINT',bye);process.on('SIGTERM',bye);
