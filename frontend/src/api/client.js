export function createApiClient({ fetchImpl = (...args) => fetch(...args), onExpired = () => {} } = {}) {
  let token;
  return {
    setToken(value) { token = value; },
    async request(path, options = {}) {
      const requestToken = token;
      const timeout = AbortSignal.timeout(10000);
      const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
      const response = await fetchImpl(`/api${path}`, {
        ...options,
        headers: {
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...(requestToken ? { Authorization: `Bearer ${requestToken}` } : {}),
          ...options.headers,
        },
        signal,
      });
      const data = await response.json().catch(() => ({}));
      // A late 401 from an older request must not clear a newer login.
      if (response.status === 401 && requestToken && token === requestToken) {
        token = undefined;
        onExpired();
      }
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join('. ') : data.message || `Ошибка запроса (${response.status})`);
      return data;
    },
  };
}
const client = createApiClient({ onExpired: () => window.dispatchEvent(new Event('auth:expired')) });
export const api = client.request;
export const setToken = client.setToken;
export const json = (method, data) => ({ method, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
