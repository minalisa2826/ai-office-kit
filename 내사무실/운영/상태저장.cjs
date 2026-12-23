// 총괄 전용: 노션에 쓰고 다시 읽은 뒤, 확인된 상태만 상태.json에 저장하고 운영.html을 다시 만든다.
// 사용: node 운영/상태저장.cjs 입력.json      (입력 파일에는 아래 허용 칸만 넣는다)
// 허용 칸 밖의 값(원문 전체, 토큰 등)은 저장하지 않고 버린다.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const OPS=__dirname,FILE=path.join(OPS,'상태.json');
const STAGES=['S01','S02','S03','S04','S05','S06'],STATES=['접수','진행','보류','반려','결재 대기','승인'];
const arg=process.argv[2];if(!arg)throw Error('입력 JSON 파일 경로를 주세요');
const input=JSON.parse(fs.readFileSync(arg,'utf8').replace(/^\uFEFF/,''));
const prev=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,'utf8')):null;
const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n):'';
const url=(v)=>{if(!v)return '';const u=new URL(v);if(u.protocol!=='https:')throw Error('https 링크만 저장해요');return u.href};

const s={
 업무번호:str(input.업무번호,12), 업무명:str(input.업무명,60),
 확인시각:input.확인시각||new Date().toISOString(),
 단계:str(input.단계,3), 담당:str(input.담당,20), 상태:str(input.상태,10),
 메시지:str(input.메시지,80), 인계요약:str(input.인계요약,400),
 산출물링크:url(input.산출물링크), 노션링크:url(input.노션링크), 최종본링크:url(input.최종본링크),
 transfer:input.transfer===true,
 동기화:{성공:input.동기화?input.동기화.성공!==false:true,메시지:str(input.동기화&&input.동기화.메시지,120)}
};
if(!/^[A-Z]\d{2,}$/.test(s.업무번호))throw Error('업무번호 형식 오류 (예: M01)');
if(!STAGES.includes(s.단계))throw Error('단계는 S01~S06');
if(!STATES.includes(s.상태))throw Error('상태는 '+STATES.join(', '));
if(s.상태==='승인'&&!s.최종본링크)throw Error('승인 상태에는 사람이 고른 최종본 링크가 필요해요');
// transfer는 바로 앞 단계에서 다음 단계로 실제로 넘어갈 때만 참
if(s.transfer){const ok=prev&&prev.업무번호===s.업무번호&&STAGES.indexOf(prev.단계)===STAGES.indexOf(s.단계)-1&&s.상태==='진행';if(!ok)s.transfer=false}
const hist=(prev&&prev.업무번호===s.업무번호&&Array.isArray(prev.이력))?prev.이력:[];
const last=hist[hist.length-1];
if(!last||last.단계!==s.단계||last.상태!==s.상태||last.인계요약!==s.인계요약)hist.push({확인시각:s.확인시각,단계:s.단계,담당:s.담당,상태:s.상태,인계요약:s.인계요약});
s.이력=hist.slice(-20);
const tmp=FILE+'.tmp';fs.writeFileSync(tmp,JSON.stringify(s,null,2));fs.renameSync(tmp,FILE);
console.log('상태 저장: '+s.업무번호+' '+s.단계+' '+s.상태+(s.transfer?' (인계 표시)':''));
execFileSync(process.execPath,[path.join(OPS,'build-ops.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[path.join(OPS,'build-ops.cjs'),'--artifact'],{stdio:'inherit'});
console.log('다음: 운영-아티팩트.html을 아티팩트에 다시 게시하세요 (운영/아티팩트.json)');
