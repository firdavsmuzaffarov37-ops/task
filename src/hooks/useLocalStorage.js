import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Persist React state in LocalStorage (JSON encoded).
 * Keeps multiple tabs in sync via the `storage` event.
 */
export default function useLocalStorage(key, initialValue) {
  const initialRef = useRef(initialValue);

  const read = useCallback(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw);
    } catch (err) {
      console.warn(`useLocalStorage: failed to read "${key}"`, err);
    }
    const init = initialRef.current;
    return typeof init === 'function' ? init() : init;
  }, [key]);

  const [value, setValue] = useState(read);

  // Write on every change
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn(`useLocalStorage: failed to write "${key}"`, err);
    }
  }, [key, value]);

  // Cross-tab sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === key && e.newValue !== null) {
        try {
          setValue(JSON.parse(e.newValue));
        } catch {
          /* ignore malformed data */
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  return [value, setValue];
}
