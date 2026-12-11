import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs `loader` on mount and whenever `deps` change, ignoring responses from superseded calls.
 * Returns { data, loading, error, reload }.
 */
export function useAsync(loader, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const latest = useRef(0);

  const run = useCallback(() => {
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    return loader()
      .then((data) => {
        if (id === latest.current) setState({ data, loading: false, error: '' });
      })
      .catch((err) => {
        if (id === latest.current) setState((s) => ({ ...s, loading: false, error: err.message }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { ...state, reload: run };
}
