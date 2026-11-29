// Ember Clash — screenshot helper.
//
// Drives the Playwright-bundled headless Chrome over its DevTools protocol,
// loads a ?shot= URL, waits until the page sets window.__shotReady, then
// saves a JPEG. No dependencies beyond Node's standard library.
//
//   node tools/shot.mjs <url> <out.jpg> [width] [height] [quality]

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const [url, out, widthArg, heightArg, qualityArg] = process.argv.slice(2);
const width = Number(widthArg || 1280);
const height = Number(heightArg || 720);
const quality = Number(qualityArg || 85);

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const PORT = 19400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=/tmp/chrome-shot-${PORT}`,
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function devtools(path) {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}${path}`);
      if (res.ok) return await res.json();
    } catch { /* Chrome is not up yet */ }
    await sleep(200);
  }
  throw new Error('chrome devtools did not come up');
}

let socket;
try {
  const targets = await devtools('/json/list');
  const page = targets.find((t) => t.type === 'page');
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  let nextId = 0;
  const waiting = new Map();
  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && waiting.has(msg.id)) {
      waiting.get(msg.id)(msg);
      waiting.delete(msg.id);
    }
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    waiting.set(id, (msg) => {
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    });
    socket.send(JSON.stringify({ id, method, params }));
  });

  await call('Page.enable');
  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: false,
  });
  await call('Page.navigate', { url });
  let ready = false;
  for (let i = 0; i < 150; i++) {
    await sleep(200);
    const r = await call('Runtime.evaluate', {
      expression: 'window.__shotReady === true',
      returnByValue: true,
    });
    if (r.result && r.result.value === true) { ready = true; break; }
  }
  if (!ready) throw new Error(`page never became ready: ${url}`);
  const shot = await call('Page.captureScreenshot', { format: 'jpeg', quality });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`wrote ${out}`);
} finally {
  try { socket?.close(); } catch { /* already closed */ }
  chrome.kill('SIGKILL');
}
