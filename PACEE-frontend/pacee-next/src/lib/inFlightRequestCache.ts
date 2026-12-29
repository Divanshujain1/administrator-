/** Coalesce identical concurrent reads without retaining stale results. */
export function createInFlightRequestCache() {
  const requests = new Map<string, Promise<unknown>>();

  return function request<T>(key: string, load: () => Promise<T>): Promise<T> {
    const existing = requests.get(key);
    if (existing) return existing as Promise<T>;

    const pending = Promise.resolve().then(load);
    requests.set(key, pending);
    const clear = () => {
      if (requests.get(key) === pending) requests.delete(key);
    };
    void pending.then(clear, clear);
    return pending;
  };
}
