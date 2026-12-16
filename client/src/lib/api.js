const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const API_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, { method = 'GET', body, query, headers = {}, isForm = false, auth = true, signal, timeout = API_TIMEOUT_MS } = {}) {
  const url = new URL(`${API_BASE}/api/v1${path}`, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    });
  }
  const requestHeaders = new Headers(headers);
  const tokenKey = auth === 'customer' ? 'swiftlux.customerAccessToken' : 'swiftlux.accessToken';
  const token = auth ? sessionStorage.getItem(tokenKey) : null;
  if (token) requestHeaders.set('Authorization', `Bearer ${token}`);
  if (body !== undefined && !isForm) requestHeaders.set('Content-Type', 'application/json');
  const controller = new AbortController();
  const timeoutId = timeout > 0 ? window.setTimeout(() => controller.abort(new DOMException('Request timed out.', 'TimeoutError')), timeout) : null;
  const abortRequest = () => controller.abort(signal?.reason);
  if (signal?.aborted) abortRequest();
  else signal?.addEventListener('abort', abortRequest, { once: true });

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      credentials: 'include',
      signal: controller.signal,
      ...(body !== undefined ? { body: isForm ? body : JSON.stringify(body) } : {}),
    });
    if (response.status === 401 && auth && !path.endsWith('/refresh')) {
      const refreshKind = auth === 'customer' ? 'customer-auth' : 'auth';
      const refreshResponse = await fetch(new URL(`${API_BASE}/api/v1/${refreshKind}/refresh`, window.location.origin), {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
      });
      if (refreshResponse.ok) {
        const refreshed = await refreshResponse.json().catch(() => ({}));
        if (refreshed.accessToken) {
          sessionStorage.setItem(tokenKey, refreshed.accessToken);
          requestHeaders.set('Authorization', `Bearer ${refreshed.accessToken}`);
          response = await fetch(url, {
            method,
            headers: requestHeaders,
            credentials: 'include',
            signal: controller.signal,
            ...(body !== undefined ? { body: isForm ? body : JSON.stringify(body) } : {}),
          });
        }
      } else if (refreshResponse.status === 401) {
        sessionStorage.removeItem(tokenKey);
        sessionStorage.removeItem(auth === 'customer' ? 'swiftlux.customer' : 'swiftlux.staff');
      }
    }
  } catch (error) {
    if (controller.signal.aborted) {
      if (controller.signal.reason?.name === 'TimeoutError') throw new ApiError('The request timed out. Please try again.', 0);
      throw error;
    }
    throw new ApiError('Unable to reach the server. Check your connection and try again.', 0);
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortRequest);
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(result.message || `Request failed (${response.status}).`, response.status, result.errors);
  return result;
}

export function getStoredStaff() {
  try {
    return JSON.parse(sessionStorage.getItem('swiftlux.staff') || 'null');
  } catch {
    return null;
  }
}

export function saveStaffSession({ accessToken, user }) {
  sessionStorage.setItem('swiftlux.accessToken', accessToken);
  sessionStorage.setItem('swiftlux.staff', JSON.stringify(user));
}

export function clearStaffSession() {
  sessionStorage.removeItem('swiftlux.accessToken');
  sessionStorage.removeItem('swiftlux.staff');
}

export function getStoredCustomer() {
  try {
    return JSON.parse(sessionStorage.getItem('swiftlux.customer') || 'null');
  } catch {
    return null;
  }
}

export function saveCustomerSession({ accessToken, customer }) {
  sessionStorage.setItem('swiftlux.customerAccessToken', accessToken);
  sessionStorage.setItem('swiftlux.customer', JSON.stringify(customer));
}

export function clearCustomerSession() {
  sessionStorage.removeItem('swiftlux.customerAccessToken');
  sessionStorage.removeItem('swiftlux.customer');
}
