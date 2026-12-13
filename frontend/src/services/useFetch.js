import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errorText } from './api';

// Loads data from the API and tracks loading and error states.
// "refreshMs" reloads quietly so availability stays up to date.
export default function useFetch(url, refreshMs) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const latest = useRef(0);

  const load = useCallback(async () => {
    const id = ++latest.current;
    try {
      const { data } = await api.get(url);
      if (id === latest.current) setState({ data, loading: false, error: '' });
    } catch (err) {
      if (id === latest.current) setState((s) => ({ ...s, loading: false, error: errorText(err) }));
    }
  }, [url]);

  useEffect(() => {
    load();
    if (!refreshMs) return undefined;
    const timer = setInterval(load, refreshMs);
    return () => clearInterval(timer);
  }, [load, refreshMs]);

  return { ...state, reload: load };
}
