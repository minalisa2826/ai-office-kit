// ===================================================================
// 관제실 ↔ 노션 ↔ Claude Code
// - 이 화면은 지시를 노션 업무함에 "접수"로 적고, 진행을 노션에서 읽어 보여 주고, 사람의 결재를 받는다.
// - 실제 일(수집·분석·덱·검증)은 내 컴퓨터의 Claude Code가 한다: 예약 작업이 노션 업무함을 보고
//   접수 건을 가져가 팀원 서브에이전트로 처리하고, 단계마다 노션에 기록한다(스킬 office-queue).
// - 이 화면은 Claude를 부르지 않는다. 승인은 사람이 결재함 버튼을 두 번 눌러야만 된다.
// office.js 안(같은 범위)에 끼워 넣어 쓴다: h, md, link, addLog, draw, clock, team, bubAt, PANELS, STEPS 등.
// ===================================================================
const LV={on:false,hots:[],done:[],warn:[],core:false,hand:null,h0:0,bubs:{},step:0,cap:'',logs:[]};
let liveChat=[];
let MCP=null,CAPS_READY=false,NOTION_OK=null,LAST_ERR='';
let ROWS=[],STEPLOG={},CUR=null,POLL=null,LAST_SEEN={},READS=0;
const VOF={};for(const k of ['업무함','단계기록','산출물함']){const o=DATA.notion&&DATA.notion[k];if(o&&o.data_source&&o.view)VOF[o.data_source]=o.view}
const DSX={업무함:DATA.notion&&DATA.notion.업무함&&DATA.notion.업무함.data_source,단계기록:DATA.notion&&DATA.notion.단계기록&&DATA.notion.단계기록.data_source,산출물함:DATA.notion&&DATA.notion.산출물함&&DATA.notion.산출물함.data_source};
const ST_NAME=['리서치·시장','리서치·기업','리서치·규제트렌드','분석가','제작자','검증'];
const now=()=>new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
const str=v=>typeof v==='string'&&v.trim().length>0;
const arr=v=>Array.isArray(v)?v:[];
const cut=(s,n)=>{s=String(s==null?'':s);return s.length>n?s.slice(0,n-1)+'…':s};
const J=o=>JSON.stringify(o);
const ago=iso=>{if(!iso)return'';const m=Math.round((Date.now()-new Date(iso).getTime())/60000);return m<1?'방금':m<60?m+'분 전':Math.round(m/60)+'시간 전'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// ---------- 화면: 관제실 그림 ----------
function paintLive(){let hand=null,u=0;
 if(LV.hand){u=(clock-LV.h0)*1.05;if(u<2.7)hand=LV.hand;else LV.hand=null}
 draw(0,clock,team,0,hand,u,'playing',{hots:LV.hots,done:LV.done,warn:LV.warn,core:LV.core})}
function setBub(at,text,kind){LV.bubs[at]={at,text:text||'',kind:kind||'',mon:null};renderBubs()}
function clearBub(at){delete LV.bubs[at];renderBubs()}
function renderBubs(){if(!LV.on)return;$('overlay').replaceChildren(...Object.values(LV.bubs).map(b=>bubAt(b)))}
function flow(step,warn){LV.step=step;LV.flowWarn=!!warn;renderFlow()}
function renderFlow(){if(!LV.on)return;[...$('flow').children].forEach((li,k)=>{li.className=k<LV.step?'past':k===LV.step?'cur'+(LV.flowWarn?' warn':''):'';li.textContent=STEPS[k]})}
function cap(text){LV.cap=text;if(LV.on){$('cap-time').textContent=now();$('cap-text').textContent=text}}
function tag(text,cls){if(!LV.on)return;const t=$('phase-tag');t.className='tag'+(cls?' '+cls:'');t.textContent=text}
function liveLog(who,text,cls){const e={t:now(),who,text,cls};LV.logs.push(e);if(LV.logs.length>80)LV.logs.shift();if(LV.on)addLog(e)}

let WF0=null;
function liveOn(){if(LV.on)return;LV.on=true;document.body.classList.add('is-live');WF0=WF0||$('wf-name').textContent;$('wf-name').textContent='실시간 · 지시는 노션으로, 실제 일은 내 컴퓨터의 Claude Code 팀원이';
 $('live-text').textContent='실시간 관제';$('b-live').textContent='지난 기록 재생';$('live').classList.remove('paused');
 feed.replaceChildren();LV.logs.forEach(addLog);renderLiveChat();renderAll();
 $('cap-time').textContent=now();$('cap-text').textContent=LV.cap||'노션 업무함을 읽는 중이에요'}
function liveOff(){LV.on=false;document.body.classList.remove('is-live');$('b-live').textContent='실시간 관제로';$('work').hidden=true;if(WF0)$('wf-name').textContent=WF0;setPause(false);enter(0);$('sub').textContent='지난 실행 기록(M01 v02)을 처음부터 다시 보여 줘요 · 실시간 관제로 돌아가려면 위 버튼'}

// ---------- 채팅 ----------
function say(who,text,node){const m={who,text,t:now(),node};liveChat.push(m);if(liveChat.length>60)liveChat.shift();renderLiveChat();return m}
function renderLiveChat(){if(!LV.on)return;chatBox.replaceChildren(...liveChat.map(m=>msg(m,false)));chatBox.scrollTop=chatBox.scrollHeight}
function btns(list){const box=h('div',{class:'msg-btns'});list.forEach(([label,fn,cls])=>{const b=h('button',{type:'button',class:'btn'+(cls?' '+cls:''),text:label});
 b.onclick=()=>{box.querySelectorAll('button').forEach(x=>x.disabled=true);fn()};box.append(b)});return box}
function mk(t,fn,cls){const b=h('button',{type:'button',class:'btn sm'+(cls?' '+cls:''),text:t});b.onclick=fn;return b}
function table(head,rows){const t=h('table');t.append(h('tr',null,...head.map(x=>h('th',{text:x}))));rows.forEach(r=>t.append(h('tr',null,...r.map(c=>h('td',{text:c==null?'':String(c)})))));return t}

// ---------- 노션 (실습 페이지 아래 표 3개만) ----------
async function N(tool,input){if(!MCP)throw{code:'no_mcp',message:'이 화면에서는 노션을 쓸 수 없어요'};return MCP.callTool('Notion',tool,input)}
function ntext(r){if(!r)return'';const p=r.payload;let t='';
 if(p&&typeof p==='object'&&typeof p.text==='string')t=p.text;else if(typeof p==='string')t=p;
 else t=arr(r.content).filter(b=>b.type==='text').map(b=>b.text).join('\n')||J(p||'');return t}
function npage(r){const p=r&&r.payload;if(p&&typeof p==='object'&&Array.isArray(p.results))return p;
 for(const t of [ntext(r),...arr(r&&r.content).map(b=>b.text||'')]){try{const o=JSON.parse(t);if(o&&Array.isArray(o.results))return o}catch{}}return null}
function nrows(r){const o=npage(r);return o?o.results:null}
function nErr(e){const c=e&&e.code;return c==='server_not_connected'?'노션 커넥터가 연결돼 있지 않아요. claude.ai 설정 → 커넥터에서 노션을 연결해 주세요.':c==='needs_reauth'?'노션 인증이 만료됐어요. claude.ai 설정 → 커넥터에서 다시 연결해 주세요.':c==='not_in_manifest'||c==='approval_required'||c==='not_granted'?'이 페이지가 노션을 쓰도록 허락이 필요해요. 다시 시도하면 허락 창이 떠요.':c==='blocked_by_policy'?'이 노션 도구는 지금 쓸 수 없어요.':c==='rate_limited'?'노션 호출이 잠시 제한됐어요. 조금 뒤 다시 읽을게요.':'노션 오류: '+((e&&e.message)||c||'알 수 없음')}
async function rowsOf(ds,where,props,limit){let rows;
 if(VOF[ds]){rows=[];let cur=null;for(let i=0;i<5;i++){const data={mode:'view',view_url:VOF[ds],page_size:100,filter_properties:props||'all'};if(cur)data.start_cursor=cur;
   const o=npage(await N('notion-query-data-sources',{data}));READS++;if(!o)throw{message:'노션 표를 읽었지만 형식을 알 수 없어요'};rows.push(...o.results);if(!o.has_more||!o.next_cursor)break;cur=o.next_cursor}}
 else{const data={mode:'rows',data_source_url:ds,limit:limit||100};if(props)data.filter_properties=props;
 const r=await N('notion-query-data-sources',{data});READS++;rows=nrows(r);if(!rows)throw{message:'노션 표를 읽었지만 형식을 알 수 없어요'}}
 return where?rows.filter(x=>Object.entries(where).every(([k,v])=>String(x[k]||'')===v)):rows}
const clean=o=>{const x={};for(const[k,v]of Object.entries(o))if(v!==undefined)x[k]=typeof v==='string'?cut(v,1900):v;return x};
async function nUpdate(url,props){return N('notion-update-page',{page_id:url,command:'update_properties',properties:clean(props)})}
async function rowByUrl(url){const id=String(url).replace(/[^0-9a-f]/gi,'').slice(-32);const rows=await rowsOf(DSX.업무함,null,null,100);return rows.find(x=>String(x.url).replace(/[^0-9a-f]/gi,'').slice(-32)===id)}
const noNum=s=>{const m=String(s||'').match(/M(\d+)/);return m?+m[1]:0};

// ---------- 노션에서 읽기 (주기적으로) ----------
const ACTIVE=['접수','진행','수정 요청'];
async function refresh(quiet){
 if(!MCP)return;
 try{
  const rows=await rowsOf(DSX.업무함,null,['업무명','업무번호','상태','현재 단계','작업 시각','지시 원문','대상','모드','질문','답변','수정 요청','PPT','최종본 링크','결재 메모'],100);
  ROWS=rows.map(x=>({url:x.url,업무명:x.업무명||'',no:x.업무번호||'',상태:x.상태||'',단계:x['현재 단계']||'',시각:x['date:작업 시각:start']||x['작업 시각']||'',원문:x['지시 원문']||'',대상:x.대상||'',모드:x.모드||'',질문:x.질문||'',답변:x.답변||'',수정:x['수정 요청']||'',PPT:x.PPT,최종본:x['최종본 링크']||'',메모:x['결재 메모']||''}))
   .sort((a,b)=>noNum(b.no)-noNum(a.no));
  NOTION_OK=true;LAST_ERR='';
  const pick=ROWS.find(r=>ACTIVE.includes(r.상태))||ROWS.find(r=>r.상태==='보류'||r.상태==='결재 대기')||ROWS[0]||null;
  const prev=CUR;CUR=pick;
  if(CUR&&CUR.no)await loadSteps(CUR.no);
  diffLog(prev);renderAll();
 }catch(e){NOTION_OK=false;LAST_ERR=nErr(e);if(!quiet)liveLog('관제실',LAST_ERR,'bad');renderAll()}}
async function loadSteps(no){try{const rows=await rowsOf(DSX.단계기록,{업무번호:no},['기록명','업무번호','담당','역할','상태','인계 요약','다음 담당','반려 사유'],100);
 STEPLOG[no]=rows.map(x=>({url:x.url,기록명:x.기록명||'',담당:x.담당||'',역할:x.역할||'',상태:x.상태||'',요약:x['인계 요약']||'',다음:x['다음 담당']||'',반려:x['반려 사유']||''})).sort((a,b)=>a.기록명.localeCompare(b.기록명))}catch(e){}}
// 바뀐 것만 로그·말풍선·인계 애니메이션으로
function diffLog(prev){
 for(const r of ROWS){const k=r.no||r.url;const old=LAST_SEEN[k];const sig=r.상태+'|'+r.단계;
  if(old&&old!==sig){liveLog('Claude Code',r.no+' · '+r.상태+(r.단계?' · '+r.단계:''),r.상태==='보류'?'bad':r.상태==='결재 대기'?'ok':'');
   if(r.상태==='결재 대기')say('총괄',r.no+' '+r.업무명+'이(가) 결재 대기예요. 결재함에서 노션의 PPT를 열어 보고 승인하거나 수정을 요청해 주세요.');
   if(r.상태==='보류'&&r.질문&&!str(r.답변))say('총괄',r.no+' 보류 · 질문: '+r.질문+' — 채팅에 답을 쓰면 노션에 적고 Claude Code가 이어 가요.')}
  LAST_SEEN[k]=sig}
 if(CUR){const steps=STEPLOG[CUR.no]||[];const key='steps:'+CUR.no;const n=steps.length;const was=LAST_SEEN[key];
  if(was!=null&&n>was){steps.slice(was).forEach(s=>liveLog(s.담당||'총괄',s.기록명+' · '+s.상태+(s.요약?' · '+cut(s.요약,80):''),'ok'));
   const from=stationOf(steps[n-1]&&steps[n-1].담당,steps[n-1]&&steps[n-1].기록명),to=stationOf('',CUR.단계);if(from>=0&&to>=0&&from!==to){LV.hand={from,to};LV.h0=clock}}
  LAST_SEEN[key]=n}}
// 담당·단계 글자 → 관제실 자리 번호
function stationOf(who,txt){const t=(who||'')+' '+(txt||'');
 if(/검증|fact/.test(t))return 5;if(/제작|덱|S05/.test(t))return 4;if(/분석가|S04|분석 시트/.test(t))return 3;if(/규제|트렌드/.test(t))return 2;if(/기업|S03/.test(t))return 1;if(/리서치|시장|S02|수집/.test(t))return 0;return -1}
function flowOf(r){if(!r)return 0;const t=r.단계||'';if(r.상태==='접수')return 1;if(r.상태==='결재 대기'||r.상태==='승인')return 6;
 if(/검증/.test(t))return 5;if(/제작|덱|S05/.test(t))return 4;if(/분석가|S04/.test(t))return 3;if(/리서치|수집|S02|S03/.test(t))return 2;if(/S06|검수|결재/.test(t))return 6;return 1}

// ---------- 화면 갱신 ----------
function renderAll(){if(!LV.on)return;renderScene();renderLiveApprovals();renderKpis();renderLiveChat()}
function renderScene(){const r=CUR;LV.bubs={};LV.hots=[];LV.done=[];LV.warn=[];LV.core=false;
 if(!MCP){cap('이 화면에서는 노션을 쓸 수 없어요 · claude.ai에 로그인해 열어 주세요');tag('연결 없음','bad');flow(0);renderBubs();return}
 if(NOTION_OK===false){cap(LAST_ERR);tag('노션 읽기 실패','bad');flow(0,true);renderBubs();return}
 if(!r){cap('업무가 없어요 · 채팅이나 업무지시로 맡기면 노션 업무함에 접수돼요');tag('대기');flow(0);setBub('core','지시를 기다려요');return}
 const steps=STEPLOG[r.no]||[];const doneSt=new Set(steps.filter(s=>s.상태==='완료').map(s=>stationOf(s.담당,s.기록명)).filter(x=>x>=0));
 if(steps.some(s=>/S02/.test(s.기록명)))doneSt.add(0);if(steps.filter(s=>/S03/.test(s.기록명)).length)[1,2].forEach(x=>doneSt.add(x));
 LV.done=[...doneSt];const f=flowOf(r);flow(f,r.상태==='보류');
 $('sub').textContent=r.no+' '+r.업무명.replace(/^M\d+\s*/,'')+(r.모드?' · '+r.모드+' 모드':'')+(r.대상?' · 대상: '+r.대상:'');
 const stale=r.시각&&(Date.now()-new Date(r.시각).getTime())>60*60000;
 if(r.상태==='접수'){LV.core=true;setBub('core','접수됨 · Claude Code가 가져가기를 기다려요','ask');tag('접수','ask');cap(r.no+' 접수 · 내 컴퓨터의 Claude Code 예약 작업이 몇 분 안에 가져가요')}
 else if(r.상태==='진행'||r.상태==='수정 요청'){
  const st=stationOf('',r.단계);
  if(/리서치 3명|동시/.test(r.단계)){[0,1,2].forEach(i=>{if(!doneSt.has(i)){LV.hots.push(i);setBub(i,'수집 중')}})}
  else if(st>=0){LV.hots.push(st);LV.done=LV.done.filter(x=>x!==st);setBub(st,cut(r.단계.split('·').slice(1).join('·')||r.단계,40))}
  else{LV.core=true;setBub('core',cut(r.단계||'총괄이 일하는 중',44))}
  tag(r.상태==='수정 요청'?'수정 요청 접수':stale?'멈춘 듯함':'진행','');
  cap(r.no+' · '+(r.단계||'진행')+(r.시각?' · 마지막 기록 '+ago(r.시각):'')+(stale?' · 1시간 넘게 기록이 없어요. 컴퓨터와 Claude 앱이 켜져 있는지 확인해 주세요':''))}
 else if(r.상태==='보류'){LV.core=true;setBub('core','보류 · '+cut(r.질문||r.단계||'사람 확인 필요',40),'bad');tag('보류','bad');cap(r.no+' 보류'+(r.질문?' · 질문: '+r.질문:''))}
 else if(r.상태==='결재 대기'){LV.done=[0,1,2,3,4,5];LV.core=true;setBub('core','결재함에 올렸어요 · 승인은 사람만','ask');tag('결재 대기','ask');cap(r.no+' 결재 대기 · 결재함에서 확인해 주세요')}
 else if(r.상태==='승인'){LV.done=[0,1,2,3,4,5];setBub('core',r.no+' 승인됨','ok');tag('승인','');cap(r.no+' 승인됨 (사람)')}
 else{tag(r.상태||'-','');cap(r.no+' '+r.상태)}
 renderBubs()}

// ---------- 접수: 노션 업무함에 한 줄 ----------
async function intake(원문,o){
 if(!MCP){say('총괄','이 화면에서는 노션을 쓸 수 없어서 접수할 수 없어요. claude.ai에 로그인한 상태로 열어 주세요.');return}
 const busy=ROWS.find(r=>r.상태==='접수'&&r.원문===원문);if(busy){say('총괄','같은 지시가 이미 '+busy.no+'로 접수돼 있어요.');return}
 await refresh(true);
 const no='M'+String(Math.max(0,...ROWS.map(r=>noNum(r.no)))+1).padStart(2,'0');
 const title=no+' '+cut(o.업무명||원문.replace(/\s+/g,' '),32);
 const mode=o.모드||(/실제|공개 ?웹|실데이터/.test(원문)?'실제':'실습');
 const th=say('총괄','노션 업무함에 '+no+'로 접수하는 중…');
 try{const r=await N('notion-create-pages',{parent:{data_source_id:DSX.업무함.replace('collection://','')},pages:[{properties:clean({업무명:title,업무번호:no,상태:'접수','지시 원문':cut(원문,1900),대상:o.대상||'',모드:mode,목표:o.목적||'',기초자료:o.기초자료?cut(o.기초자료,1900):undefined})}]});
  const t=ntext(r)+J(r&&r.payload||'');const url=(t.match(/https:\/\/(?:app\.notion\.com\/p\/|www\.notion\.so\/)[A-Za-z0-9\-]+/)||[])[0];
  liveChat.splice(liveChat.indexOf(th),1);
  const back=url?await rowByUrl(url).catch(()=>null):null;
  const ok=!!(back&&back.업무번호===no&&back.상태==='접수');
  liveLog('관제실','노션 업무함에 '+no+' 접수'+(ok?' · 다시 읽어 확인함':' · 다시 읽기에서 못 찾음(확인 필요)'),ok?'ok':'bad');
  say('총괄',no+'로 접수했어요'+(ok?' (노션에서 다시 읽어 확인)':'')+'. 내 컴퓨터의 Claude Code가 몇 분 안에 가져가서 리서치 1명 → 분석가 → 제작자(덱 스킬) → 검증 순서로 일해요. 진행은 여기서 그대로 보여요. 컴퓨터와 Claude 앱이 켜져 있어야 해요.',
   url?btns([['접수 취소',()=>cancelIntake(no,url)],['노션에서 보기',()=>window.open(url,'_blank','noopener')]]):null);
  await refresh(true);startPoll()}
 catch(e){liveChat.splice(liveChat.indexOf(th),1);say('총괄','접수하지 못했어요: '+nErr(e))}}
async function cancelIntake(no,url){try{const r=await rowByUrl(url);if(!r||r.상태!=='접수'){say('총괄',no+'는 이미 Claude Code가 가져가서 취소할 수 없어요. 결재 때 수정 요청을 해 주세요.');return}
 await nUpdate(url,{상태:'반려','결재 메모':'사람이 접수를 취소함 ('+new Date().toLocaleString('ko-KR')+')'});const b=await rowByUrl(url);
 say('총괄',no+' 접수를 취소했어요'+(b&&b.상태==='반려'?' (노션에서 다시 읽어 확인)':' — 다시 읽기에서 확인하지 못했어요(확인 필요)')+'.');refresh(true)}catch(e){say('총괄','취소하지 못했어요: '+nErr(e))}}

// ---------- 결재 (사람만) ----------
// 결재할 버전 = 그 업무의 S05 산출물 중 가장 높은 버전 (단계 기록도 함께 본다)
async function deckOf(no){let rows=[];try{rows=await rowsOf(DSX.산출물함,{업무번호:no},['산출물명','업무번호','버전','담당','상태'],100)}catch{}
 await loadSteps(no);const vs=[...rows.map(x=>x.버전||(String(x.산출물명).match(/-(v\d+)/)||[])[1]),...(STEPLOG[no]||[]).map(x=>(x.기록명.match(/-(v\d+)/)||[])[1])].filter(Boolean).sort();
 const ver=vs.pop()||'v01';const d=rows.filter(x=>/S05/.test(x.산출물명||'')&&((x.버전||'')===ver||String(x.산출물명).includes(ver))).sort((a,b)=>String(a.산출물명).localeCompare(String(b.산출물명))).pop();
 return{ver,url:d?d.url:null}}
async function approve(r){
 const fresh=await rowByUrl(r.url).catch(()=>null);if(!fresh||fresh.상태!=='결재 대기'){say('총괄',r.no+'는 지금 결재 대기가 아니라서 승인할 수 없어요.');return}
 const{ver,url:deck}=await deckOf(r.no);const final=deck||r.url;
 try{await nUpdate(r.url,{상태:'승인',결재자:'본인 (관제실 결재함 버튼)','결재 메모':ver+' 승인 · '+new Date().toLocaleString('ko-KR'),'최종본 링크':final});
  if(deck)await nUpdate(deck,{상태:'승인본'});
  const recTitle=r.no+'-승인-'+ver;const has=await rowsOf(DSX.단계기록,{기록명:recTitle},['기록명'],100).catch(()=>[]);
  if(!has.length)await N('notion-create-pages',{parent:{data_source_id:DSX.단계기록.replace('collection://','')},pages:[{properties:clean({기록명:recTitle,업무번호:r.no,담당:'총괄',역할:'사람 결재 반영',입력:'본인 승인 (관제실 결재함)',상태:'승인','인계 요약':ver+' 승인본을 최종본 링크에 연결','다음 담당':'기업 분석(사람)',산출물:final,'연결 업무':J([r.url])})}]});
  const b=await rowByUrl(r.url);const ok=b&&b.상태==='승인'&&String(b['최종본 링크']||'')===final;
  liveLog('나','결재함에서 '+r.no+' '+ver+' 승인','ok');
  say('총괄','노션 업무함을 다시 읽었어요: 상태 승인, 최종본 링크 연결'+(ok?' 확인했어요.':' — 링크가 보이지 않아 확인 필요예요.'),link(final,'최종본 열기'))}
 catch(e){say('총괄','승인을 노션에 적지 못했어요: '+nErr(e))}
 refresh(true)}
async function requestRevision(r,text){
 try{const fresh=await rowByUrl(r.url);if(!fresh||!['결재 대기','승인','보류'].includes(fresh.상태)){say('총괄',r.no+'는 지금 수정 요청을 받을 수 있는 상태가 아니에요('+(fresh&&fresh.상태||'?')+').');return}
  await nUpdate(r.url,{상태:'수정 요청','수정 요청':text,'결재 메모':'수정 요청 · '+new Date().toLocaleString('ko-KR')});const b=await rowByUrl(r.url);
  say('총괄',r.no+' 수정 요청을 노션에 적었어요'+(b&&b.상태==='수정 요청'?' (다시 읽어 확인)':' (확인 필요)')+'. Claude Code가 지난 버전은 그대로 두고 필요한 단계부터 새 버전으로 다시 해요.');refresh(true);startPoll()}
 catch(e){say('총괄','수정 요청을 적지 못했어요: '+nErr(e))}}
async function answer(r,text){
 try{await nUpdate(r.url,{답변:text});const b=await rowByUrl(r.url);
  say('총괄',r.no+' 질문에 대한 답을 노션에 적었어요'+(b&&b.답변===text?' (다시 읽어 확인)':' (확인 필요)')+'. Claude Code가 다음 확인 때 이 답을 반영해 이어 가요.');refresh(true);startPoll()}
 catch(e){say('총괄','답을 적지 못했어요: '+nErr(e))}}

// ---------- 결재함 ----------
function renderLiveApprovals(){if(!LV.on)return;AP.replaceChildren();
 if(!ROWS.length)AP.append(h('li',null,h('div',{class:'ap-sub',text:MCP?'노션 업무함에 업무가 없어요. 채팅이나 업무지시로 맡겨 보세요.':'노션을 읽을 수 없는 화면이에요.'})));
 ROWS.slice(0,8).forEach(r=>{const st=r.상태;const cls=st==='결재 대기'?'ask':st==='보류'?'bad':st==='승인'?'ok':st==='반려'?'':'work';
  const li=h('li',{class:r===CUR&&st==='결재 대기'?'fresh':''},h('div',{class:'ap-top'},h('b',{text:r.no||'-'}),h('span',{class:'st '+cls,text:st+(ACTIVE.includes(st)&&r.단계?' · '+cut(r.단계,24):'')})),
   h('div',{class:'ap-sub',text:cut(r.업무명.replace(/^M\d+\s*/,''),60)+(r.대상?' · 대상 '+r.대상:'')+(r.시각?' · '+ago(r.시각):'')}));
  if(st==='보류'&&r.질문)li.append(h('div',{class:'ap-sub',text:'질문: '+r.질문+(str(r.답변)?' · 답: '+cut(r.답변.replace(/^\(반영됨\)\s*/,''),60):'')}));
  const b=h('div',{class:'ap-btns'});
  b.append(mk('작업물',()=>showWork(r)));
  const hasPpt=arr(r.PPT).length||(typeof r.PPT==='string'&&r.PPT.length>2);
  if(hasPpt)b.append(link(r.url,'PPT 받기(노션)'));
  if(st==='결재 대기'){const a=mk('승인',()=>{if(a.dataset.arm){approve(r)}else{a.dataset.arm='1';a.textContent='한 번 더 누르면 승인돼요';setTimeout(()=>{delete a.dataset.arm;a.textContent='승인'},6000)}},'btn-y');
   b.append(a,mk('수정 요청',()=>textForm(li,'고칠 내용 (예: 투자 심사역용으로 리스크 장을 늘려 줘)','수정 요청 보내기',t=>requestRevision(r,t))))}
  if(st==='보류'&&!str(r.답변))b.append(mk('답하기',()=>textForm(li,'질문에 대한 답','답 보내기',t=>answer(r,t))));
  if(st==='승인'&&r.최종본)b.append(link(r.최종본,'최종본(노션)'));
  li.append(b);AP.append(li)});
 AP.append(h('li',null,h('div',{class:'ap-sub',text:'승인 버튼은 사람이 직접 두 번 눌러야 돼요. 승인한 버전만 노션 업무함의 최종본 링크에 연결하고 다시 읽어 확인해요. Claude Code 팀원과 총괄은 승인·발송·외부 공개를 하지 않아요.'})))}
function textForm(li,ph,label,fn){if(li.querySelector('.rv'))return;const ta=h('textarea',{class:'rv',rows:'2',placeholder:ph});
 li.append(ta,h('div',{class:'ap-btns'},mk(label,()=>{const t=ta.value.trim();if(!t){ta.focus();return}ta.disabled=true;fn(t)},'btn-y')));ta.focus()}

// ---------- 작업물 패널: 노션 단계 기록 ----------
async function showWork(r){const box=$('work');if(!box)return;box.hidden=false;$('work-title').textContent=r.no+' 작업물 · '+r.업무명.replace(/^M\d+\s*/,'');
 const body=$('work-body');$('work-tabs').replaceChildren();body.replaceChildren(h('p',{text:'노션 단계 기록을 읽는 중…'}));
 await loadSteps(r.no);const steps=STEPLOG[r.no]||[];body.replaceChildren();
 body.append(h('p',{class:'ops-note',text:'아래는 Claude Code 팀원이 단계마다 노션에 남긴 기록이에요. 각 산출물 전문과 PPT 파일은 노션에서 열어 보세요.'}),
  h('div',{class:'ap-btns'},link(r.url,'노션 업무함 행 열기 (PPT 파일 포함)')));
 if(r.원문)body.append(h('h4',{text:'지시 원문'}),h('p',{text:r.원문}));
 if(steps.length){const t=h('table');t.append(h('tr',null,...['기록명','담당','상태','인계 요약',''].map(x=>h('th',{text:x}))));
  steps.forEach(s=>t.append(h('tr',null,h('td',{text:s.기록명}),h('td',{text:s.담당}),h('td',{text:s.상태}),h('td',{text:cut(s.요약||s.반려,200)}),h('td',null,link(s.url,'열기')))));body.append(t)}
 else body.append(h('p',{text:'아직 단계 기록이 없어요. Claude Code가 가져가면 단계마다 여기에 쌓여요.'}));
 box.scrollIntoView({behavior:'smooth',block:'nearest'})}

// ---------- 채팅 지시 ----------
const STATUS_RE=/^(현황|진행|상태|어디까지|어떻게 ?돼|지금 ?업무|업무 ?현황)/;
const ORDER_RE=/(분석|산업|시장|덱|포트폴리오|조사|리서치|보고서|맡|해 ?줘|골라|만들어)/;
function statusText(){if(!ROWS.length)return'노션 업무함에 업무가 없어요.';return ROWS.slice(0,5).map(r=>r.no+' · '+r.상태+(r.단계?' · '+r.단계:'')+(r.시각?' · '+ago(r.시각):'')).join('\n')}
async function onChat(t){liveOn();say('나',t);
 if(STATUS_RE.test(t)||t==='새로 읽기'){await refresh();say('총괄','노션 업무함을 방금 다시 읽었어요.\n'+statusText());return}
 const q=ROWS.find(r=>r.상태==='보류'&&str(r.질문)&&!str(r.답변));
 if(q&&!/^새 ?업무|^새로 ?맡/.test(t)){return answer(q,t)}
 if(/승인/.test(t)&&!ORDER_RE.test(t.replace(/승인/g,''))){const r=ROWS.find(x=>x.상태==='결재 대기');say('총괄',r?'승인은 사람이 결재함의 승인 버튼을 직접 두 번 눌러야 돼요. '+r.no+'가 결재 대기예요.':'지금 결재 대기인 업무가 없어요.');return}
 if(/수정|고쳐|바꿔/.test(t)){const r=ROWS.find(x=>x.상태==='결재 대기')||ROWS.find(x=>x.상태==='승인');if(r){say('총괄',r.no+'에 수정 요청으로 보낼게요.');return requestRevision(r,t)}}
 if(ORDER_RE.test(t)&&t.length>=8)return intake(t,{});
 say('총괄','업무를 맡기려면 산업과 목적을 적어 주세요. 예: "국내 반려동물 스마트 급식기 시장을 실습 자료로 분석해서 채용 면접관에게 보여 줄 후보 3곳 덱 만들어 줘". "현황"이라고 쓰면 노션에서 진행을 다시 읽어 알려 줘요.')}

// ---------- 업무지시 탭 ----------
PANELS.order=function(){const f=document.createDocumentFragment();
 f.append(h('div',{class:'ops-h',text:'업무지시'}),h('p',{class:'ops-sub',text:'칸을 채우고 "노션에 접수"를 누르면 노션 업무함에 한 줄이 생겨요. 내 컴퓨터의 Claude Code가 몇 분 안에 가져가 팀원 서브에이전트(리서치 1명 최소 조사 → 분석가 → 제작자 → 검증)로 일하고, 단계마다 노션에 기록해요. 관제실 탭에서 진행이 보여요.'}));
 const SET=DATA.설정||{};
 const F=[['f-ind','산업명','예: 국내 반려동물 스마트 급식기',SET.분야||'국내 반려동물 스마트 급식기'],['f-goal','분석 목적','예: 기업 분석을 더 할 후보 3곳 고르기','기업 분석을 더 할 후보 기업 3곳 고르기'],['f-aud','대상 (덱을 볼 사람)','예: 채용 면접관, 투자 심사역, 경영진, 수강생',SET.대상||'채용 면접관'],['f-year','기간','예: 2021~2026','2021~2026'],['f-area','지역','예: 국내','국내']];
 const form=h('form',{class:'ops-box ops-start'});form.append(h('h3',{text:'노션에 접수'}));
 F.forEach(([id,l,ph,v])=>{form.append(h('label',{for:id,text:l}));const i=h('input',{id,placeholder:ph,autocomplete:'off'});i.value=v;form.append(i)});
 const mode=h('select',{id:'f-mode'},h('option',{value:'실습',text:'실습 (교육용 가상 자료)'}),h('option',{value:'실제',text:'실제 (공개 웹 자료 · Claude Code가 브라우저로)'}));
 if(SET.모드==='실제')mode.value='실제';
 form.append(h('label',{for:'f-mode',text:'모드'}),mode);
 const qa=h('textarea',{id:'f-q',rows:'3',placeholder:'꼭 답할 질문 3개 (한 줄에 하나, 비우면 총괄이 정해요)'});form.append(h('label',{for:'f-q',text:'꼭 답할 질문'}),qa);
 const pages=h('input',{id:'f-pages',placeholder:'예: 10~12장',autocomplete:'off'});if(SET.덱분량)pages.value=SET.덱분량;form.append(h('label',{for:'f-pages',text:'덱 분량'}),pages);
 const base=h('textarea',{id:'f-base',rows:'4',placeholder:'갖고 있는 자료를 붙여 넣으세요 (숫자·출처·링크). 없으면 "없음". 비우면 Claude Code가 먼저 물어봐요.'});form.append(h('label',{for:'f-base',text:'기초자료 (리서치가 가장 먼저 씀)'}),base);
 form.append(h('p',{class:'ops-note',text:'실제 고객 정보, 사내 문서, 비밀번호는 적지 마세요. 실습 모드는 교육용 가상 자료만 써요.'}));
 const go=h('button',{class:'btn-y big',type:'submit',text:'노션에 접수'}),msgEl=h('p',{class:'ops-note'});form.append(go,msgEl);
 form.addEventListener('submit',e=>{e.preventDefault();const v=F.map(([id])=>form.querySelector('#'+id).value.trim());
  if(!v[0]||!v[1]){msgEl.textContent='산업명과 분석 목적은 꼭 채워 주세요. 목적이 모호하면 Claude Code 총괄이 보류하고 질문해요.';return}
  if(!MCP){msgEl.textContent='이 화면에서는 노션을 쓸 수 없어요. claude.ai에 로그인한 상태로 열어 주세요.';return}
  const qs=qa.value.split('\n').map(x=>x.trim()).filter(Boolean);
  const 원문=['[업무지시 탭]','산업: '+v[0],'분석 목적: '+v[1],'대상: '+(v[2]||'(총괄이 목적에서 정함)'),'기간: '+(v[3]||'-'),'지역: '+(v[4]||'-'),'모드: '+mode.value,'덱 분량: '+(pages.value.trim()||'(총괄이 대상에 맞춰 정함)'),qs.length?'꼭 답할 질문:\n'+qs.map((x,i)=>(i+1)+'. '+x).join('\n'):''].filter(Boolean).join('\n');
  show('office');say('나','[업무지시] '+v[0]+' · '+v[1]+' · 대상 '+(v[2]||'-')+' · '+mode.value);intake(원문,{업무명:v[0]+' 산업분석',목적:v[1],대상:v[2],모드:mode.value,기초자료:base.value.trim()})});
 f.append(form,h('div',{class:'ops-box',style:'margin-top:12px'},md(DATA.업무맵)));return f};
// 관리 탭: 실제 일은 Claude Code 팀원 파일이 정한다는 안내를 맨 위에
const _rules=PANELS.rules;PANELS.rules=function(){const f=_rules.call(PANELS);
 const box=h('div',{class:'ops-box model-box',style:'margin-bottom:12px'},h('h3',{text:'일하는 곳과 모델'}),
  h('p',{text:'실제 일은 내 컴퓨터의 Claude Code가 해요. 예약 작업 "산업분석 사무실 작업 처리"가 노션 업무함을 확인해 접수 건을 가져가고, 아래 팀원 서브에이전트에게 단계별로 맡겨요. 팀원별 모델은 .claude/agents 파일의 model 칸이 정해요.'}),
  table(['팀원','모델'],(DATA.agents||[]).map(a=>[a.name,a.model||'대화창 모델 따라감'])),
  h('p',{class:'ops-note',text:'컴퓨터가 꺼져 있거나 Claude 앱이 닫혀 있으면 접수 건이 기다려요. 다시 켜면 이어서 가져가요. 자동 진행 규칙(숫자 차이 표시, 접근 필요 빈칸, 검증 반려 재작업 등)은 CLAUDE.md 4절을 따르고, 처리한 내용은 검수 결과의 "자동 진행으로 처리한 것"에 남아요.'}));
 f.prepend(box);return f};
// 현황 보고 탭: 노션 업무함을 맨 위에
const _status=PANELS.status;PANELS.status=function(){const f=_status();
 if(ROWS.length){const tb=table(['업무','상태','현재 단계','마지막 기록','대상','모드'],ROWS.slice(0,12).map(r=>[r.no+' '+r.업무명.replace(/^M\d+\s*/,''),r.상태,r.단계,r.시각?ago(r.시각):'',r.대상,r.모드]));
  f.prepend(h('div',{class:'ops-h',text:'노션 업무함 (방금 읽은 값)'}),h('div',{class:'ops-box',style:'margin-bottom:12px'},tb,mk('다시 읽기',()=>refresh().then(()=>show('status')))))}return f};

// ---------- KPI ----------
function renderKpis(){if(!LV.on)return;const r=CUR;const steps=r?(STEPLOG[r.no]||[]):[];
 const items=[['업무',r?r.no:'대기',r?cut(r.업무명.replace(/^M\d+\s*/,''),22):'채팅이나 업무지시로 맡기기',''],['상태',r?r.상태:'-',r&&r.단계?cut(r.단계,24):'-',''],
  ['Claude Code',r&&r.시각?ago(r.시각):'-','마지막으로 노션에 기록한 때',''],['노션 기록',steps.length+'건','이 업무의 단계 기록','ok'],
  ['결재함',ROWS.filter(x=>x.상태==='결재 대기').length+'건','최종 승인은 사람만','ask']];
 $('kpis').replaceChildren(...items.map(([a,b,c,cls])=>h('div',{class:'kpi '+cls},h('small',{text:a}),h('b',{text:b}),h('span',{text:c}))))}

// ---------- 주기적으로 다시 읽기 (진행 중이면 1분, 아니면 5분, 화면이 숨으면 쉼) ----------
function startPoll(){clearTimeout(POLL);const tick=async()=>{if(!document.hidden&&LV.on)await refresh(true);const busy=ROWS.some(r=>ACTIVE.includes(r.상태));POLL=setTimeout(tick,busy?60000:300000)};POLL=setTimeout(tick,busy0()?60000:300000)}
const busy0=()=>ROWS.some(r=>ACTIVE.includes(r.상태));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&LV.on&&MCP)refresh(true)});

// ---------- 시작 ----------
(async function boot(){
 const use=n=>(window.claude&&window.claude.use?window.claude.use(n):Promise.resolve(null)).catch(()=>null);
 MCP=await use('mcp');CAPS_READY=true;
 $('b-stop').hidden=true;
 $('quick').replaceChildren(...[['실습 업무 맡기기','국내 반려동물 스마트 급식기 시장을 실습 자료로 분석해서 채용 면접관에게 보여 줄 기업 분석 후보 3곳 덱 만들어 줘'],['현황 알려 줘','현황'],['노션 새로 읽기','새로 읽기']].map(([l,v])=>{const b=h('button',{type:'button',text:l});b.onclick=()=>onChat(v);return b}));
 if(!MCP){$('live-text').textContent='기록 재생 · 이 화면에서는 노션을 쓸 수 없어요';return}
 liveOn();say('총괄','관제실이 켜졌어요. 채팅이나 업무지시로 맡기면 노션 업무함에 접수되고, 내 컴퓨터의 Claude Code 팀원(리서치 1명 → 분석가 → 제작자 → 검증)이 가져가 실제로 일해요. 덱은 제작자의 덱 스킬 그대로 만들어 노션에 PPT로 올려요. 최종 승인은 결재함에서 사람만 해요.');
 await refresh();
 const open=ROWS.filter(r=>ACTIVE.includes(r.상태)||r.상태==='보류'||r.상태==='결재 대기');
 if(open.length)say('총괄','노션 업무함을 읽었어요.\n'+open.slice(0,4).map(r=>r.no+' · '+r.상태+(r.단계?' · '+r.단계:'')+(r.시각?' · '+ago(r.시각):'')).join('\n'));
 startPoll()})();
window.addEventListener('beforeunload',()=>{clearTimeout(POLL)});
$('b-live').onclick=()=>LV.on?liveOff():liveOn();
