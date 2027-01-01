import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_CHAT_SETTINGS,
  deleteThreadById,
  deriveThreadTitle,
  formatRelativeShort,
  normalizeChatSettings,
  upsertThread,
} from './chatStore';
import {getPhaseMood} from './phaseTheme';

test('normalizeChatSettings falls back safely for invalid values', () => {
  assert.deepEqual(normalizeChatSettings(null), DEFAULT_CHAT_SETTINGS);
  const s = normalizeChatSettings({
    assistantName: '  Luna  ',
    tone: 'ringkas',
    length: 'invalid',
    includeCycleContext: false,
    showQuickPrompts: true,
    customInstruction: 'a'.repeat(400),
  });
  assert.equal(s.assistantName, 'Luna');
  assert.equal(s.tone, 'ringkas');
  assert.equal(s.length, 'sedang');
  assert.equal(s.includeCycleContext, false);
  assert.equal(s.customInstruction.length, 300);
});

test('upsertThread creates, strips images, preserves title, sorts newest first, and deletes cleanly', () => {
  const msgs = [{role: 'user', content: 'Perutku agak kram sejak pagi tadi dan butuh saran', image: 'data:image/png;base64,ABC'}];
  const title = deriveThreadTitle(msgs);
  assert.ok(title.endsWith('…'));
  assert.ok(title.length <= 44);

  const t1 = upsertThread([], 'id-1', msgs, 1000);
  assert.equal(t1.length, 1);
  assert.equal('image' in t1[0].messages[0], false);

  const t2 = upsertThread(t1, 'id-2', [{role: 'user', content: 'Halo Binar'}], 2000);
  assert.deepEqual(t2.map((t) => t.id), ['id-2', 'id-1']);

  const updated = upsertThread(t2, 'id-1', [...msgs, {role: 'assistant', content: 'Istirahat ya'}], 3000);
  assert.deepEqual(updated.map((t) => t.id), ['id-1', 'id-2']);
  assert.equal(updated[0].messages.length, 2);

  assert.deepEqual(deleteThreadById(updated, 'id-1').map((t) => t.id), ['id-2']);
});

test('formatRelativeShort and getPhaseMood return valid display values', () => {
  const now = 1_000_000_000;
  assert.equal(formatRelativeShort(now - 10_000, now), 'Baru saja');
  assert.equal(formatRelativeShort(now - 5 * 60_000, now), '5 mnt');
  assert.equal(formatRelativeShort(now - 3 * 3_600_000, now), '3 jam');
  assert.equal(getPhaseMood('folikular').glowClass, 'mu-hero-glow--folikular');
  assert.equal(getPhaseMood('subur').glowClass, 'mu-hero-glow--subur');
  assert.equal(getPhaseMood('unknown').key, 'empty');
});
