import { useCallback, useEffect, useState } from 'react';

// fn(signal) -> Promise. Refetches when `key` changes. keepPrevious keeps old data visible while loading.
export default function useApi(fn, key, { keepPrevious = false } = {}) {
  const [state, setState] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ac = new AbortController();
    setState((s) => ({ loading: true, data: keepPrevious ? s.data : undefined }));
    Promise.resolve()
      .then(() => fn(ac.signal))
      .then((data) => setState({ data, loading: false }))
      .catch((error) => {
        if (error && error.name !== 'AbortError') setState({ error, loading: false });
      });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}

export function useDocumentTitle(title) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}
