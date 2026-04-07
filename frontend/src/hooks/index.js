import { useState, useEffect, useCallback } from 'react';
import { extractError } from '../api/index.js';

export const useAsync = (asyncFn, immediate = false) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(
    async (...args) => {
      try {
        setLoading(true);
        setError(null);
        const res = await asyncFn(...args);
        setData(res.data);
        return res.data;
      } catch (err) {
        const msg = extractError(err);
        setError(msg);
        throw new Error(msg);
      } finally {
        setLoading(false);
      }
    },
    [asyncFn]
  );

  return { data, loading, error, execute, setData };
};

export const useFetch = (apiFn, deps = [], options = {}) => {
  const { data, loading, error, execute, setData } = useAsync(apiFn);

  useEffect(() => {
    // Caller controls re-fetch timing by passing explicit dependencies.
    execute(...(options.args || []));
  }, deps);

  return { data, loading, error, refetch: execute, setData };
};

export const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    // Delay updates to reduce request bursts while user is typing.
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

