// 관제실 화면 코드. build-ops.cjs가 office.html 맨 끝에 넣는다.
// 노션·파일에서 온 문장은 모두 textContent로만 넣는다(HTML로 해석하지 않음). 네트워크 요청은 하지 않는다.
(()=>{'use strict';
const DATA=JSON.parse(document.getElementById('ops-data').textContent);
const RP=DATA.replay,state=DATA.state;
const $=id=>document.getElementById(id);

// ---------- 작은 도우미 ----------
function h(tag,attrs,...kids){const e=document.createElement(tag);if(attrs)for(const[k,v]of Object.entries(attrs)){if(v==null)continue;if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else e.setAttribute(k,v)}for(const c of kids)if(c!=null)e.append(c);return e}
function safeUrl(u){if(typeof u!=='string')return null;try{const x=new URL(u);return['https:','http:'].includes(x.protocol)?x.href:null}catch{return null}}
function link(u,label){const s=safeUrl(u);return s?h('a',{href:s,target:'_blank',rel:'noopener noreferrer',text:label||s}):h('span',{text:label||'(링크 없음)'})}
function fmt(t){if(!t)return '없음';const d=new Date(t);return isNaN(d)?String(t):d.toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}
function inline(text){const out=[];const re=/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;let i=0,m;
 while((m=re.exec(text))){if(m.index>i)out.push(text.slice(i,m.index));const t=m[0];
  if(t.startsWith('**'))out.push(h('b',{text:t.slice(2,-2)}));else if(t.startsWith('`'))out.push(h('code',{text:t.slice(1,-1)}));
  else{const mm=t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);out.push(link(mm[2],mm[1]))}i=re.lastIndex}
 if(i<text.length)out.push(text.slice(i));return out}
function md(text){const box=document.createDocumentFragment();const L=String(text||'').replace(/\r/g,'').split('\n');let i=0;
 while(i<L.length){let s=L[i];
  if(s.startsWith('```')){const buf=[];i++;while(i<L.length&&!L[i].startsWith('```'))buf.push(L[i++]);i++;box.append(h('pre',{text:buf.join('\n')}));continue}
  if(/^#{1,6} /.test(s)){const n=s.match(/^#+/)[0].length;box.append(h(n<=2?'h3':'h4',null,...inline(s.replace(/^#+ /,''))));i++;continue}
  if(s.trim().startsWith('|')){const rows=[];while(i<L.length&&L[i].trim().startsWith('|'))rows.push(L[i++]);
   const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());const tb=h('table');
   rows.forEach((r,k)=>{if(k===1&&/^[\s|:-]+$/.test(r))return;const tr=h('tr');cells(r).forEach(c=>tr.append(h(k===0?'th':'td',null,...inline(c))));tb.append(tr)});box.append(tb);continue}
  if(/^\s*([-*]|\d+\.) /.test(s)){const ol=/^\s*\d+\./.test(s);const list=h(ol?'ol':'ul');while(i<L.length&&/^\s*([-*]|\d+\.) /.test(L[i]))list.append(h('li',null,...inline(L[i++].replace(/^\s*([-*]|\d+\.) /,''))));box.append(list);continue}
  if(!s.trim()||s.trim()==='---'){i++;continue}
  const buf=[];while(i<L.length&&L[i].trim()&&!/^(#|\||```|\s*([-*]|\d+\.) )/.test(L[i]))buf.push(L[i++]);box.append(h('p',null,...inline(buf.join(' '))))}
 return box}
function copyBtn(text,label){const b=h('button',{class:'ops-copy',type:'button',text:label||'문장 복사'});b.onclick=async()=>{try{await navigator.clipboard.writeText(text);b.textContent='복사했어요'}catch{b.textContent='직접 선택해 복사해 주세요'}};return b}

// ---------- 머리띠 ----------
const JOB=RP?RP.업무번호+' '+RP.업무명+' · '+RP.버전:(state?state.업무번호+' '+state.업무명:'진행 중인 업무 없음');
$('sub').textContent=RP?JOB+' 실제 실행 기록을 처음부터 다시 보여 줘요 ('+RP.모드+' 모드 · 교육용 가상 자료)':JOB;
$('notion-pill').textContent='노션 '+((DATA.notion&&DATA.notion.연결상태)||'미연결')+' · 다시 읽어 확인';
$('wf-name').textContent='워크플로 industry-office · 게시 시점 '+fmt(DATA.builtAt)+' 기록';

// ---------- 탭 ----------
const TABS=[['office','관제실'],['order','업무지시'],['rules','관리'],['skills','스킬관리'],['store','저장소 관리'],['status','현황 보고'],['review','결과 리뷰']];
TABS.forEach(([k,l])=>{const b=h('button',{type:'button',role:'tab',class:'tab','data-tab':k,text:l});b.onclick=()=>show(k);$('tabs').append(b)});
function show(k){
 $('tabs').querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===k)));
 const office=k==='office';$('tab-office').hidden=!office;$('tab-other').hidden=office;
 if(!office)$('tab-other').replaceChildren(PANELS[k]());
 try{history.replaceState(null,'','#'+k)}catch{}
}

// ---------- KPI ----------
(function kpis(){const k=RP&&RP.kpi;const items=RP?[
 ['팀원','7명','총괄 1 · 서브에이전트 6',''],
 ['에이전트 실행',k.agents+'회','수집 3 동시 → 분석 → 덱 → 검증',''],
 ['도구 호출',k.tools+'회','읽기·만들기·검사',''],
 ['검증',k.reject?'반려 '+k.reject+' → '+(k.pass?'통과':'진행'):(k.pass?'통과':'-'),'해당 단계만 다시','ok'],
 ['결재함',(state&&state.상태==='결재 대기'?'대기':'-'),'최종 승인은 사람만','ask']]:[['기록','없음','아직 실행 기록이 없어요','']];
 $('kpis').replaceChildren(...items.map(([a,b,c,cls])=>h('div',{class:'kpi '+cls},h('small',{text:a}),h('b',{text:b}),h('span',{text:c}))))})();

// ---------- 관제실 재생 ----------
const STN=[[225,212,.78],[184,376,.88],[149,557,1.00],[879,557,1.00],[844,376,.88],[803,212,.78]];
const canvas=$('room'),draw=makeStation(canvas.getContext('2d'),(w,hh)=>Object.assign(document.createElement('canvas'),{width:w,height:hh}));
const team=RP?RP.team:[{name:'리서치',role:'시장'},{name:'리서치',role:'기업'},{name:'리서치',role:'규제·트렌드'},{name:'분석가',role:'S04'},{name:'제작자',role:'S05 덱'},{name:'검증',role:'fact-checker'}];
const SC=RP&&RP.scenes&&RP.scenes.length?RP.scenes:[{d:999,step:6,core:false,hots:[],done:[],warn:[],bub:[],mon:{},log:[],chat:[],cap:'아직 재생할 실행 기록이 없어요',time:''}];
const STEPS=['채팅 지시','총괄 하달','수집 ×3','분석','덱','검증','결재'];
$('flow').replaceChildren(...STEPS.map(s=>h('li',{text:s})));
let clock=0,si=-1,se=0,speed=1,rejected=false;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pct=(v,max)=>(v/max*100).toFixed(2)+'%';

function bubAt(b){
 const el=h('div',{class:'bub '+(b.kind||'')+(b.at==='core'?' core':'')},document.createTextNode(b.text||''));
 if(b.mon)el.append(h('span',{class:'bmon',text:b.mon}));
 if(b.at==='core'){el.style.left='50%';el.style.top=pct(452,620)}
 else{const[x,y,s]=STN[b.at];el.style.left=pct(x,1028);el.style.top=pct(y-s*150,620)}
 return el}

const chatBox=$('chat');let userMsgs=[];
function msg(m,rec){const me=m.who==='나';const el=h('div',{class:'msg '+(me?'me':'boss')+(rec?' rec':'')},h('small',{text:(me?'나':'총괄')+(m.t?' · '+m.t:'')}));
 el.append(document.createTextNode(m.text));if(m.code){el.append(h('pre',{text:m.code}),copyBtn(m.code,'명령 복사'))}if(m.node)el.append(m.node);return el}
function renderChat(list){chatBox.replaceChildren(...list.map(m=>msg(m,true)),...userMsgs.map(m=>msg(m,false)));chatBox.scrollTop=chatBox.scrollHeight}
let chatLog=[];

const feed=$('feed');
function addLog(e){const li=h('li',{class:e.cls||''},h('time',{text:e.t||''}),h('i',{class:'dot'}),h('div',null,h('b',{text:e.who}),document.createTextNode(e.text)));feed.prepend(li);while(feed.children.length>40)feed.lastChild.remove()}

// 결재함: v01은 이미 결재 대기, 이번 버전은 재생 단계에 따라 상태가 바뀜
const AP=$('approvals');
function renderApprovals(v02,fresh){AP.replaceChildren();
 const no=RP?RP.업무번호:(state&&state.업무번호)||'M01';
 const item=(ver,st,sub,isFresh)=>{const cls=st==='결재 대기'?'ask':st.includes('반려')?'bad':'work';
  const li=h('li',{class:isFresh?'fresh':''},h('div',{class:'ap-top'},h('b',{text:no+' · '+ver}),h('span',{class:'st '+cls,text:st})),h('div',{class:'ap-sub',text:sub}));
  if(st==='결재 대기'){const a=no+' '+ver+' 승인',r=no+' '+ver+' 수정 요청: (고칠 내용)';li.append(h('div',{class:'ap-btns'},copyBtn(a,'승인 문장 복사'),copyBtn(r,'수정 요청 문장 복사'),state&&state.산출물링크&&ver===(RP&&RP.버전)?link(state.산출물링크,'노션 산출물'):null))}
  return li};
 if(RP&&RP.버전!=='v01')AP.append(item(RP.버전,v02||'결재 대기',v02==='결재 대기'?'v2 군단 결과 · 검증 반려 1회 후 통과':'워크플로 진행 중',fresh));
 AP.append(item('v01','결재 대기','v1 순차 실행 결과 · 비교용으로 보존',false));
 AP.append(h('li',null,h('div',{class:'ap-sub',text:'지난 기록(M01)은 Claude Code 대화창에서 결재해요. 이 화면에서 맡긴 업무는 "실시간" 화면의 결재함 버튼으로 결재해요.'})))}

function enter(i){
 si=i;se=0;const s=SC[i];
 if(i===0){feed.replaceChildren();chatLog=[];rejected=false}
 (s.log||[]).forEach(addLog);
 (s.chat||[]).forEach(c=>chatLog.push(Object.assign({t:s.time},c)));renderChat(chatLog);
 if((s.cap||'').includes('반려'))rejected=true;
 renderApprovals(s.v02,!!s.approve);
 const bubs=(s.bub||[]).map(b=>Object.assign({},b,{mon:b.at!=='core'&&s.mon?s.mon[b.at]:null}));
 Object.entries(s.mon||{}).forEach(([k,v])=>{if(!bubs.some(b=>b.at===+k))bubs.push({at:+k,text:'',mon:v})});
 const ov=$('overlay');ov.replaceChildren(...bubs.map(bubAt));
 $('cap-time').textContent=s.time||'';$('cap-text').textContent=s.cap||'';
 [...$('flow').children].forEach((li,k)=>{li.className=k<s.step?'past':k===s.step?'cur'+((s.warn||[]).length?' warn':''):'';
  if(k===5){li.textContent=STEPS[5];if(rejected)li.append(h('em',{text:'반려 1'}))}});
 const tag=$('phase-tag');tag.className='tag'+(s.v02==='결재 대기'?' ask':(s.warn||[]).length?' bad':'');tag.textContent=s.v02||'대기';
 $('live-text').textContent=(paused?'일시정지':'기록 재생')+(s.time?' · '+s.time:'')+' · '+(i+1)+'/'+SC.length;
}
function paint(){const s=SC[si];
 const hand=s.hand?{from:s.hand.from,to:s.hand.to}:null;
 draw(0,clock,team,0,hand,hand?se*(2.7/Math.max(2.8,s.d-.15)):0,'playing',{hots:s.hots||[],done:s.done||[],warn:s.warn||[],core:!!s.core});
}
let prev=0;
function frame(ms){const dt=Math.min(.25,Math.max(0,(ms-prev)/1000));prev=ms;
 if(LV.on){if(!document.hidden)clock+=dt;paintLive();requestAnimationFrame(frame);return}
 if(!paused&&!document.hidden){clock+=dt;se+=dt*speed;if(se>=SC[si].d&&SC.length>1)enter((si+1)%SC.length)}
 paint();requestAnimationFrame(frame)}
function setPause(v){paused=v;$('b-pause').setAttribute('aria-pressed',String(v));$('b-pause').textContent=v?'재생':'일시정지';$('live').classList.toggle('paused',v);if(si>=0)$('live-text').textContent=(v?'일시정지':'기록 재생')+(SC[si].time?' · '+SC[si].time:'')+' · '+(si+1)+'/'+SC.length}
$('b-pause').onclick=()=>setPause(!paused);
$('b-fast').onclick=()=>{speed=speed===1?3:1;$('b-fast').setAttribute('aria-pressed',String(speed===3))};
$('b-restart').onclick=()=>{enter(0)};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();setPause(!paused)}});

// ---------- 채팅 지시: 실제 실행은 live.js의 onChat ----------
$('chat-form').addEventListener('submit',e=>{e.preventDefault();const ta=$('chat-text'),t=ta.value.trim();if(!t)return;ta.value='';onChat(t)});
$('chat-text').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('chat-form').requestSubmit()}});
[['실습 업무 맡기기','국내 반려동물 스마트 급식기 시장을 실습 자료로 분석해서 기업 분석을 더 할 후보 3곳 골라 줘'],['현황 알려 줘','지금 업무 현황 알려 줘'],['이어하기','멈춘 업무 이어서 해 줘'],['중지','중지']].forEach(([l,v])=>{
 const b=h('button',{type:'button',text:l});b.onclick=()=>onChat(v);$('quick').append(b)});

// ---------- 다른 탭 ----------
const PANELS={
 order(){const f=document.createDocumentFragment();
  f.append(h('div',{class:'ops-h',text:'업무지시'}),h('p',{class:'ops-sub',text:'칸을 채우면 한 줄 명령이 만들어져요. 복사해서 Claude Code 대화창에 붙여 넣으면 총괄이 작업지시서를 쓰고 워크플로로 팀원에게 내려보내요.'}));
  const F=[['f-ind','산업명','예: 국내 반려동물 스마트 급식기'],['f-goal','분석 목적','예: 기업 분석을 더 할 후보 3곳 고르기'],['f-year','기간','예: 2021~2026'],['f-area','지역','예: 국내']];
  const form=h('form',{class:'ops-box ops-start'});form.append(h('h3',{text:'한 줄로 업무 시작'}));
  F.forEach(([id,l,ph])=>form.append(h('label',{for:id,text:l}),h('input',{id,placeholder:ph,autocomplete:'off'})));
  const mode=h('select',{id:'f-mode'},h('option',{value:'실습',text:'실습 (가상 자료)'}),h('option',{value:'실제',text:'실제 (브라우저 공개 자료)'}));
  form.append(h('label',{for:'f-mode',text:'모드'}),mode);
  const out=h('pre',{id:'f-out'}),cp=h('button',{class:'ops-copy',type:'submit',text:'명령 복사'});
  const make=()=>{const v=F.map(([id])=>form.querySelector('#'+id).value.replace(/[|\n]/g,' ').trim());out.textContent='/start-job '+[...v,mode.value].join(' | ');return v.every(Boolean)};
  form.addEventListener('input',make);make();
  form.addEventListener('submit',async e=>{e.preventDefault();if(!make()){cp.textContent='빈 칸을 채워 주세요';return}try{await navigator.clipboard.writeText(out.textContent);cp.textContent='복사했어요. 대화창에 붙여 넣으세요'}catch{cp.textContent='위 명령을 직접 선택해 복사해 주세요'}});
  form.append(out,cp);f.append(form);
  const g=h('div',{class:'ops-grid',style:'margin-top:12px'});
  (DATA.지시문||[]).forEach(x=>g.append(h('div',{class:'ops-box'},h('h3',{text:x.제목}),h('pre',{text:x.문장}),copyBtn(x.문장))));
  f.append(g);
  if(DATA.작업지시서)f.append(h('div',{class:'ops-box',style:'margin-top:12px'},h('h3',{text:'현재 업무의 작업지시서 · '+DATA.작업지시서.파일}),md(DATA.작업지시서.본문)));
  f.append(h('div',{class:'ops-box',style:'margin-top:12px'},md(DATA.업무맵)));return f},
 rules(){const f=document.createDocumentFragment();
  f.append(h('div',{class:'ops-h',text:'관리 · 에이전트별 업무 규칙'}),h('p',{class:'ops-sub',text:'규칙을 바꾸려면 대화창에서 "리서치 규칙에 ○○ 추가해 줘"처럼 요청해요. 팀원 권한은 설정 파일의 훅이 실제로 막아요.'}));
  const g=h('div',{class:'ops-grid'});
  g.append(h('div',{class:'ops-box'},h('h3',{text:'총괄 (메인 대화)'}),h('p',{text:'파일: CLAUDE.md "AI 사무실 실습" 절'}),h('details',{class:'ops-more'},h('summary',{text:'규칙 전체 보기'}),md(DATA.총괄규칙))));
  (DATA.agents||[]).forEach(a=>{const kv=h('dl',{class:'ops-kv'});
   [['호출 이름',a.name],['맡는 일',a.description],['모델 (Claude Code)',a.model?{sonnet:'sonnet (기본 수준)',opus:'opus (고급 수준)',haiku:'haiku (빠름)'}[a.model]||a.model:'대화창 모델 따라감'],['쓸 수 있는 도구',a.tools],['연결 스킬',(a.skills||[]).join(', ')],['파일',a.file]].forEach(([k,v])=>kv.append(h('dt',{text:k}),h('dd',{text:v||'-'})));
   g.append(h('div',{class:'ops-box'},h('h3',{text:a.label}),kv,h('details',{class:'ops-more'},h('summary',{text:'규칙 전체 보기'}),md(a.body))))});
  f.append(g);return f},
 skills(){const f=document.createDocumentFragment();
  f.append(h('div',{class:'ops-h',text:'스킬관리'}),h('p',{class:'ops-sub',text:'반복 절차(스킬)와 그 스킬을 쓰는 담당이에요. 수정에서 배운 점은 동의를 받은 뒤에만 스킬에 반영해요.'}));
  const g=h('div',{class:'ops-grid'});
  (DATA.skills||[]).forEach(s=>{const kv=h('dl',{class:'ops-kv'});
   [['스킬 이름',s.name],['언제 쓰나',s.description],['쓰는 담당',(s.usedBy||[]).join(', ')],['파일',s.path]].forEach(([k,v])=>kv.append(h('dt',{text:k}),h('dd',{text:v||'-'})));
   g.append(h('div',{class:'ops-box'},h('h3',{text:s.name}),kv,s.body?h('details',{class:'ops-more'},h('summary',{text:'절차 보기'}),md(s.body)):null))});
  f.append(g);return f},
 store(){const f=document.createDocumentFragment();const n=DATA.notion||{};
  f.append(h('div',{class:'ops-h',text:'저장소 관리'}),h('p',{class:'ops-sub',text:'노션 표와 내 컴퓨터의 산출물 폴더예요. 로컬 파일은 보안상 이 화면에서 열지 않고 이름만 보여 줘요.'}));
  const nb=h('div',{class:'ops-box'},h('h3',{text:'노션 · '+(n.연결상태||'미연결')}));const kv=h('dl',{class:'ops-kv'});
  [['실습 페이지',n.페이지],['업무함',n.업무함],['단계 기록',n.단계기록],['산출물함',n.산출물함]].forEach(([k,v])=>kv.append(h('dt',{text:k}),h('dd',null,v&&v.url?link(v.url,v.title||k):document.createTextNode('미연결'))));
  nb.append(kv);if(n.보기&&n.보기.length)nb.append(h('p',{text:'보기: '+n.보기.join(', ')}));
  const g=h('div',{class:'ops-grid'},nb);
  (DATA.storage||[]).forEach(t=>{const tb=h('table');tb.append(h('tr',null,h('th',{text:'파일'}),h('th',{text:'크기'}),h('th',{text:'수정 시각'})));
   t.files.forEach(x=>tb.append(h('tr',null,h('td',{text:x.name}),h('td',{text:x.size}),h('td',{text:fmt(x.mtime)}))));
   g.append(h('div',{class:'ops-box wide'},h('h3',{text:'산출물 · '+t.번호}),h('p',{text:t.path}),tb))});
  f.append(g);return f},
 status(){const f=document.createDocumentFragment();const s=state;
  f.append(h('div',{class:'ops-h',text:'현황 보고'}),h('p',{class:'ops-sub',text:'노션에 쓰고 다시 읽어 확인한 기록만 보여 줘요. 게시 시점 '+fmt(DATA.builtAt)+' 기준이에요.'}));
  const g=h('div',{class:'ops-grid'});
  const box=h('div',{class:'ops-box'});
  if(!s)box.append(h('h3',{text:'기록 대기'}),h('p',{text:'아직 확인한 업무가 없어요.'}));
  else{box.append(h('h3',{text:s.업무번호+' · '+s.업무명}));const kv=h('dl',{class:'ops-kv'});
   [['단계',s.단계+' · '+s.담당],['상태',s.상태],['인계 요약',s.인계요약],['최근 확인',fmt(s.확인시각)]].forEach(([k,v])=>kv.append(h('dt',{text:k}),h('dd',{text:v||'-'})));
   kv.append(h('dt',{text:'산출물'}),h('dd',null,link(s.산출물링크,'노션 산출물 열기')),h('dt',{text:'최종본'}),h('dd',null,s.최종본링크?link(s.최종본링크,'승인본 열기'):document.createTextNode('아직 승인 전')));box.append(kv)}
  g.append(box);
  if(RP){const tb=h('table');tb.append(h('tr',null,...['담당','단계','끝난 시각','쓴 도구'].map(t=>h('th',{text:t}))));
   RP.runs.forEach(r=>tb.append(h('tr',null,...[r.label,r.phase,r.end,r.tools].map(t=>h('td',{text:t||'-'})))));
   g.append(h('div',{class:'ops-box'},h('h3',{text:'워크플로 실행 기록 · '+RP.버전}),tb,h('p',{class:'ops-note',text:'수집 3명은 동시에 시작했어요. 시각은 한국 시간이에요.'})));
   const pb=h('div',{class:'ops-box'},h('h3',{text:'권한 훅이 막은 일 (덱 작업 중)'}));
   if(RP.blocks.length){const t2=h('table');t2.append(h('tr',null,...['시각','담당','도구','이유'].map(t=>h('th',{text:t}))));RP.blocks.forEach(b=>t2.append(h('tr',null,...[b.time,b.role,b.tool,b.why].map(t=>h('td',{text:t})))));pb.append(t2)}
   else pb.append(h('p',{text:'막힌 일이 없어요.'}));
   pb.append(h('p',{class:'ops-note',text:'제작자는 작업중 폴더와 덱 빌드 폴더에만 쓸 수 있고, 상태·노션·규칙 파일과 외부 전송은 막혀요.'}));g.append(pb)}
  if(s&&s.이력&&s.이력.length){const tb=h('table');tb.append(h('tr',null,...['확인 시각','단계','담당','상태','인계 요약'].map(t=>h('th',{text:t}))));
   s.이력.slice().reverse().forEach(e=>tb.append(h('tr',null,...[fmt(e.확인시각),e.단계,e.담당,e.상태,e.인계요약].map(t=>h('td',{text:t||'-'})))));
   g.append(h('div',{class:'ops-box wide'},h('h3',{text:'최근 단계 기록'}),tb))}
  f.append(g);return f},
 review(){const f=document.createDocumentFragment();const s=state;
  f.append(h('div',{class:'ops-h',text:'결과 리뷰'}),h('p',{class:'ops-sub',text:'승인과 수정 요청은 대화창에서 해요. 사람이 승인한 버전만 최종본 링크에 연결돼요.'}));
  const g=h('div',{class:'ops-grid'});
  if(RP&&RP.cands&&RP.cands.length)g.append(h('div',{class:'ops-box'},h('h3',{text:'기업 분석으로 넘길 후보 3곳'}),h('ol',null,...RP.cands.map(c=>h('li',{text:c}))),h('p',{class:'ops-note',text:'교육용 가상 자료예요. 투자 권유가 아니에요.'})));
  (DATA.review||[]).forEach(r=>g.append(h('div',{class:'ops-box'},h('h3',{text:r.제목}),md(r.본문))));
  f.append(g);return f}
};

/*LIVE*/
// 장면 바로 가기 (확인용, 읽기만)
window.OfficeReplay=Object.freeze({go:i=>enter(Math.max(0,Math.min(SC.length-1,i|0))),scene:()=>si,count:SC.length});

// ---------- 시작 ----------
renderApprovals(SC[0].v02,false);
enter(0);setPause(paused);requestAnimationFrame(t=>{prev=t;requestAnimationFrame(frame)});
const k0=(location.hash||'').slice(1);show(TABS.some(t=>t[0]===k0)?k0:'office');
addEventListener('hashchange',()=>{const k=location.hash.slice(1);if(TABS.some(t=>t[0]===k))show(k)});
})();
