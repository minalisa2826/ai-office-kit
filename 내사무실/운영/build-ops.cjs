// 운영.html 만들기: node 운영/build-ops.cjs [--artifact]  (내사무실 폴더에서 실행)
// 자비스 관제실 화면(office.html + office.css + jarvis-engine.js + office.js)에 기록 자료를 넣어
// 내사무실/운영.html(또는 운영-아티팩트.html)을 새로 만든다. 원본 템플릿은 읽지 않는다.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const OPS=__dirname,OFFICE=path.dirname(OPS),ROOT=path.dirname(OFFICE);
const read=(p)=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const exists=(p)=>{try{fs.accessSync(p);return true}catch{return false}};
const readJson=(p,fb)=>exists(p)?JSON.parse(read(p)):fb;

function front(text){text=text.replace(/\r\n/g,"\n");const m=text.match(/^---\n([\s\S]*?)\n---\n?/);const meta={};let body=text;
 if(m){body=text.slice(m[0].length);let key=null;
  for(const line of m[1].split('\n')){const kv=line.match(/^([\w-]+):\s*(.*)$/);
   if(kv){key=kv[1];meta[key]=kv[2]===''?[]:kv[2].replace(/^"|"$/g,'')}
   else if(key&&/^\s*-\s+/.test(line)){if(!Array.isArray(meta[key]))meta[key]=[];meta[key].push(line.replace(/^\s*-\s+/,'').trim())}}}
 return{meta,body:body.trim()}}

// 1) 사무실 설정 (자비스 관제실 한 화면만 씀. 고르는 화면 없음)
const cfg=readJson(path.join(OFFICE,'office.json'));
const esc=(o)=>JSON.stringify(o,null,1).replace(/</g,'\\u003c');

// 2) 화면에 보여 줄 자료 모으기 (원자료 본문, 인증 정보는 넣지 않음)
const state=readJson(path.join(OPS,'상태.json'),null);
const notion=readJson(path.join(OPS,'노션연결.json'),{연결상태:'미연결'});
const agentLabels={'industry-researcher':'리서치 (S02·S03)','industry-analyst':'분석가 (S04)','portfolio-deck-maker':'최종 포트폴리오 제작자 (S05)'};
const agentDir=path.join(ROOT,'.claude','agents');
const agents=(exists(agentDir)?fs.readdirSync(agentDir).filter(f=>f.endsWith('.md')):[]).map(f=>{const {meta,body}=front(read(path.join(agentDir,f)));
 return{file:'.claude/agents/'+f,name:meta.name,label:agentLabels[meta.name]||meta.name,description:meta.description,tools:meta.tools,skills:meta.skills||[],model:meta.model||'',body}});
const usedBy={};agents.forEach(a=>a.skills.forEach(s=>{(usedBy[s]=usedBy[s]||[]).push(a.label)}));
const skillDir=path.join(ROOT,'.claude','skills');
const skills=(exists(skillDir)?fs.readdirSync(skillDir).filter(d=>exists(path.join(skillDir,d,'SKILL.md'))):[]).map(d=>{const {meta,body}=front(read(path.join(skillDir,d,'SKILL.md')));
 return{name:meta.name||d,description:meta.description,path:'.claude/skills/'+d+'/SKILL.md',usedBy:d==='office-director'?['총괄 (메인 대화)']:(usedBy[meta.name||d]||[]),body}});
// 팀원에게 붙였지만 이 폴더에 없는 스킬(내 컴퓨터에 설치한 공용·플러그인 스킬)도 목록에 넣는다
const maker=agents.find(a=>a.name==='portfolio-deck-maker');const deckSkill=maker&&maker.skills.find(s=>s!=='industry-deck-brief');
for(const s of Object.keys(usedBy)){const nm=s.includes(':')?s.split(':').pop():s;if(skills.some(k=>k.name===nm||k.name===s))continue;
 skills.push({name:nm,description:s===deckSkill?'포트폴리오 제작자의 필수 덱 스킬(내 컴퓨터에 설치한 스킬). 이 스킬 그대로 만들되 장 구성은 industry-deck-brief를 우선한다.':'내 컴퓨터에 설치한 스킬',path:'내 컴퓨터의 Claude 스킬 폴더',usedBy:usedBy[s],body:''})}
const claudeMd=exists(path.join(ROOT,'CLAUDE.md'))?read(path.join(ROOT,'CLAUDE.md')):'';
const 총괄규칙=claudeMd.includes('## AI 사무실 실습')?claudeMd.slice(claudeMd.indexOf('## AI 사무실 실습')):'';

const outDir=path.join(OFFICE,'산출물');
const storage=[],review=[];let 작업지시서=null;
if(exists(outDir))for(const d of fs.readdirSync(outDir).sort()){
 const p=path.join(outDir,d);if(!fs.statSync(p).isDirectory()||d.startsWith('_'))continue;
 const files=[];(function walk(dir,pre){for(const f of fs.readdirSync(dir).sort()){const q=path.join(dir,f),st=fs.statSync(q);
  if(st.isDirectory())walk(q,pre+f+'/');else files.push({name:pre+f,size:st.size<1024?st.size+' B':Math.round(st.size/1024)+' KB',mtime:st.mtime.toISOString()})}})(p,'');
 storage.push({번호:d,path:'내사무실/산출물/'+d+'/',files});
 if(state&&state.업무번호===d){
  const brief=files.map(x=>x.name).filter(n=>/-S01-v\d+_.*\.md$/.test(n)).sort().pop();
  if(brief)작업지시서={파일:brief,본문:read(path.join(p,brief))};
  for(const n of files.map(x=>x.name).filter(n=>/(검수|비교|반려).*\.md$/.test(n)))review.push({제목:n,본문:read(path.join(p,n)).slice(0,6000)})}}

const 업무맵=exists(path.join(OFFICE,'업무맵.md'))?read(path.join(OFFICE,'업무맵.md')):'';
const 지시문=[
 {제목:'새 업무 시작 (칸 없이)',문장:'/start-job'},
 {제목:'현황 새로고침',문장:'현황 새로고침'},
 {제목:'중단 후 이어 하기',문장:'내사무실/진행상황.md를 읽고 마지막으로 검증한 단계부터 이어서 진행해 줘. 이미 만든 파일, 노션 표와 기록은 중복 생성하지 마.'},
 {제목:'승인본 다시 찾기',문장:'업무번호 M01의 승인본 링크를 노션 업무함에서 다시 읽어 보여 줘.'}];

const ARTIFACT=process.argv.includes('--artifact');
// 실습용 교육용 가상 자료(작은 파일만): 아티팩트 안의 리서치가 read_file 도구로 읽는다
const vdir=path.join(OFFICE,'가상사례','산업분석'),가상자료={};
if(exists(vdir))for(const f of fs.readdirSync(vdir).sort())if(/\.(csv|md|txt)$/.test(f)&&fs.statSync(path.join(vdir,f)).size<50000)가상자료[f]=read(path.join(vdir,f));
// 학생별 설정(있으면): 화면 기본값에만 쓴다
const S0=readJson(path.join(OFFICE,'설정.json'),null);
const 설정=S0?{사무실이름:S0.사무실이름||'',분야:S0.분야||'',대상:S0.대상||'',모드:S0.모드||'',덱분량:S0.덱분량||'',덱스킬:S0.덱스킬||''}:null;
const data={mode:ARTIFACT?'artifact':'local',설정,builtAt:new Date().toISOString(),state,notion,agents,skills,총괄규칙,업무맵,작업지시서,storage,review,지시문,가상자료};

// 3) 기록 재생 자료: 가장 최근 군단 실행 결과와 실행 기록으로 관제실 장면을 만든다
data.replay=require('./기록재생.cjs')({OFFICE,state,read,exists,readJson});

// 4) 관제실 화면 한 장으로 묶기 (원본 템플릿을 감싸지 않음)
const css=read(path.join(OPS,'office.css')),engine=read(path.join(OPS,'jarvis-engine.js'));
const js=read(path.join(OPS,'office.js')).replace('/*LIVE*/',()=>read(path.join(OPS,'bridge.js')));
const shell=read(path.join(OPS,'office.html'));
let html=shell.replace('/*CSS*/',()=>css)
 .replace('<!--DATA-->',()=>'<script id="ops-data" type="application/json">'+esc(data)+'</script>')
 .replace('/*ENGINE*/',()=>engine).replace('/*APP*/',()=>js);
// 개인 경로 검사: 계정 이름 '낱말'이 아니라 '경로 모양'으로 본다.
// (계정 이름이 user·min·home·test처럼 화면 코드의 평범한 낱말과 겹쳐도 게시본이 만들어지게)
const OS=require('node:os'),reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const ME=reEsc(OS.userInfo().username),HOME=OS.homedir();
const 개인경로=[
 /[A-Za-z]:(?:\\+|\/)Users(?:\\+|\/)/i,                  // C:\Users\ · C:\\Users\\ · C:/Users/
 /\/c\/Users\//i,                                         // Git Bash 모양
 new RegExp('[\\\\/](?:Users|home)(?:\\\\+|\\/)'+ME+'(?![\\w-])','i'), // /home/<계정> · \Users\<계정>
 ...[HOME,HOME.replace(/\\/g,'/'),HOME.replace(/\\/g,'\\\\')].filter(h=>h.length>=6).map(h=>new RegExp(reEsc(h)+'(?![\\w-])','i')),
];
const 걸린것=ARTIFACT?개인경로.find(re=>re.test(html)):null;
if(걸린것)throw Error('게시본에 개인 경로가 들어 있음: 확인 필요 ('+((html.match(걸린것)||[''])[0]).slice(0,40)+')');
const out=path.join(OFFICE,ARTIFACT?'운영-아티팩트.html':'운영.html'),tmp=out+'.tmp';
fs.writeFileSync(tmp,html);fs.renameSync(tmp,out);
console.log(path.basename(out)+' 만듦 ('+Math.round(html.length/1024)+' KB)');
