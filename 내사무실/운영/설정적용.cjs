#!/usr/bin/env node
// 학생 설정 반영: node 내사무실/운영/설정적용.cjs
// 내사무실/설정.json 한 파일을 읽어 팀원(.claude/agents)·스킬·규칙 파일에 반영한다.
// 여러 번 돌려도 같은 결과가 나온다. 노션·아티팩트·예약 작업은 건드리지 않는다.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const OPS = __dirname, OFFICE = path.dirname(OPS), ROOT = path.dirname(OFFICE);
const SET = path.join(OFFICE, '설정.json');
const read = p => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
const fail = m => { console.error('❌ ' + m); process.exit(1); };

if (!fs.existsSync(SET)) fail('내사무실/설정.json이 없어요');
const S = JSON.parse(read(SET));
const NAME_RE = /^[A-Za-z0-9가-힣_.:\-]+$/;
const MODEL_RE = /^(sonnet|opus|haiku|fable|inherit|claude-[a-z0-9.\-]+)$/;

// 1) 값 검사
const 덱스킬 = String(S.덱스킬 || '').trim();
if (!덱스킬 || 덱스킬 === '덱스킬-미정') fail('덱스킬이 비었어요. 선생님께 받은 덱 스킬 이름을 넣어 주세요');
if (!NAME_RE.test(덱스킬)) fail('덱스킬 이름에 쓸 수 없는 글자가 있어요: ' + 덱스킬);
const 역할 = { 리서치: 'industry-researcher', 분석가: 'industry-analyst', 제작자: 'portfolio-deck-maker', 검증: 'fact-checker' };
const 기본모델 = { 리서치: 'sonnet', 분석가: 'opus', 제작자: 'sonnet', 검증: 'opus' };
const 모델 = Object.assign({}, 기본모델, S.모델 || {});
for (const [k, v] of Object.entries(모델)) if (!MODEL_RE.test(v)) fail(`${k} 모델 값이 이상해요: ${v} (sonnet, opus, haiku, inherit 중 하나)`);
const 추가 = Object.assign({ 총괄: [], 리서치: [], 분석가: [], 제작자: [], 검증: [] }, S.추가스킬 || {});
for (const [k, list] of Object.entries(추가)) {
  if (!Array.isArray(list)) fail(`추가스킬.${k}는 목록([])이어야 해요`);
  for (const n of list) if (!NAME_RE.test(String(n))) fail(`추가스킬 이름에 쓸 수 없는 글자가 있어요: ${n}`);
}
const 기본스킬 = {
  'industry-researcher': ['industry-research'],
  'industry-analyst': ['industry-analysis'],
  'portfolio-deck-maker': [덱스킬, 'industry-deck-brief'],
  'fact-checker': [],
};

const changed = [];
function save(p, text) { if (read(p) !== text) { fs.writeFileSync(p, text); changed.push(path.relative(ROOT, p).replace(/\\/g, '/')); } }

// 2) 팀원 파일 앞머리: skills 목록과 model 칸을 다시 쓴다
for (const [k, agent] of Object.entries(역할)) {
  const p = path.join(ROOT, '.claude', 'agents', agent + '.md');
  if (!fs.existsSync(p)) fail('팀원 파일이 없어요: ' + p);
  const src = read(p), eol = src.includes('\r\n') ? '\r\n' : '\n';
  const lines = src.split(/\r?\n/);
  if (lines[0] !== '---') fail('앞머리(---)가 없어요: ' + agent);
  const end = lines.indexOf('---', 1);
  if (end < 0) fail('앞머리 끝(---)이 없어요: ' + agent);
  const head = [];
  for (let i = 1; i < end; i++) {
    if (/^skills:\s*$/.test(lines[i])) { while (i + 1 < end && /^\s+-\s/.test(lines[i + 1])) i++; continue; }
    if (/^model:/.test(lines[i])) continue;
    head.push(lines[i]);
  }
  const skills = [...new Set([...기본스킬[agent], ...추가[k]])];
  if (skills.length) head.push('skills:', ...skills.map(s => '  - ' + s));
  head.push('model: ' + 모델[k]);
  save(p, ['---', ...head, ...lines.slice(end)].join(eol));
}

// 3) 본문의 덱 스킬 이름: "필수 덱 스킬 `이름`" 모양을 모두 바꾼다
const mdFiles = [path.join(ROOT, 'CLAUDE.md'), path.join(OFFICE, '업무맵.md')];
for (const d of ['agents', 'skills']) {
  const base = path.join(ROOT, '.claude', d);
  (function walk(dir) { for (const f of fs.readdirSync(dir)) { const q = path.join(dir, f); if (fs.statSync(q).isDirectory()) walk(q); else if (f.endsWith('.md')) mdFiles.push(q); } })(base);
}
for (const p of mdFiles) if (fs.existsSync(p)) save(p, read(p).replace(/필수 덱 스킬 `[^`\r\n]+`/g, '필수 덱 스킬 `' + 덱스킬 + '`'));

// 4) CLAUDE.md의 "내 사무실 설정" 칸
const cm = path.join(ROOT, 'CLAUDE.md');
if (fs.existsSync(cm)) {
  const A = '<!-- 내 사무실 설정 시작 -->', B = '<!-- 내 사무실 설정 끝 -->';
  const src = read(cm), eol = src.includes('\r\n') ? '\r\n' : '\n';
  const i = src.indexOf(A), j = src.indexOf(B);
  if (i >= 0 && j > i) {
    const 목록 = Object.entries(추가).filter(([, l]) => l.length).map(([k, l]) => `${k}: ${l.join(', ')}`).join(' · ') || '없음';
    const block = [A,
      '## 내 사무실 설정 (설정적용.cjs가 씀 · 고치려면 office-setup)',
      `- 사무실 이름: ${S.사무실이름 || '(미정)'}`,
      `- 주로 분석할 분야: ${S.분야 || '(미정)'} — 업무지시에 산업이 없으면 묻는다(추측하지 않는다)`,
      `- 기본 대상: ${S.대상 || '채용 면접관'} — 업무지시에 대상이 없을 때만 쓴다`,
      `- 기본 모드: ${S.모드 || '실습'}`,
      `- 덱 분량: ${S.덱분량 || '10장 (최대 12장)'}`,
      `- 필수 덱 스킬 \`${덱스킬}\` — 포트폴리오 제작자가 이 스킬 그대로 덱을 만든다`,
      `- 팀원에게 붙인 추가 스킬: ${목록}`,
      '- 추가 스킬은 보조다. 산업분석 스킬(industry-*)과 필수 덱 스킬 규칙과 부딪치면 그 규칙이 앞선다. 총괄 추가 스킬은 해당 단계(예: S06 검수)에서 총괄이 직접 불러 쓴다.',
      `- 팀원 모델: 리서치 ${모델.리서치} · 분석가 ${모델.분석가} · 제작자 ${모델.제작자} · 검증 ${모델.검증}`,
      B].join(eol);
    save(cm, src.slice(0, i) + block + src.slice(j + B.length));
  }
}

// 5) 관제실 화면 이름(office.json)
const oj = path.join(OFFICE, 'office.json');
if (fs.existsSync(oj) && S.사무실이름) {
  const o = JSON.parse(read(oj));
  if (o.title !== S.사무실이름) { o.title = S.사무실이름; save(oj, JSON.stringify(o, null, 2) + '\n'); }
}

// 6) 적용 시각 남기기
S.적용시각 = new Date().toISOString();
fs.writeFileSync(SET, JSON.stringify(S, null, 2) + '\n');

console.log('✅ 설정 반영 끝: ' + (S.사무실이름 || '(이름 미정)'));
console.log('   덱 스킬: ' + 덱스킬 + ' · 모델: ' + Object.entries(모델).map(([k, v]) => k + ' ' + v).join(', '));
console.log(changed.length ? '   바뀐 파일:\n' + [...new Set(changed)].map(x => '   - ' + x).join('\n') : '   바뀐 파일 없음 (이미 같은 설정)');
