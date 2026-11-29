import type React from 'react';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { notify } from '../events/events';
import { ValidationErrorToast } from './toast';

const SCREENSHOT_WARNING = 'Please respect privacy here. Screenshots and screen captures are discouraged in this private network.';

const looksLikeScreenshotShortcut = (event: KeyboardEvent) => {
  if (event.key === 'PrintScreen') {
    return true;
  }

  const key = event.key.toLowerCase();
  const modifier = event.metaKey || event.ctrlKey;

  if (modifier && event.shiftKey && (key === '3' || key === '4' || key === '5' || key === 's')) {
    return true;
  }

  return false;
};

const useScreenshotWarning = () => {
  const lastWarningAtRef = useRef(0);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }

    const warn = () => {
      const now = Date.now();
      if (now - lastWarningAtRef.current < 5000) {
        return;
      }
      lastWarningAtRef.current = now;
      notify<React.FC>('toast', () => <ValidationErrorToast error={SCREENSHOT_WARNING} />);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (looksLikeScreenshotShortcut(event)) {
        warn();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
};

export {
  useScreenshotWarning,
};
