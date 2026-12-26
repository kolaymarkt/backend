import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { ErpClient } from './erp-client.ts';

/**
 * Starts this many requests at the same moment and returns when each one was sent, in milliseconds.
 * Nothing goes to Reybex: `fetch` and the clock are replaced, so 40 seconds pass in an instant.
 */
async function sendAtOnce(t: TestContext, amount: number): Promise<number[]> {
  const sentAt: number[] = [];
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.mock.method(globalThis, 'fetch', async () => {
    sentAt.push(Date.now());
    return new Response('[]');
  });

  const erp = new ErpClient('password', false);
  const requests = Promise.all(Array.from({ length: amount }, () => erp.get('/domains/brand')));

  for (let time = 0; sentAt.length < amount && time < 120_000; time += 100) {
    t.mock.timers.tick(100);
    await new Promise(resolve => setImmediate(resolve));   // lets the waiting requests continue
  }
  await requests;
  return sentAt;
}

test('never more than 30 requests in 10 seconds, even if 100 start at once', async t => {
  const sentAt = await sendAtOnce(t, 100);
  assert.equal(sentAt.length, 100);

  for (const start of sentAt) {
    const inTenSeconds = sentAt.filter(time => time >= start && time <= start + 10_000).length;
    assert.ok(inTenSeconds <= 30, `${inTenSeconds} requests in 10 seconds`);
  }
});

test('up to 30 requests do not wait at all', async t => {
  const sentAt = await sendAtOnce(t, 30);
  assert.equal(new Set(sentAt).size, 1);
});

test('a dry run never writes', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('{}'));
  assert.equal(await new ErpClient('password', false).post('/material', { sku: '20001' }), null);
  assert.equal(fetch.mock.callCount(), 0);
});
