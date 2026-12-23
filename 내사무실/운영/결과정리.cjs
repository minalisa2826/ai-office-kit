#!/usr/bin/env node
// 총괄 전용: 군단(Workflow industry-office) 반환값을 단계별 기록으로 옮긴다.
//   node 결과정리.cjs 파일 <군단결과.json>              → 산출물 파일 저장 + 노션입력.json 생성
//   node 결과정리.cjs 상태 <군단결과.json> <노션링크.json> → 노션 기록 뒤 상태 이력(S02~S06) 갱신
// 군단결과.json = { _meta:{업무번호,버전,업무명,노션링크,모드}, ...워크플로 반환값 }
// 기존 파일은 덮어쓰지 않는다(버전이 다르면 새 파일).
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const [cmd, src, linkFile] = process.argv.slice(2);
if (!['파일', '상태'].includes(cmd) || !src) { console.error('사용: node 결과정리.cjs 파일|상태 <군단결과.json> [노션링크.json]'); process.exit(1); }
const R = JSON.parse(fs.readFileSync(src, 'utf8'));
const M = R._meta || {};
for (const k of ['업무번호', '버전', '업무명']) if (!M[k]) throw Error(`_meta.${k}가 없어요`);
const ID = M.업무번호, V = M.버전;
const OFFICE = path.join(__dirname, '..');
const OUT = path.join(OFFICE, '산출물', ID), WORK = path.join(OUT, '작업중');
const 가상 = M.모드 === '실제' ? '' : ' · 교육용 가상 자료';
const li = a => (a && a.length ? a.map(x => '- ' + x).join('\n') : '- 없음');
const 근거표 = a => (a && a.length ? '| 항목 | 출처 | 기준 연도 |\n|---|---|---|\n' + a.map(g => `| ${g.항목} | ${g.출처} | ${g.기준연도} |`).join('\n') : '- 없음');
const 네칸 = (r) => `## 본문\n${r.본문}\n\n## 근거\n${근거표(r.근거)}\n\n## 누락 정보\n${li(r.누락정보)}\n\n## 다음 담당에게 한 줄\n${r.다음담당한줄}`;
const 수집 = (R.수집 || []).filter(Boolean);
const lane = n => 수집.find(r => r.영역 === n);
const 검증 = R.검증 || [];
const 최종판정 = 검증.length ? 검증[검증.length - 1] : null;

// 단계 목록: 끝난 단계만 (보류면 거기까지)
const steps = [];
if (lane('시장')) steps.push({ 단계: 'S02', 담당: '리서치', 역할: '시장 자료 수집', 산출물: '시장 자료표', 파일: `${ID}-S02-${V}_시장자료표.md`,
  글: `# 시장 자료표 · ${ID}-S02-${V}\n담당: 리서치(수집:시장)${가상}\n\n${네칸(lane('시장'))}`, 요약원: lane('시장') });
if (lane('기업·이슈')) {
  const a = lane('기업·이슈');
  steps.push({ 단계: 'S03', 담당: '리서치', 역할: '기업·이슈 수집', 산출물: '기업·이슈표', 파일: `${ID}-S03-${V}_기업이슈표.md`,
    글: `# 기업·이슈표 · ${ID}-S03-${V}\n담당: 리서치(1명 최소 수집, S02와 한 번에)${가상}\n\n${네칸(a)}`, 요약원: a });
} else if (lane('기업') && lane('규제트렌드')) {
  const a = lane('기업'), b = lane('규제트렌드');
  steps.push({ 단계: 'S03', 담당: '리서치', 역할: '기업·이슈 수집', 산출물: '기업·이슈표', 파일: `${ID}-S03-${V}_기업이슈표.md`,
    글: `# 기업·이슈표 · ${ID}-S03-${V}\n담당: 리서치(수집:기업, 수집:규제트렌드 — 동시 실행)${가상}\n\n# (1) 기업\n${네칸(a)}\n\n# (2) 규제·트렌드\n${네칸(b)}`,
    요약원: { 본문: '', 누락정보: [...a.누락정보, ...b.누락정보], 다음담당한줄: `${a.다음담당한줄} / ${b.다음담당한줄}` } });
}
if (R.시트) {
  const s = R.시트;
  const 후보 = '\n\n## 후보 기업 3곳 (구조화)\n| 기업 | 고른 이유 | 확인할 질문 |\n|---|---|---|\n' + (s.후보기업 || []).map(c => `| ${c.기업} | ${c.고른이유} | ${(c.확인할질문 || []).join(' / ')} |`).join('\n');
  steps.push({ 단계: 'S04', 담당: '분석가', 역할: '산업 분석', 산출물: '분석 시트', 파일: `${ID}-S04-${V}_분석시트.md`,
    글: `# 분석 시트 · ${ID}-S04-${V}\n담당: 분석가${가상}\n\n${네칸(s)}${후보}`, 요약원: s });
}
if (R.덱 && R.덱.덱경로 && fs.existsSync(R.덱.덱경로)) {
  const d = R.덱;
  steps.push({ 단계: 'S05', 담당: '포트폴리오 제작자', 역할: '덱 작성', 산출물: `산업분석 덱 ${d.장제목.length}장, 인계 메모`, 복사: [d.덱경로, d.메모경로],
    글: null, 요약원: { 누락정보: d.누락정보, 다음담당한줄: d.다음담당한줄, 본문: d.장제목.map((t, i) => `${i + 1}. ${t}`).join('\n') },
    검사: d.검사 });
}
if (최종판정) {
  const 회차 = 검증.map((v, i) => `### ${i + 1}회차: ${v.판정}\n| 기준 | 결과 | 설명 |\n|---|---|---|\n${v.기준.map(c => `| ${c.기준} | ${c.결과} | ${c.설명.replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`).join('\n')}\n\n문제:\n${li(v.문제.map(p => `${p.장 ? p.장 + ': ' : ''}${p.내용} → ${p.돌려보낼단계}`))}`).join('\n\n');
  const 검사 = R.덱 ? Object.entries(R.덱.검사).map(([k, v]) => `- ${k}: ${v}`).join('\n') : '- 없음';
  steps.push({ 단계: 'S06', 담당: '총괄', 역할: '검수·결재 요청', 산출물: R.상태 === '결재 대기' ? `결재 요청본(덱 ${V})` : '검수 보고(보류)', 파일: `${ID}-S06-${V}_검수보고.md`,
    글: `# 검수 보고 · ${ID}-S06-${V}\n담당: 총괄 · 독립 검증: fact-checker · 상태: ${R.상태}${가상}\n\n## 독립 검증 (${검증.length}회)\n${회차}\n\n## 덱 자체 검사(제작자 보고)\n${검사}\n\n## 결론\n${R.상태 === '결재 대기' ? '검증 통과. 본인 결재를 기다림. 승인 전이라 최종본 링크는 비워 둠.' : '보류: ' + R.사유}`,
    요약원: { 누락정보: 최종판정.문제.map(p => p.내용), 다음담당한줄: 최종판정.다음담당한줄 } });
}
const 요약 = st => {
  const r = st.요약원 || {};
  const 핵심 = String(r.본문 || st.산출물).replace(/[#|*`>-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
  return `핵심: ${핵심}. 다음 행동: ${String(r.다음담당한줄 || '').slice(0, 120)}. 아직 모르는 점: ${(r.누락정보 || []).slice(0, 3).join(', ').slice(0, 120) || '없음'}`.slice(0, 400);
};
const NEXT = { S02: '리서치(S03)', S03: '분석가', S04: '포트폴리오 제작자', S05: '총괄', S06: '본인(결재)' };

if (cmd === '파일') {
  fs.mkdirSync(OUT, { recursive: true });
  const made = [];
  for (const st of steps) {
    if (st.글) {
      const f = path.join(OUT, st.파일);
      if (fs.existsSync(f)) throw Error(`이미 있어서 덮어쓰지 않아요: ${st.파일}`);
      fs.writeFileSync(f, st.글 + '\n'); made.push(st.파일);
    }
    for (const c of st.복사 || []) {
      const f = path.join(OUT, path.basename(c));
      if (fs.existsSync(f)) throw Error(`이미 있어서 덮어쓰지 않아요: ${path.basename(c)}`);
      fs.copyFileSync(c, f); made.push(path.basename(c));
    }
  }
  const 노션 = steps.map(st => ({
    단계: st.단계,
    단계기록: { 기록명: `${ID}-${st.단계}-${V}`, 담당: st.담당, 역할: st.역할, 산출물: st.산출물,
      상태: st.단계 === 'S06' ? (R.상태 === '결재 대기' ? '결재 대기' : '보류') : '완료' },
    다음담당: NEXT[st.단계], 업무번호: ID, 인계요약: 요약(st),
    산출물함: { 산출물명: `${ID}-${st.단계}-${V} ${st.산출물}`, 버전: V, 담당: st.담당,
      상태: st.단계 === 'S05' || st.단계 === 'S06' ? (R.상태 === '결재 대기' ? '결재 대기' : '초안') : '확인됨' },
    본문파일: st.글 ? st.파일 : (st.복사 || []).map(c => path.basename(c)).find(n => n.endsWith('.md')),
  }));
  fs.writeFileSync(path.join(WORK, `${ID}-${V}_노션입력.json`), JSON.stringify(노션, null, 2));
  console.log(`파일 ${made.length}개 저장: ${made.join(', ')}`);
  console.log(`노션 입력값: 작업중/${ID}-${V}_노션입력.json (${노션.length}단계)`);
  console.log(`군단 상태: ${R.상태}${R.사유 ? ' — ' + R.사유 : ''}`);
}

if (cmd === '상태') {
  if (!linkFile) throw Error('노션링크.json 경로를 주세요 ({"S02":"https://...", ...})');
  const links = JSON.parse(fs.readFileSync(linkFile, 'utf8'));
  const tmp = path.join(WORK, `.상태입력.json`);
  steps.forEach((st, i) => {
    const last = i === steps.length - 1;
    const 상태 = last && st.단계 === 'S06' ? (R.상태 === '결재 대기' ? '결재 대기' : '보류') : (last && R.상태 === '보류' ? '보류' : '진행');
    const inp = { 업무번호: ID, 업무명: M.업무명, 단계: st.단계, 담당: st.담당, 상태, transfer: 상태 === '진행',
      메시지: 상태 === '결재 대기' ? '결재를 기다리고 있어요' : 상태 === '보류' ? '멈췄어요. 총괄 확인이 필요해요' : `${st.산출물}을 확인했어요`,
      인계요약: 요약(st), 산출물링크: links[st.단계], 노션링크: M.노션링크 };
    fs.writeFileSync(tmp, JSON.stringify(inp));
    execFileSync(process.execPath, [path.join(__dirname, '상태저장.cjs'), tmp], { stdio: ['ignore', 'pipe', 'inherit'] });
    console.log(`상태 이력: ${st.단계} ${상태}${inp.transfer ? ' (인계)' : ''}`);
  });
  fs.unlinkSync(tmp);
  console.log('다음: 운영-아티팩트.html을 아티팩트에 다시 게시하세요');
}
