import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { chatModelAtp, ChatTelemetryBadges } from '../../components/ChatTelemetryBadges';

test('chat ATP comes from explicit available model snapshot, never the rule/template value', () => {
  assert.equal(chatModelAtp({ activatedBrainState: { atpPercentage: 100 } }), null);
  assert.equal(chatModelAtp({ schema: 'oi.chat-trace.v1', snapshot: { available: false, atpPercentage: 100 } }), null);
  assert.equal(chatModelAtp({ schema: 'oi.chat-trace.v1', snapshot: { available: true, atpPercentage: 99.998747 } }), 99.998747);
  for (const value of [NaN, Infinity, -1, 101, '100', null]) {
    assert.equal(chatModelAtp({ schema: 'oi.chat-trace.v1', snapshot: { available: true, atpPercentage: value } }), null);
  }
});
test('visible chat badges preserve precision and explicitly label reduced-model values', () => {
  const telemetry: any = { dopamineUm: .05, atpPercentage: 100, fearLevel: .2 };
  const known = renderToStaticMarkup(<ChatTelemetryBadges telemetry={telemetry} modelAtp={99.998747} tone="শান্ত" />);
  assert.match(known, /99\.9987%/);
  assert.doesNotMatch(known, /100%/);
  assert.match(known, /মেজাজের লেবেল/);
  assert.match(known, /মানব অনুভূতি\/শরীরের পরিমাপ নয়/);
  const unavailable = renderToStaticMarkup(<ChatTelemetryBadges telemetry={telemetry} modelAtp={null} />);
  assert.match(unavailable, /অনুপলব্ধ/);
  assert.doesNotMatch(unavailable, /100%/);
});
