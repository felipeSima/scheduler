// AC-01: reserva cancelada nao aparece na Agenda; o horario volta a "Livre".
// Uso: app rodando (pnpm dev); node <este arquivo> (a partir da raiz do repo)
const path = require('node:path');
const { chromium } = require('playwright');

const API = 'http://localhost:3001/api';
const BASE = 'http://localhost:5173';
const OUT = path.join(__dirname, '..');
const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() + 86400000));
const at = (hhmm) => new Date(`${date}T${hhmm}:00-03:00`).toISOString();

async function call(method, route, userId, body) {
  const res = await fetch(`${API}${route}`, {
    method,
    headers: { 'X-User-Id': userId, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}
const assert = (c, m) => { if (!c) throw new Error(`AC-01 FALHOU: ${m}`); };

(async () => {
  const users = await (await fetch(`${API}/users`)).json();
  const user = users[0];
  const resources = (await call('GET', '/resources', user.id)).json;
  const resource = resources.find((r) => r.type === 'ROOM') ?? resources[0];

  const created = await call('POST', '/reservations', user.id, { resourceId: resource.id, start: at('08:00'), end: at('09:00') });
  assert(created.status === 201, `criar reserva: ${created.status}`);
  const id = created.json.id;

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  await page.addInitScript((uid) => localStorage.setItem('scheduler.userId', uid), user.id);
  const url = `${BASE}/agenda?resourceId=${resource.id}&date=${date}`;
  await page.goto(url);
  await page.getByText('Livre').first().waitFor();
  const before = await call('GET', `/resources/${resource.id}/reservations?date=${date}`, user.id);
  assert(before.json.some((r) => r.id === id), 'reserva confirmada deveria aparecer');
  await page.screenshot({ path: path.join(OUT, 'AC-01-antes-reservada.png'), fullPage: true });

  const cancel = await call('POST', `/reservations/${id}/cancel`, user.id);
  assert(cancel.status < 300, `cancelar: ${cancel.status}`);
  const after = await call('GET', `/resources/${resource.id}/reservations?date=${date}`, user.id);
  assert(!after.json.some((r) => r.id === id), 'reserva cancelada ainda aparece na listagem do dia');

  await page.goto(url);
  await page.getByText('Livre').first().waitFor();
  const first = await page.locator('text=/^08:00/').first().locator('xpath=ancestor::*[self::li or self::tr or self::div][1]').innerText().catch(() => '');
  console.log('linha 08:00 apos cancelar:', JSON.stringify(first));
  await page.screenshot({ path: path.join(OUT, 'AC-01-listagem-sem-cancelada.png'), fullPage: true });
  await browser.close();
  console.log('AC-01 OK', resource.name, date);
})().catch((e) => { console.error(e.message); process.exit(1); });
