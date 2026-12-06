import assert from 'node:assert/strict';
import test from 'node:test';

import { extractClaudePlanUsage } from '@/modules/providers/list/claude/claude-runtime.provider.js';

// Shape captured from the SDK's usage_EXPERIMENTAL call on a subscription login.
const SUBSCRIPTION_USAGE = {
  subscription_type: 'max',
  rate_limits_available: true,
  rate_limits: {
    five_hour: { utilization: 10, utilization_precise: 9.2, resets_at: '2026-12-06T09:20:00.145763+00:00' },
    seven_day: { utilization: 62, utilization_precise: 61.8, resets_at: '2026-12-07T12:00:00.145789+00:00' },
  },
};

test('a subscription answer yields both plan windows', () => {
  assert.deepEqual(extractClaudePlanUsage(SUBSCRIPTION_USAGE), {
    fiveHour: { utilization: 10, resetsAt: '2026-12-06T09:20:00.145763+00:00' },
    sevenDay: { utilization: 62, resetsAt: '2026-12-07T12:00:00.145789+00:00' },
  });
});

test('API key, Bedrock and Vertex logins have no plan usage to show', () => {
  // The composer hides the rows instead of showing a misleading 0%.
  assert.equal(extractClaudePlanUsage({ rate_limits_available: false, rate_limits: null }), null);
});

test('a window the endpoint left out stays null while the other is kept', () => {
  const planUsage = extractClaudePlanUsage({
    rate_limits_available: true,
    rate_limits: { five_hour: null, seven_day: { utilization: 130, resets_at: null } },
  });
  assert.deepEqual(planUsage, { fiveHour: null, sevenDay: { utilization: 100, resetsAt: null } });
});

test('an answer with neither window, or no answer at all, is no reading', () => {
  assert.equal(extractClaudePlanUsage({ rate_limits_available: true, rate_limits: {} }), null);
  assert.equal(extractClaudePlanUsage(null), null);
  assert.equal(extractClaudePlanUsage({ rate_limits_available: true, rate_limits: { five_hour: { utilization: 'x' } } }), null);
});
