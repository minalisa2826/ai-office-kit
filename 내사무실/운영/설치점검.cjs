#!/usr/bin/env node
// 설치 점검: node 내사무실/운영/설치점검.cjs
// 키트가 제대로 설치·설정됐는지 한 번에 본다. 아무것도 고치지 않는다(권한 훅 시험 기록 한 줄만 남음).
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { spawnSync } = require('node:child_process');
const OPS = __dirname, OFFICE = path.dirname(OPS), ROOT = path.dirname(OFFICE);
const read = p => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
const has = p => fs.existsSync(p);
const rows = []; let bad = 0, warn = 0;
const ok = (k, m) => rows.push(['✅', k, m]);
const no = (k, m) => { bad++; rows.push(['❌', k, m]); };
const wa = (k, m) => { warn++; rows.push(['⚠️', k, m]); };

// 1) Node
const major = Number(process.versions.node.split('.')[0]);
major >= 18 ? ok('Node.js', process.versions.node) : no('Node.js', process.versions.node + ' (18 이상 필요)');
const sh = (c, args) => spawnSync(c, args, { encoding: 'utf8', shell: process.platform === 'win32' });
const npm = sh('npm', ['--version']);
npm.status === 0 ? ok('npm', npm.stdout.trim()) : no('npm', '없음 → Node.js를 다시 설치하세요 (README 설치 전 준비)');

// 2) 필수 파일
const need = ['CLAUDE.md', '.claude/settings.json', '.claude/workflows/industry-office.js',
  ...['fact-checker', 'industry-analyst', 'industry-researcher', 'portfolio-deck-maker'].map(a => `.claude/agents/${a}.md`),
  ...['industry-analysis', 'industry-deck-brief', 'industry-research', 'office-director', 'office-queue', 'office-setup', 'start-job'].map(s => `.claude/skills/${s}/SKILL.md`),
  '내사무실/업무맵.md', '내사무실/설정.json', '내사무실/가상사례/산업분석/시장자료.csv',
  ...['build-ops.cjs', 'bridge.js', 'office.js', 'office.html', 'office.css', 'jarvis-engine.js', '권한검사.cjs', '상태저장.cjs', '결과정리.cjs', '기록재생.cjs', '설정적용.cjs', '추천스킬.json'].map(f => '내사무실/운영/' + f)];
const missing = need.filter(f => !has(path.join(ROOT, f)));
missing.length ? no('필수 파일', '없음: ' + missing.join(', ')) : ok('필수 파일', need.length + '개 모두 있음');

// 3) 설정
let S = {};
try { S = JSON.parse(read(path.join(OFFICE, '설정.json'))); } catch { }
if (!S.적용시각) no('내 설정', '아직 반영 안 함 → office-setup으로 답한 뒤 설정적용.cjs');
else ok('내 설정', `${S.사무실이름 || '(이름 없음)'} · 대상 ${S.대상 || '-'} · ${S.모드 || '실습'} · ${S.덱분량 || '-'}`);

// 4) 덱 스킬 연결
const maker = has(path.join(ROOT, '.claude/agents/portfolio-deck-maker.md')) ? read(path.join(ROOT, '.claude/agents/portfolio-deck-maker.md')) : '';
const deck = String(S.덱스킬 || '');
const leftover = [];
(function walk(dir) { if (!has(dir)) return; for (const f of fs.readdirSync(dir)) { const q = path.join(dir, f); if (fs.statSync(q).isDirectory()) walk(q); else if (/\.(md|js|cjs)$/.test(f) && read(q).includes('덱스킬-미정')) leftover.push(path.relative(ROOT, q)); } })(path.join(ROOT, '.claude'));
if (!deck) no('덱 스킬 연결', '설정.json의 덱스킬이 비었어요');
else if (!new RegExp('^\\s+-\\s+' + deck.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'm').test(maker)) no('덱 스킬 연결', '제작자 앞머리에 ' + deck + '이 없어요 → 설정적용.cjs를 다시 돌리세요');
else if (leftover.length) no('덱 스킬 연결', '"덱스킬-미정"이 남은 파일: ' + leftover.join(', '));
else ok('덱 스킬 연결', '제작자 필수 스킬 = ' + deck);

// 5) 덱 스킬·추가 스킬이 이 컴퓨터에 있는지 (Claude 앱 기본 스킬은 폴더에 없을 수 있음)
function skillFound(name) {
  const short = name.includes(':') ? name.split(':').pop() : name;
  const roots = [path.join(os.homedir(), '.claude', 'skills'), path.join(ROOT, '.claude', 'skills'), path.join(os.homedir(), '.claude', 'plugins')];
  let hit = false;
  function find(dir, depth) {
    if (depth > 7 || hit || !has(dir)) return;
    let list = []; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      if (!e.isDirectory() || e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const q = path.join(dir, e.name);
      if (e.name === short && has(path.join(q, 'SKILL.md'))) { hit = true; return; }
      find(q, depth + 1);
    }
  }
  roots.forEach(r => find(r, 0));
  return hit;
}
if (deck) skillFound(deck) ? ok('덱 스킬 설치', '찾음') : wa('덱 스킬 설치', '이 컴퓨터 스킬 폴더에서 못 찾음. Claude 앱에서 켠 스킬이면 괜찮아요 · 확인 필요');
const extra = Object.entries(S.추가스킬 || {}).flatMap(([k, l]) => (Array.isArray(l) ? l : []).map(n => [k, n]));
if (!extra.length) ok('추가 스킬', '없음');
else {
  const notFound = extra.filter(([, n]) => !skillFound(n));
  const label = extra.map(([k, n]) => k + ' ' + n).join(' · ');
  notFound.length ? wa('추가 스킬', label + ' → 폴더에서 못 찾음: ' + notFound.map(x => x[1]).join(', ') + ' (앱 기본 스킬이면 괜찮아요 · 확인 필요)') : ok('추가 스킬', label);
}

// 6) 팀원 모델
const models = ['industry-researcher', 'industry-analyst', 'portfolio-deck-maker', 'fact-checker'].map(a => {
  const p = path.join(ROOT, '.claude/agents', a + '.md'); const m = has(p) ? read(p).match(/^model:\s*(\S+)/m) : null; return a.split('-').pop() + ' ' + (m ? m[1] : '?');
});
models.some(x => x.endsWith('?')) ? no('팀원 모델', models.join(' · ')) : ok('팀원 모델', models.join(' · '));

// 7) 권한 훅
try {
  const st = JSON.parse(read(path.join(ROOT, '.claude/settings.json')));
  const hookOk = JSON.stringify(st).includes('권한검사.cjs');
  const run = (input) => spawnSync(process.execPath, [path.join(OPS, '권한검사.cjs'), 'auto'], { input: JSON.stringify(input), encoding: 'utf8' }).status;
  const blocked = run({ agent_type: 'portfolio-deck-maker', tool_name: 'Write', tool_input: { file_path: path.join(ROOT, 'CLAUDE.md') } });
  const allowed = run({ agent_type: 'portfolio-deck-maker', tool_name: 'Write', tool_input: { file_path: path.join(OFFICE, '산출물', 'T00', '작업중', '시험.md') } });
  hookOk && blocked === 2 && allowed === 0 ? ok('권한 훅', '제작자 규칙 파일 쓰기 막음 · 작업중 폴더 허용')
    : no('권한 훅', `settings 연결 ${hookOk ? '있음' : '없음'} · 막기 ${blocked} · 허용 ${allowed} (2·0이어야 함)`);
} catch (e) { no('권한 훅', e.message); }

// 8) 워크플로 문법
try {
  const src = read(path.join(ROOT, '.claude/workflows/industry-office.js')).replace(/^export\s+const\s+meta/m, 'const meta');
  new (Object.getPrototypeOf(async function () { }).constructor)('agent', 'parallel', 'pipeline', 'phase', 'log', 'args', 'budget', 'workflow', src);
  ok('워크플로', 'industry-office 문법 통과');
} catch (e) { no('워크플로', '문법 오류: ' + e.message); }

// 9) 노션 연결
let N = {};
try { N = JSON.parse(read(path.join(OPS, '노션연결.json'))); } catch { }
const tbl = ['업무함', '단계기록', '산출물함'].filter(k => N[k] && /^collection:\/\//.test(N[k].data_source || '') && /^https:\/\/.+\?v=/.test(N[k].view || ''));
if (N.연결상태 === '연결됨' && tbl.length === 3) ok('노션', '표 3개 · 보기 주소 있음');
else wa('노션', `미연결 또는 일부만 (${tbl.length}/3). 관제실·예약 작업을 쓰려면 office-setup 10단계`);

// 10) 관제실 화면 만들기
const b = spawnSync(process.execPath, [path.join(OPS, 'build-ops.cjs'), '--artifact'], { cwd: OFFICE, encoding: 'utf8' });
if (b.status === 0) ok('관제실 화면', (b.stdout || '').trim().split('\n').pop());
else no('관제실 화면', ((b.stderr || '').trim().split('\n').pop() || '빌드 실패'));
let A = {};
try { A = JSON.parse(read(path.join(OPS, '아티팩트.json'))); } catch { }
A.slug ? ok('관제실 게시', '게시함') : wa('관제실 게시', '아직 안 함 (선택: office-setup 11단계)');

// 11) 덱 만들기 도구 (덱 스킬이 쓰는 경우만 필요)
const pyBin = ['python', 'python3', 'py'].find(c => { const r = spawnSync(c, ['-c', 'import sys;print(sys.version_info[0])'], { encoding: 'utf8' }); return r.status === 0 && r.stdout.trim() === '3'; });
if (!pyBin) no('Python 3', '없음 → Windows: winget install Python.Python.3.12 / 맥: brew install python');
else {
  ok('Python 3', pyBin);
  const py = spawnSync(pyBin, ['-c', 'import pptx;print(pptx.__version__)'], { encoding: 'utf8' });
  py.status === 0 ? ok('python-pptx', py.stdout.trim()) : no('python-pptx', '없음 → pip install python-pptx (맥은 pip3)');
}
// 덱 노드 패키지: 제작자가 첫 덱 때 설치하므로 없으면 안내만
const DB = path.join(os.homedir(), '.cache', 'office-deckbuild');
const pk = ['pptxgenjs', 'react', 'react-dom', 'react-icons', 'sharp'];
const pkMissing = pk.filter(p => !has(path.join(DB, 'node_modules', p)));
pkMissing.length ? wa('덱 노드 패키지', '아직 없음(' + pkMissing.join(', ') + '). 첫 덱 때 제작자가 ~/.cache/office-deckbuild에 설치해요') : ok('덱 노드 패키지', pk.join(', '));
const ppt = process.platform === 'win32' && ['C:/Program Files/Microsoft Office/root/Office16/POWERPNT.EXE', 'C:/Program Files (x86)/Microsoft Office/root/Office16/POWERPNT.EXE'].some(has);
const soffice = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['soffice'], { encoding: 'utf8' }).status === 0;
ppt ? ok('장 그림', 'PowerPoint 있음') : soffice ? ok('장 그림', 'LibreOffice 있음') : wa('장 그림', 'PowerPoint·LibreOffice 없음 → 글자로만 품질 점검 (확인 필요)');

// 결과
const w = Math.max(...rows.map(r => r[1].length));
console.log('\n설치 점검 결과\n');
for (const [m, k, t] of rows) console.log(`${m} ${k.padEnd(w)}  ${t}`);
console.log(`\n${bad ? '❌ 고칠 것 ' + bad + '개' : '✅ 필수 항목 통과'}${warn ? ' · ⚠️ 확인할 것 ' + warn + '개' : ''}`);
process.exit(bad ? 1 : 0);
