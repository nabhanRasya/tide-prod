import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import {createConnector} from './connectorRoutes';

// Firebase tiruan: cukup securetoken + GET/PATCH dokumen Firestore.
function fakeFirebase() {
  const docs = new Map<string, {fields: any; updateTime: string}>();
  let clock = 0;
  const fetchImpl = (async (input: any, init: any = {}) => {
    const url = new URL(String(input));
    if (url.hostname === 'securetoken.googleapis.com') {
      const rt = new URLSearchParams(init.body).get('refresh_token')!;
      if (!rt.startsWith('rt-')) return Response.json({error: {message: 'INVALID_REFRESH_TOKEN'}}, {status: 400});
      return Response.json({id_token: `id-${rt.slice(3)}`, user_id: rt.slice(3), refresh_token: rt});
    }
    const path = url.pathname.split('/documents/')[1];
    const uid = init.headers.Authorization.replace('Bearer id-', '');
    if (!path.startsWith(`users/${uid}/`)) return Response.json({}, {status: 403});
    if (init.method !== 'PATCH') {
      const d = docs.get(path);
      return d ? Response.json(d) : Response.json({}, {status: 404});
    }
    const old = docs.get(path);
    const expected = url.searchParams.get('currentDocument.updateTime');
    if (expected ? old?.updateTime !== expected : Boolean(old)) return Response.json({}, {status: 400});
    const fields = {...old?.fields, ...JSON.parse(init.body).fields};
    docs.set(path, {fields, updateTime: `t${++clock}`});
    return Response.json({});
  }) as typeof fetch;
  return {docs, fetchImpl};
}

const CALLBACK = 'https://claude.ai/api/mcp/auth_callback';

async function setup() {
  const fb = fakeFirebase();
  const app = express();
  const {router} = createConnector({
    secret: 'x'.repeat(40),
    appUrl: '',
    firebase: {apiKey: 'k', projectId: 'p', firestoreDatabaseId: 'd'},
    search: async (query) => ({query}),
    fetchImpl: fb.fetchImpl,
  });
  app.use(router);
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    fetch(base + path, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', ...headers},
      body: JSON.stringify(body),
    });
  const form = (body: Record<string, string>) =>
    fetch(`${base}/oauth/token`, {method: 'POST', body: new URLSearchParams(body)});

  async function authorize(uid: string, allowWrite = true) {
    const {client_id} = await (await post('/oauth/register', {redirect_uris: [CALLBACK]})).json();
    const verifier = crypto.randomBytes(32).toString('base64url');
    const q = new URLSearchParams({
      client_id,
      redirect_uri: CALLBACK,
      response_type: 'code',
      state: 's1',
      code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
    });
    const page = await fetch(`${base}/oauth/authorize?${q}`, {redirect: 'manual'});
    const request = new URL(page.headers.get('location')!, base).searchParams.get('request')!;
    const {redirectTo} = await (
      await post('/oauth/approve', {request, refreshToken: `rt-${uid}`, allowWrite, timeZone: 'Asia/Jakarta'})
    ).json();
    const code = new URL(redirectTo).searchParams.get('code')!;
    const grant = {grant_type: 'authorization_code', code, client_id, redirect_uri: CALLBACK, code_verifier: verifier};
    return {client_id, grant};
  }

  const tool = async (token: string, name: string, args: object = {}) => {
    const res = await post(
      '/api/mcp',
      {jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name, arguments: args}},
      {Authorization: `Bearer ${token}`},
    );
    if (res.status !== 200) return {status: res.status, isError: true, data: null as any};
    const {result} = await res.json();
    return {status: 200, isError: result.isError, data: JSON.parse(result.content[0].text)};
  };

  return {fb, base, post, form, authorize, tool, close: () => server.close()};
}

test('MCP menolak tanpa token dan menunjuk ke metadata OAuth', async (t) => {
  const s = await setup();
  t.after(s.close);
  const res = await s.post('/api/mcp', {jsonrpc: '2.0', id: 1, method: 'tools/list'});
  assert.equal(res.status, 401);
  assert.match(res.headers.get('www-authenticate')!, /resource_metadata="http:\/\/127\.0\.0\.1:\d+\/\.well-known/);
  assert.equal((await s.tool('tide_at_palsu', 'get_cycle_summary')).status, 401);
});

test('OAuth: PKCE, kode sekali pakai, redirect asing ditolak', async (t) => {
  const s = await setup();
  t.after(s.close);
  assert.equal((await s.post('/oauth/register', {redirect_uris: ['https://jahat.example/cb']})).status, 400);
  const {client_id, grant} = await s.authorize('alice');
  assert.equal((await s.form({...grant, code_verifier: 'salah'})).status, 400);
  const tokens = await (await s.form(grant)).json();
  assert.ok(tokens.access_token);
  assert.equal((await s.form(grant)).status, 400);
  const again = await (await s.form({grant_type: 'refresh_token', refresh_token: tokens.refresh_token, client_id})).json();
  assert.ok(again.access_token);
  // refresh token tidak bisa dipakai sebagai access token
  assert.equal((await s.tool(tokens.refresh_token, 'get_cycle_summary')).status, 401);
});

test('baca, antre tulis, isolasi pengguna, izin baca-saja, dan putus akses', async (t) => {
  const s = await setup();
  t.after(s.close);
  s.fb.docs.set('users/alice/data/state', {
    updateTime: 'a',
    fields: {
      periods: {arrayValue: {values: [{mapValue: {fields: {start: {stringValue: '2026-05-01'}}}}]}},
      logs: {mapValue: {fields: {}}},
    },
  });
  const alice = await (await s.form((await s.authorize('alice')).grant)).json();
  const bob = await (await s.form((await s.authorize('bob', false)).grant)).json();

  assert.equal((await s.tool(alice.access_token, 'get_cycle_summary')).data.latestPeriod.start, '2026-05-01');
  assert.equal((await s.tool(bob.access_token, 'get_cycle_summary')).data.latestPeriod, null);

  const [a, b] = await Promise.all([
    s.tool(alice.access_token, 'log_daily_entry', {date: '2026-05-02', pain: 3}),
    s.tool(alice.access_token, 'end_period', {date: '2026-05-05'}),
  ]);
  assert.equal(a.isError, false);
  assert.equal(b.isError, false);
  const inbox = s.fb.docs.get('users/alice/private/connector')!;
  assert.equal(inbox.fields.changes.arrayValue.values.length, 2);
  assert.equal((await s.tool(alice.access_token, 'list_recent_logs')).data.logs[0].pain, 3);
  assert.equal((await s.tool(alice.access_token, 'start_period', {date: '2999-01-01'})).isError, true);
  assert.equal((await s.tool(alice.access_token, 'start_period', {date: '2026-02-31'})).isError, true);
  assert.equal((await s.tool(bob.access_token, 'start_period', {date: '2026-05-02'})).isError, true);

  inbox.fields.revokedAt = {timestampValue: new Date(Date.now() + 1000).toISOString()};
  assert.equal((await s.tool(alice.access_token, 'get_cycle_summary')).status, 401);
  assert.equal((await s.tool(bob.access_token, 'get_cycle_summary')).status, 200);
});
