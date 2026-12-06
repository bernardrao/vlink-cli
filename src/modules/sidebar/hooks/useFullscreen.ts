import { useCallback, useEffect, useState } from 'react';

// Older Safari and some Android WebViews only expose the prefixed API.
type FullscreenDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

const getFullscreenDocument = () => document as FullscreenDocument;

const readIsFullscreen = () => {
  if (typeof document === 'undefined') return false;
  const fullscreenDocument = getFullscreenDocument();
  return Boolean(fullscreenDocument.fullscreenElement ?? fullscreenDocument.webkitFullscreenElement);
};

const readIsSupported = () => {
  if (typeof document === 'undefined') return false;
  const fullscreenDocument = getFullscreenDocument();
  return Boolean(fullscreenDocument.fullscreenEnabled ?? fullscreenDocument.webkitFullscreenEnabled);
};

/**
 * Toggles the whole page in and out of browser fullscreen, which on a phone
 * hides the address bar and the system status bar. The app's shell never
 * scrolls the document, so the browser's own scroll-to-hide never fires; this
 * is the way to get that space back. iPhone Safari offers no element
 * fullscreen, so `isSupported` is false there and the control stays hidden.
 */
export function useFullscreen() {
  const [isSupported] = useState(readIsSupported);
  // Mirrors the browser's state, which also changes outside the app: the back
  // gesture or a system dialog leaves fullscreen without any click of ours.
  const [isFullscreen, setIsFullscreen] = useState(readIsFullscreen);

  useEffect(() => {
    if (!isSupported) return undefined;
    const syncFullscreen = () => setIsFullscreen(readIsFullscreen());
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, [isSupported]);

  const toggleFullscreen = useCallback(async () => {
    const fullscreenDocument = getFullscreenDocument();
    try {
      if (readIsFullscreen()) {
        await (fullscreenDocument.exitFullscreen?.() ?? fullscreenDocument.webkitExitFullscreen?.());
        return;
      }
      const root = document.documentElement as FullscreenElement;
      if (root.requestFullscreen) {
        // navigationUI: 'hide' asks Android Chrome to drop its own bars as well.
        await root.requestFullscreen({ navigationUI: 'hide' });
      } else {
        await root.webkitRequestFullscreen?.();
      }
    } catch (error) {
      // The browser may refuse (a policy, or a call it judged not user-initiated);
      // the page simply stays as it was.
      console.warn('Fullscreen toggle was refused:', error);
    }
  }, []);

  return { isSupported, isFullscreen, toggleFullscreen };
}
