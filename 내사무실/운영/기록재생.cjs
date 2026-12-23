// 관제실 기록 재생 자료 만들기. build-ops.cjs가 부른다.
// 가장 최근 군단 실행 결과(작업중/<번호>-<버전>_군단결과.json)와 실행 기록(_실행기록.json)만 읽어
// "누가 언제 무엇을 넘겼는지"를 장면 목록으로 바꾼다. 원자료 본문, 파일 경로, 인증 정보는 넣지 않는다.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const ME_RE=new RegExp(require('node:os').userInfo().username.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')||'(?!)','gi');

module.exports=function buildReplay({OFFICE,state,read,exists,readJson}){
 if(!state||!state.업무번호)return null;
 const dir=path.join(OFFICE,'산출물',state.업무번호,'작업중');
 if(!exists(dir))return null;
 const files=fs.readdirSync(dir);
 const pick=(re)=>files.filter(f=>re.test(f)).sort().pop();
 const resFile=pick(/-v\d+_군단결과\.json$/);
 if(!resFile)return null;
 const ver=resFile.match(/-(v\d+)_/)[1];
 const R=readJson(path.join(dir,resFile));
 const runFile=pick(new RegExp('-'+ver+'_실행기록\\.json$'));
 const run=runFile?readJson(path.join(dir,runFile)):{agents:[]};

 // 경로·개인 정보 지우기
 const clean=(s)=>String(s==null?'':s).replace(/[A-Za-z]:[\\/][^\s'"`)]*/g,'(경로)').replace(/\/c\/Users\/[^\s'"`)]*/gi,'(경로)').replace(ME_RE,'');
 const cut=(s,n)=>{s=clean(s).replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'…':s};
 const kst=(iso)=>{if(!iso)return '';const d=new Date(new Date(iso).getTime()+9*3600e3);return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0')};
 const runOf=(label)=>(run.agents||[]).find(a=>a.label===label)||{};
 const toolStr=(a)=>Object.entries(a.names||{}).filter(([k])=>k!=='StructuredOutput').map(([k,v])=>k+' '+v).join(' · ')||'기록 없음';

 const lanes=['시장','기업','규제트렌드'].map(area=>{const x=(R.수집||[]).find(l=>l.영역===area)||{};const r=runOf('수집:'+area);
  return{area,근거:(x.근거||[]).length,누락:(x.누락정보||[]).length,next:cut(x.다음담당한줄,90),tools:toolStr(r),end:kst(r.end)}});
 const sheet=R.시트||{},deck=R.덱||{},checks=R.검증||[];
 const cands=(sheet.후보기업||[]).map(c=>String(c.기업||'').replace(/\(가상\)/,'').trim());
 const v1=checks[0]||{},v2=checks[1]||{};
 const count=(v,k)=>(v.기준||[]).filter(c=>c.결과===k).length;
 const rA=runOf('분석'),rD=runOf('덱'),rV1=runOf('검증:1회차'),rRe=runOf('덱:재작업'),rV2=runOf('검증:2회차');

 // 덱 작업 중 실제로 막힌 권한 기록(제작자 실행 시간 안의 것만)
 const blocks=[];const logPath=path.join(OFFICE,'운영','권한검사.log');
 if(exists(logPath)&&rD.end){const from=new Date(runOf('분석').end||0).getTime(),to=new Date(rD.end).getTime();
  for(const line of read(logPath).trim().split('\n')){let x;try{x=JSON.parse(line)}catch{continue}
   const t=new Date(x.시각).getTime();if(x.결과!=='허용'&&t>=from&&t<=to)blocks.push({time:kst(x.시각),role:x.역할,tool:x.도구,why:cut(String(x.사유||'').split(':')[0],60)})}}

 // 총괄 직접 대조 결과(S06 검수보고에서 한 줄)
 let s06='승인 기준과 하나씩 대조';const s06File=path.join(OFFICE,'산출물',state.업무번호,state.업무번호+'-S06-'+ver+'_검수보고.md');
 if(exists(s06File)){const m=read(s06File).match(/숫자\s*(\d+)개를 대조\.\s*덱에만 있는 숫자\s*(\d+)개/);if(m)s06='덱 숫자 '+m[1]+'개 대조 · 덱에만 있는 숫자 '+m[2]+'개'}
 const s01File=path.join(OFFICE,'산출물',state.업무번호,state.업무번호+'-S01-'+ver+'_작업지시서.md');
 const s01Time=exists(s01File)?kst(fs.statSync(s01File).mtime.toISOString()):'';
 let order='/start-job '+(R._meta&&R._meta.업무명||state.업무명);
 if(exists(s01File)){const b=read(s01File);const g=(k)=>{const m=b.match(new RegExp('- '+k+':\\s*(.+)'));return m?m[1].replace(/\(.*?\)/g,'').replace(/`/g,'').trim():''};
  order='/start-job '+[g('산업명'),'후보 기업 3곳 고르기',g('범위').replace(/^지역 = /,'').replace(/, 기간 = /,' | '),R._meta&&R._meta.모드||'실습'].filter(Boolean).join(' | ')}
 const links=readJson(path.join(dir,state.업무번호+'-'+ver+'_노션링크.json'),{});

 const team=[{name:'리서치',role:'시장'},{name:'리서치',role:'기업'},{name:'리서치',role:'규제·트렌드'},{name:'분석가',role:'S04'},{name:'제작자',role:'S05 덱'},{name:'검증',role:'fact-checker'}];
 const WHO=['리서치·시장','리서치·기업','리서치·규제트렌드','분석가','제작자','검증'];
 const T=(i)=>WHO[i];
 const S=[];const add=(o)=>S.push(Object.assign({d:4,hots:[],done:[],warn:[],core:false,bub:[],mon:{},log:[],chat:[]},o));
 const doneTo=(n)=>Array.from({length:n},(_,i)=>i);

 add({d:4.2,step:0,v02:'작업 중',core:true,time:s01Time,cap:'본인이 채팅으로 업무를 지시해요',
  chat:[{who:'나',text:order},{who:'총괄',text:'받았어요. 목적·범위·꼭 답할 질문 3개로 작업지시서(S01)부터 쓸게요.'}],
  bub:[{at:'core',text:'작업지시서 S01 작성 중',kind:''}],
  log:[{t:s01Time,who:'나 → 총괄',text:'채팅으로 업무 지시',cls:'hand'},{t:s01Time,who:'총괄',text:'S01 작업지시서 '+ver+' 작성 (기존 v01은 그대로 둠)'}]});
 add({d:4.4,step:1,v02:'작업 중',core:true,hots:[0,1,2],time:s01Time,cap:'총괄이 수집 3명에게 동시에 업무를 내려보내요',
  chat:[{who:'총괄',text:'워크플로 industry-office 시작. 시장·기업·규제트렌드 수집 3명에게 동시에 맡겼어요.'}],
  bub:[{at:0,text:'시장 규모·성장률 찾을게요'},{at:1,text:'기업·점유율 맡았어요'},{at:2,text:'규제·트렌드 볼게요'}],
  log:[{t:s01Time,who:'총괄 → 리서치 3명',text:'작업지시서 경로만 넘겨 동시 하달',cls:'hand'}]});
 add({d:6,step:2,v02:'작업 중',hots:[0,1,2],time:lanes[0].end,cap:'수집 3명이 동시에 자료를 모아요',
  mon:{0:lanes[0].tools,1:lanes[1].tools,2:lanes[2].tools},
  bub:lanes.map((l,i)=>({at:i,text:'근거 '+l.근거+'건 · 모르는 점 '+l.누락+'건'})),
  log:lanes.map((l,i)=>({t:l.end,who:T(i),text:'수집 끝: 근거 '+l.근거+'건, 모르는 점 '+l.누락+'건 ('+l.tools+')',cls:'okk'}))});
 lanes.forEach((l,i)=>add({d:3,step:2,v02:'작업 중',hand:{from:i,to:3},done:doneTo(i),time:l.end,cap:T(i)+' → 분석가: 자료표 인계',
  bub:[{at:3,text:i===0?'자료표 받을게요':'받았어요 ('+(i+1)+'/3)'}],
  log:[{t:l.end,who:T(i)+' → 분석가',text:l.next,cls:'hand'}]}));
 add({d:5,step:3,v02:'작업 중',hots:[3],done:[0,1,2],time:kst(rA.end),cap:'분석가가 시장 표·기업 비교·기회와 위협·후보 3곳을 정리해요',
  mon:{3:toolStr(rA)},bub:[{at:3,text:'후보 3곳: '+cands.join(' · ')}],
  log:[{t:kst(rA.end),who:'분석가',text:'분석 시트 끝: 필수 4항목 채움, 후보 '+cands.join('·')+', 모르는 점 '+(sheet.누락정보||[]).length+'건',cls:'okk'}]});
 add({d:3,step:3,v02:'작업 중',hand:{from:3,to:4},done:[0,1,2],time:kst(rA.end),cap:'분석가가 제작자에게 인계해요',
  bub:[{at:4,text:'분석 시트 받았어요'}],log:[{t:kst(rA.end),who:'분석가 → 제작자',text:cut(sheet.다음담당한줄,90),cls:'hand'}]});
 add({d:6.5,step:4,v02:'작업 중',hots:[4],done:[0,1,2,3],time:kst(rD.end),cap:'제작자가 필수 스킬로 덱 '+(deck.장제목||[]).length+'장과 인계 메모를 만들어요',
  mon:{4:toolStr(rD)},bub:[{at:4,text:'덱 스킬로 덱 작성 중'}].concat(blocks.length?[{at:'core',text:'권한 훅: 제작자 '+blocks.length+'번 막음',kind:'ask'}]:[]),
  log:blocks.map(b=>({t:b.time,who:'권한 훅',text:b.role+' '+b.tool+' 막음 · '+b.why,cls:'ask'})).concat([{t:kst(rD.end),who:'제작자',text:'덱 '+(deck.장제목||[]).length+'장·인계 메모 끝 (finalize·lint 통과, validate는 실행 못 함)',cls:'okk'}])});
 add({d:3,step:4,v02:'검증 중',hand:{from:4,to:5},done:[0,1,2,3],time:kst(rD.end),cap:'제작자가 검증 담당에게 넘겨요',
  bub:[{at:5,text:'원자료까지 거슬러 볼게요'}],log:[{t:kst(rD.end),who:'제작자 → 검증',text:'덱과 인계 메모 넘김 (검증은 읽기만 함)',cls:'hand'}]});
 add({d:5.5,step:5,v02:'검증 중',hots:[5],done:[0,1,2,3],time:kst(rV1.end),cap:'검증 1회차: 기준 '+(v1.기준||[]).length+'개 중 '+count(v1,'실패')+'개 실패 → 반려',
  mon:{5:toolStr(rV1)},bub:[{at:5,text:'반려 · '+cut(((v1.문제||[])[0]||{}).내용,46),kind:'bad'}],
  log:[{t:kst(rV1.end),who:'검증',text:'1회차 반려: 통과 '+count(v1,'통과')+' · 실패 '+count(v1,'실패')+' → '+(((v1.문제||[])[0]||{}).돌려보낼단계||'S05')+'로 돌려보냄',cls:'ask'}]});
 add({d:3,step:5,v02:'반려 → 재작업',hand:{from:5,to:4},warn:[4],done:[0,1,2,3],time:kst(rV1.end),cap:'반려 사유를 들고 제작자에게 돌아가요',
  bub:[{at:4,text:'그 항목만 넣을게요',kind:'ask'}],log:[{t:kst(rV1.end),who:'검증 → 제작자',text:cut(v1.다음담당한줄,90),cls:'ask'}]});
 add({d:4.5,step:4,v02:'반려 → 재작업',hots:[4],warn:[4],done:[0,1,2,3],time:kst(rRe.end),cap:'제작자가 해당 단계만 다시 해요 (숫자는 그대로)',
  mon:{4:toolStr(rRe)},bub:[{at:4,text:'7장·메모에 빠진 항목 추가',kind:'ask'}],
  log:[{t:kst(rRe.end),who:'제작자',text:'재작업 끝: '+cut(deck.다음담당한줄,70),cls:'okk'}]});
 add({d:3,step:4,v02:'검증 중',hand:{from:4,to:5},done:[0,1,2,3],time:kst(rRe.end),cap:'다시 검증 담당에게',
  log:[{t:kst(rRe.end),who:'제작자 → 검증',text:'재작업본 넘김',cls:'hand'}]});
 add({d:5,step:5,v02:'검증 중',hots:[5],done:[0,1,2,3,4],time:kst(rV2.end),cap:'검증 2회차: 통과',
  mon:{5:toolStr(rV2)},bub:[{at:5,text:'통과 · 기준 '+count(v2,'통과')+'개 통과, '+count(v2,'확인못함')+'개 확인못함',kind:'ok'}],
  log:[{t:kst(rV2.end),who:'검증',text:'2회차 통과 (확인못함 '+count(v2,'확인못함')+'건은 총괄이 직접 대조)',cls:'okk'}]});
 add({d:5,step:6,v02:'검수 중',core:true,hots:[5],done:[0,1,2,3,4,5],time:kst(rV2.end),cap:'총괄이 결과를 받아 직접 대조해요',
  chat:[{who:'총괄',text:'검증 통과. 확인못함 1건은 제가 직접 대조할게요: '+s06+'.'}],
  bub:[{at:'core',text:s06}],log:[{t:kst(rV2.end),who:'총괄',text:'S06 직접 대조 · '+s06}]});
 add({d:4.5,step:6,v02:'결재 대기',core:true,done:[0,1,2,3,4,5],time:kst(state.확인시각),cap:'총괄만 기록해요: 파일 저장 → 노션 쓰기 → 다시 읽어 확인',
  bub:[{at:'core',text:'노션 기록 '+Object.keys(links).length+'건 다시 읽어 확인'}],
  log:[{t:kst(state.확인시각),who:'총괄',text:'단계별 파일 저장, 노션 기록 후 다시 읽어 확인, 상태 갱신 (팀원은 기록 권한 없음)'}]});
 add({d:9,step:6,v02:'결재 대기',core:true,done:[0,1,2,3,4,5],time:kst(state.확인시각),cap:'결재 대기 · 최종 승인은 사람만 해요',approve:true,
  chat:[{who:'총괄',text:'결재 부탁드려요. 승인은 대화창에 "'+state.업무번호+' '+ver+' 승인"이라고 써 주시면, 그 버전만 최종본 링크에 연결하고 다시 읽어 확인해요.'}],
  bub:[{at:'core',text:'결재 대기 · '+state.업무번호+' '+ver,kind:'ask'}],
  log:[{t:kst(state.확인시각),who:'총괄 → 나',text:'결재 요청 ('+ver+'). 승인 전까지 최종본 링크 비워 둠',cls:'ask'}]});

 const tools=(run.agents||[]).reduce((n,a)=>n+Object.entries(a.names||{}).filter(([k])=>k!=='StructuredOutput').reduce((m,[,v])=>m+v,0),0);
 return{업무번호:state.업무번호,업무명:state.업무명,버전:ver,모드:R._meta&&R._meta.모드||'실습',team,scenes:S,
  runs:(run.agents||[]).map(a=>({label:a.label,phase:a.phase,end:kst(a.end),tools:toolStr(a)})),
  blocks,cands,
  kpi:{agents:(run.agents||[]).length,tools,reject:checks.filter(c=>c.판정==='반려').length,pass:checks.some(c=>c.판정==='통과')},
  links:{업무함:state.노션링크,산출물:state.산출물링크}};
};
