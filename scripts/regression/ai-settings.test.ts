import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { GET, POST } from '../../app/api/ai-settings/route';
import { POST as interpret } from '../../app/api/interpret/route';
import { readInterpretStream } from '../../lib/ziwei/interpret-stream';

const origin = 'http://localhost:3000';
const request = (body: object, url = origin) => new Request(`${url}/api/ai-settings`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: url }, body: JSON.stringify(body),
});
const send = (body: object) => POST(request(body));
const fake = (format: string, name: string) => ({
  action: 'save', name, format, baseUrl: format === 'gemini' ? 'https://gemini.example/v1beta' : 'https://example.com/v1',
  model: format === 'gemini' ? 'gemini-test' : 'vendor/model', apiKey: 'secret-test-key',
});

async function main() {
  const cwd = process.cwd();
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ziwei-settings-test-'));
  const originalFetch = globalThis.fetch;
  const oldKey = process.env.GEMINI_API_KEY;
  process.chdir(dir);
  delete process.env.GEMINI_API_KEY;
  try {
    assert.equal((await GET(new Request('http://evil.example/api/ai-settings'))).status, 403);
    assert.equal((await POST(request(fake('openai', 'Invalid'), 'http://evil.example'))).status, 403);
    assert.equal((await send({ ...fake('openai', 'Bad URL'), baseUrl: 'http://example.com/v1' })).status, 400);
    assert.equal((await send({ ...fake('openai', 'Bad URL'), baseUrl: 'https://user:pass@example.com/v1' })).status, 400);
    let response = await send(fake('gemini', 'Gemini'));
    let store = await response.json();
    assert.equal(response.status, 200);
    assert.ok(!JSON.stringify(store).includes('secret-test-key'));
    const gemini = store.activeId;
    response = await send(fake('openai', 'OpenAI'));
    store = await response.json();
    const openai = store.providers.find((p: { name: string }) => p.name === 'OpenAI').id;
    assert.equal(store.activeId, gemini);
    response = await send({ ...fake('openai', 'Đã đổi tên'), id: openai, apiKey: '' });
    store = await response.json();
    assert.equal(store.providers.find((p: { id: string }) => p.id === openai).hasKey, true);
    response = await send({ action: 'activate', id: openai });
    assert.equal((await response.json()).activeId, openai);
    globalThis.fetch = async (url, init) => {
      assert.equal(String(url), 'https://example.com/v1/chat/completions');
      assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer secret-test-key');
      assert.equal(init?.redirect, 'error');
      assert.ok(typeof init?.body === 'string');
      const body = JSON.parse(init.body);
      assert.equal(body.model, 'vendor/model');
      assert.equal(body.stream, false);
      assert.ok(!init.body.includes('Private name'));
      return Response.json({ choices: [{ message: { content: 'Luận giải mẫu' }, finish_reason: 'stop' }] });
    };
    const chart = { birthInfo: { year: 2000, name: 'Private name' }, palaces: Array.from({ length: 12 }, () => ({})) };
    const result = await interpret(new Request(`${origin}/api/interpret`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ chart, messages: [{ role: 'user', content: 'Tổng quan' }] }),
    }));
    let text = '';
    await readInterpretStream(result, value => { text = value; });
    assert.equal(text, 'Luận giải mẫu');
    response = await send({ action: 'delete', id: openai });
    store = await response.json();
    assert.equal(store.activeId, gemini);
    assert.equal((await send({ action: 'activate-env' })).status, 400);
    process.env.GEMINI_API_KEY = 'legacy-test-key';
    response = await send({ action: 'activate-env' });
    store = await response.json();
    assert.equal(store.activeId, null);
    assert.equal(store.envGeminiAvailable, true);
    assert.ok(!JSON.stringify(store).includes('legacy-test-key'));
    response = await GET(new Request(`${origin}/api/ai-settings`));
    assert.ok(!(await response.text()).includes('secret-test-key'));
  } finally {
    globalThis.fetch = originalFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = oldKey;
    process.chdir(cwd);
    await rm(dir, { recursive: true, force: true });
  }
  console.log('AI settings and OpenAI-compatible interpretation regressions passed');
}
main().catch(cause => { console.error(cause); process.exitCode = 1; });
