import assert from 'node:assert/strict';

import { act, renderHook } from '@testing-library/react';
import { afterEach, test, vi } from 'vitest';

import { useFullscreen } from '@/modules/sidebar/hooks/useFullscreen';

/**
 * On a phone the app shell never scrolls the document, so the browser never
 * hides its address bar by itself; the fullscreen button in the sidebar header is the way to
 * reclaim that space. These cover the toggle and staying in step with the
 * browser when fullscreen ends without the app (the back gesture).
 */

let fullscreenElement: Element | null = null;

const stubFullscreenApi = (enabled: boolean) => {
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => enabled });
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fullscreenElement });
  const requestFullscreen = vi.fn(async () => {
    fullscreenElement = document.documentElement;
    document.dispatchEvent(new Event('fullscreenchange'));
  });
  const exitFullscreen = vi.fn(async () => {
    fullscreenElement = null;
    document.dispatchEvent(new Event('fullscreenchange'));
  });
  Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: requestFullscreen });
  Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exitFullscreen });
  return { requestFullscreen, exitFullscreen };
};

afterEach(() => {
  fullscreenElement = null;
});

test('enters and leaves fullscreen on the whole page', async () => {
  const { requestFullscreen, exitFullscreen } = stubFullscreenApi(true);
  const { result } = renderHook(() => useFullscreen());

  assert.equal(result.current.isSupported, true);
  assert.equal(result.current.isFullscreen, false);

  await act(() => result.current.toggleFullscreen());
  assert.equal(requestFullscreen.mock.calls.length, 1);
  assert.equal(result.current.isFullscreen, true);

  await act(() => result.current.toggleFullscreen());
  assert.equal(exitFullscreen.mock.calls.length, 1);
  assert.equal(result.current.isFullscreen, false);
});

test('follows the browser when fullscreen ends outside the app', async () => {
  stubFullscreenApi(true);
  const { result } = renderHook(() => useFullscreen());
  await act(() => result.current.toggleFullscreen());

  act(() => {
    fullscreenElement = null;
    document.dispatchEvent(new Event('fullscreenchange'));
  });

  assert.equal(result.current.isFullscreen, false);
});

test('reports no support where the browser offers no element fullscreen', () => {
  stubFullscreenApi(false);
  const { result } = renderHook(() => useFullscreen());

  assert.equal(result.current.isSupported, false);
});
