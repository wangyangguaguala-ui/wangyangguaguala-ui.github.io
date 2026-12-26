// tools/smoke-test.mjs — 用无头 Chrome 跑一遍：首屏 → 模拟被试 100 秒 → 报告 → 抽屉，截图并收集控制台错误
// 用法：node tools/smoke-test.mjs [url] [outDir] [scenario]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = process.argv[2] || 'file://' + resolve('index.html');
const out = process.argv[3] || '/tmp/uxr-shots';
const scenario = process.argv[4] || 'full';
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', '--mute-audio', '--remote-debugging-port=' + port, '--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--user-data-dir=/tmp/uxr-chrome-' + port, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
let ws;
try {
  let page;
  for (let i = 0; i < 30 && !page; i++) { await sleep(300); try { page = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find((t) => t.type === 'page'); } catch (e) {} }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map(), logs = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    else if (m.method === 'Log.entryAdded' && m.params.entry.level !== 'verbose') logs.push('LOG ' + m.params.entry.level + ': ' + m.params.entry.text);
  };
  await new Promise((r) => { ws.onopen = r; });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(out + '/' + name + '.png', Buffer.from(r.result.data, 'base64')); };
  const key = async (code, k, vk) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k, windowsVirtualKeyCode: vk }); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); };
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); return r.result.result.value ?? r.result.exceptionDetails?.text; };
  const state = () => ev('JSON.stringify({mode:RP.seq.mode,running:RP.seq.running,style:RP.seq.styleId,judges:RP.metrics.judges.length,prompts:RP.dual.history.length,clues:RP.metrics.clues.length,flow:Math.round(RP.metrics.flow),char3d:RP.char3d.state,fps:Math.round(RP.perf.fps),tier:RP.perf.tier,report:RP.report.open,switches:RP.seq.switches.length})');
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(1500);
  if (process.env.FORCE_TIER) await ev('RP.perf.auto=false; RP.perf.set("' + process.env.FORCE_TIER + '")');
  await sleep(2500);
  await shot('01-idle'); logs.push('STATE idle ' + await state());
  // 点试听解锁音频 → 待机音乐（晨光序曲）响起，角色进入待机舞步
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 1250, y: 300, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 1250, y: 300, button: 'left', clickCount: 1 });
  await ev('document.getElementById("preview").click()'); await sleep(2600); await shot('01b-ambient'); logs.push('STATE ambient ' + await state());
  await ev('RP.char3d.st.zoomT = 1.5; RP.panels.hideIntro()'); await sleep(2500); await shot('01c-zoom');
  await ev('RP.char3d.st.zoomT = 1; RP.panels.showIntro()'); await sleep(600);
  if (scenario === 'quick') {
    await key('KeyA', 'a', 65); await sleep(9000); await shot('02-demo'); logs.push('STATE demo ' + await state());
  } else {
    await key('KeyA', 'a', 65);
    const marks = [12, 30, 52, 72, 92];
    let t = 0;
    for (const m of marks) { await sleep((m - t) * 1000); t = m; await shot('02-demo-' + m + 's'); logs.push('STATE ' + m + 's ' + await state()); }
    for (let i = 0; i < 30; i++) { await sleep(1000); if (await ev('RP.report.open')) break; }
    await sleep(800); await shot('03-report'); logs.push('STATE report ' + await state());
    await ev('(() => { const d = document.querySelector("#repBody .lab-details"); if (d) d.open = true; document.querySelector("#repBody").scrollTop = 900; })()'); await sleep(500); await shot('04-report-cards');
    await key('KeyV', 'v', 86); await sleep(300);
    await key('Escape', 'Escape', 27); await sleep(400);
    await key('KeyP', 'p', 80); await sleep(700); await shot('05-drawer');
    await ev('RP.panels.tab("methods")'); await sleep(400); await shot('06-methods');
    await key('KeyP', 'p', 80); await key('KeyG', 'g', 71); await sleep(500); await shot('07-guide');
    writeFileSync(out + '/report.md', await ev('RP.report.data && RP.report.data.md'));
  }
  writeFileSync(out + '/console.txt', logs.join('\n'));
  console.log(logs.filter((l) => /EXCEPTION|error|STATE|warn/i.test(l)).join('\n'));
} finally { try { ws && ws.close(); } catch (e) {} chrome.kill('SIGKILL'); }