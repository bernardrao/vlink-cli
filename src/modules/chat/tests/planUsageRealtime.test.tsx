import assert from 'node:assert/strict';

import { renderHook } from '@testing-library/react';
import { test } from 'vitest';

import { useChatRealtimeHandlers } from '@/modules/chat/hooks/useChatRealtimeHandlers';
import type { ClaudePlanUsage, ServerEvent, ProjectSession } from '@/shared/types';
import type { SessionStore } from '@/modules/chat/hooks/useSessionStore';

/**
 * The server reports the account's Claude 5h / 7d plan usage as a `plan_usage`
 * status. Plan limits belong to the account, so a reading from any session
 * applies, and it must never reach the session's activity text the way other
 * status texts do.
 */

const renderHandlers = () => {
  let listener: ((event: ServerEvent) => void) | null = null;
  const readings: ClaudePlanUsage[] = [];
  const processingTexts: Array<string | undefined> = [];

  renderHook(() => useChatRealtimeHandlers({
    isActive: true,
    subscribe: (fn) => {
      listener = fn;
      return () => { listener = null; };
    },
    provider: 'claude',
    selectedSession: { id: 'viewed-session' } as ProjectSession,
    currentSessionId: 'viewed-session',
    setTokenBudget: () => {},
    setPlanUsage: (planUsage) => readings.push(planUsage),
    pendingPermissionRequests: [],
    setPendingPermissionRequests: () => {},
    streamTimerRef: { current: null },
    accumulatedStreamRef: { current: '' },
    lastSeqRef: { current: new Map() },
    statusCheckSentAtRef: { current: new Map() },
    requestLatestMessages: async () => {},
    sessionStore: {} as SessionStore,
    onSessionProcessing: (_sessionId, activity) => processingTexts.push(activity?.statusText ?? undefined),
  }));

  const dispatch = (event: ServerEvent) => listener?.(event);
  return { readings, processingTexts, dispatch };
};

const PLAN_USAGE: ClaudePlanUsage = {
  fiveHour: { utilization: 9, resetsAt: '2026-12-06T09:20:00Z' },
  sevenDay: { utilization: 62, resetsAt: '2026-12-07T12:00:00Z' },
};

const planUsageEvent = (sessionId: string): ServerEvent => ({
  kind: 'status',
  text: 'plan_usage',
  sessionId,
  planUsage: PLAN_USAGE,
} as unknown as ServerEvent);

test('adopts plan usage from any session, since the limits are per account', () => {
  const { readings, dispatch } = renderHandlers();

  dispatch(planUsageEvent('viewed-session'));
  dispatch(planUsageEvent('some-other-session'));

  assert.equal(readings.length, 2);
  assert.deepEqual(readings[0], PLAN_USAGE);
});

test('a plan usage status is never shown as session activity', () => {
  const { processingTexts, dispatch } = renderHandlers();

  dispatch(planUsageEvent('viewed-session'));

  assert.deepEqual(processingTexts, []);
});
