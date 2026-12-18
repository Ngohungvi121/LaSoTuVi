import assert from 'node:assert/strict';
import { POST } from '../../app/api/interpret/route';
import { readInterpretStream } from '../../lib/ziwei/interpret-stream';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { generateChart } from '../../lib/ziwei/algorithm';
import { formatInterpretation, interpretChart } from '../../lib/ziwei/interpret-chart';
import { vietnameseTerm } from '../../lib/ziwei/vietnamese';
import { BRANCHES } from '../../lib/ziwei/constants';

const chart = {
  birthInfo: { year: 2000, month: 1, day: 1, hour: 4, gender: 'male', name: 'Private name', city: 'Private city', longitude: 105 },
  palaces: Array.from({ length: 12 }, (_, branch) => ({ branch, stars: [] })),
  lunarInfo: { lunarYear: 2000 },
};
const payload = { chart, messages: [{ role: 'user', content: 'Tổng quan' }] };
const request = (body: unknown, origin = 'http://localhost:3000') => new Request('http://localhost:3000/api/interpret', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: origin },
  body: JSON.stringify(body),
});

async function main() {
  const sample = generateChart({ year: 1992, month: 6, day: 24, hour: 6, gender: 'male' });
  const projected = interpretChart(sample);
  assert.equal(projected.menhDiaChi, vietnameseTerm(BRANCHES[sample.mingGongBranch]));
  assert.equal(projected.thanDiaChi, vietnameseTerm(BRANCHES[sample.shenGongBranch]));
  assert.equal(projected.daiHanHienTai?.tuTuoi, sample.daXians[sample.currentDaXianIndex].startAge);
  assert.equal(projected.daiHanHienTai?.cung, vietnameseTerm(sample.daXians[sample.currentDaXianIndex].palaceName));
  for (const palace of sample.palaces) {
    const translated = projected.cacCung.find(p => p.diaChi === vietnameseTerm(BRANCHES[palace.branch]));
    assert.ok(translated);
    assert.equal(translated.cung, vietnameseTerm(palace.name));
    for (const star of palace.stars) assert.ok(translated.sao.some(s => s.ten === vietnameseTerm(star.name)));
  }
  assert.ok(!/[\u3400-\u9fff]/u.test(JSON.stringify(projected)), 'Known chart terms should be Vietnamese');
  assert.ok(!/branch|currentDaXianIndex|longitude|province|birthInfo/.test(JSON.stringify(projected)));
  assert.equal(formatInterpretation('巨门旺, 天梁化禄, branch 6 và branch 0.'), 'Cự Môn Vượng, Thiên Lương Hóa Lộc, địa chi Ngọ và địa chi Tý.');
  assert.equal(formatInterpretation('未知术语'), '未知术语', 'Unknown Chinese terms must not be guessed');

  const cwd = process.cwd();
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ziwei-gemini-test-'));
  process.chdir(dir);
  delete process.env.GEMINI_API_KEY;
  assert.equal((await POST(request(payload))).status, 503);
  process.env.GEMINI_API_KEY = 'test-key-not-real';
  delete process.env.GEMINI_MODEL;
  assert.equal((await POST(request(payload, 'http://evil.example'))).status, 403);
  assert.equal((await POST(request({ ...payload, chart: {} }))).status, 400);
  assert.equal((await POST(request({ ...payload, messages: [{ role: 'system', content: 'x' }] }))).status, 400);

  const originalFetch = globalThis.fetch;
  let outbound = '';
  globalThis.fetch = async (input, init) => {
    assert.match(String(input), /models\/gemini-3\.8-flash:generateContent$/);
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('x-goog-api-key'), 'test-key-not-real');
    assert.ok(typeof init?.body === 'string');
    outbound = init.body;
    return Response.json({ candidates: [{ content: { parts: [{ text: '巨门旺 tại branch 6' }] }, finishReason: 'STOP' }] });
  };
  try {
    const response = await POST(request(payload));
    assert.equal(response.status, 200);
    assert.ok(outbound.includes('Tổng quan'));
    assert.ok(!outbound.includes('Private name'));
    assert.ok(!outbound.includes('Private city'));
    assert.ok(!outbound.includes('longitude'));
    let text = '';
    await readInterpretStream(response, value => { text = value; });
    assert.equal(text, 'Cự Môn Vượng tại địa chi Ngọ');
    const fullChart = { ...sample, birthInfo: { ...sample.birthInfo, name: 'Private name', city: 'Private city' } };
    assert.equal((await POST(request({ chart: fullChart, messages: payload.messages }))).status, 200);
    assert.ok(outbound.includes('menhDiaChi'));
    assert.ok(!/[\u3400-\u9fff]/u.test(outbound));
    assert.ok(!outbound.includes('Private name') && !outbound.includes('Private city'));
    assert.ok(!outbound.includes('currentDaXianIndex') && !outbound.includes('branch'));

    const bytes = new TextEncoder().encode('data: {"delta":{"text":"Việt Nam"}}\r\n\r\ndata: [DONE]\r\n\r\n');
    const fragmented = new Response(new ReadableStream({
      start(controller) { for (const byte of bytes) controller.enqueue(Uint8Array.of(byte)); controller.close(); },
    }));
    text = '';
    await readInterpretStream(fragmented, value => { text = value; });
    assert.equal(text, 'Việt Nam');
    await assert.rejects(() => readInterpretStream(new Response('data: {"delta":{"text":"thiếu"}}\n\n'), () => {}), /chưa hoàn tất/);

    globalThis.fetch = async () => Response.json({}, { status: 429 });
    const quota = await POST(request(payload));
    assert.equal(quota.status, 502);
    await assert.rejects(() => readInterpretStream(quota, () => {}), /hạn mức/);
    globalThis.fetch = async () => Response.json({}, { status: 503 });
    const unavailable = await POST(request(payload));
    assert.equal(unavailable.status, 502);
    await assert.rejects(() => readInterpretStream(unavailable, () => {}), /tạm thời không khả dụng/);
    globalThis.fetch = async () => Response.json({ promptFeedback: { blockReason: 'SAFETY' } });
    assert.equal((await POST(request(payload))).status, 502);
    globalThis.fetch = async () => Response.json({ candidates: [{ content: { parts: [{ text: 'partial' }] }, finishReason: 'MAX_TOKENS' }] });
    assert.equal((await POST(request(payload))).status, 502);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.GEMINI_API_KEY;
    process.chdir(cwd);
    await rm(dir, { recursive: true, force: true });
  }
  console.log('Gemini interpretation API and SSE regressions passed');
}

main().catch(cause => { console.error(cause); process.exitCode = 1; });
