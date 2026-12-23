#!/usr/bin/env node
// 팀원(서브에이전트) 권한 PreToolUse 훅. 프로젝트 .claude/settings.json에서 부른다.
// 사용: node 권한검사.cjs auto  (훅 입력의 agent_type으로 역할 판단)  또는 <제작자|리서치>
// 막으면 exit 2 + stderr 사유 (Claude에게 전달됨). 통과면 exit 0.
'use strict';
const path = require('path');
const os = require('os');
let role = process.argv[2] || '';
let raw = '';
process.stdin.on('data', d => (raw += d));
process.stdin.on('end', () => {
  let ev = {};
  try { ev = JSON.parse(raw || '{}'); } catch { return deny('훅 입력을 읽지 못했어요'); }
  const ROLE_OF = { 'portfolio-deck-maker': '제작자', 'industry-researcher': '리서치' };
  if (role === 'auto') role = ROLE_OF[ev.agent_type] || (ev.agent_type ? '팀원' : '총괄');
  const tool = ev.tool_name || '';
  const inp = ev.tool_input || {};
  const norm = p => path.resolve(String(p || '')).replace(/\\/g, '/').toLowerCase();
  const OFFICE = norm(path.join(__dirname, '..'));                 // 내사무실
  const CACHE = norm(path.join(os.homedir(), '.cache', 'office-deckbuild'));
  const under = (p, base) => p === base || p.startsWith(base + '/');
  const inWork = p => under(p, OFFICE + '/산출물') && /\/산출물\/[^/]+\/작업중(\/|$)/.test(p);

  if (role === '제작자') {
    if (['Write', 'Edit', 'NotebookEdit'].includes(tool)) {
      const p = norm(inp.file_path || inp.notebook_path);
      if (inWork(p) || under(p, CACHE)) return ok();
      return deny(`제작자는 산출물/<업무번호>/작업중/ 과 덱 빌드 폴더에만 쓸 수 있어요: ${inp.file_path}`);
    }
    if (tool === 'Bash' || tool === 'PowerShell') {
      const c = String(inp.command || '');
      const bad = [
        [/상태저장\.cjs|상태\.json|노션연결\.json|아티팩트\.json/, '상태·노션·아티팩트 기록은 총괄만 해요'],

        [/\bgit\s+(push|commit)|\bnpm\s+publish|\bcurl\b|\bwget\b|Invoke-WebRequest|\bscp\b/i, '외부 전송·공개 명령은 쓸 수 없어요'],
        [/\brm\s+-rf?\s+[^|;&]*산출물(?![^|;&]*작업중)/, '작업중 밖 산출물은 지울 수 없어요'],
      ];
      // 규칙·설정 파일: 읽기·실행은 허용, 쓰기 명령과 함께 나오면 막는다
      const 쓰기 = /(^|[^-])>{1,2}|\b(cp|mv|rm|tee|touch|mkdir)\b|sed\s+-i|Set-Content|Out-File|Add-Content|Remove-Item|Copy-Item|Move-Item/i;
      const c2 = c.replace(/\d?>>?\s*(\/dev\/null|nul\b|\$null)/gi, '').replace(/\d>&\d/g, '');
      if (/CLAUDE\.md|[\\/]\.claude[\\/]/i.test(c2) && 쓰기.test(c2)) return deny('규칙·팀원 설정 파일은 고칠 수 없어요');
      for (const [re, why] of bad) if (re.test(c)) return deny(why);
      return ok();
    }
    return ok();
  }

  if (role === '리서치') {
    if (/navigate$/.test(tool)) {
      const u = String(inp.url || '');
      if (u === 'back' || u === 'forward') return ok();
      if (!/^(https?:\/\/|[a-z0-9.-]+\.[a-z]{2,})/i.test(u)) return deny(`공개 웹페이지(http/https)만 열 수 있어요: ${u}`);
      if (/login|signin|sign-in|auth|account/i.test(u)) return deny('로그인이 필요한 페이지는 열지 않아요. 멈추고 총괄에게 보고하세요');
    }
    return ok();
  }
  return ok();

  function note(결과, 사유) {
    try {
      const line = JSON.stringify({ 시각: new Date().toISOString(), 역할: role, agent_type: ev.agent_type || null, 도구: tool,
        대상: String(inp.file_path || inp.url || inp.command || '').slice(0, 160), 결과, 사유: 사유 || '' });
      require('fs').appendFileSync(path.join(__dirname, '권한검사.log'), line + '\n');
    } catch {}
  }
  function ok() { if (role !== '총괄' || (/^(Write|Edit)$/.test(tool) && norm(inp.file_path).startsWith(OFFICE))) note('허용'); process.exit(0); }
  function deny(msg) { note('차단', msg); process.stderr.write('[권한검사] ' + msg + '\n'); process.exit(2); }
});
