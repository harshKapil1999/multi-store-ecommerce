import { useAuth } from './auth-store';
import { cache } from 'react';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export type FetcherOptions = RequestInit & {
  revalidate?: number;
  tags?: string[];
};

const isPublicCatalogEndpoint = (endpoint: string) =>
  (/^\/stores(?:\/[^/?]+)*(?:\?.*)?$/.test(endpoint) ||
    /^\/products\/[^/?]+\/variants(?:\?.*)?$/.test(endpoint)) &&
  !/\/(?:orders|customers|newsletter|admin|stats)(?:\/|\?|$)/.test(endpoint);

export async function fetcher<T>(endpoint: string, options: FetcherOptions = {}): Promise<T> {
  const isBrowser = typeof window !== 'undefined';
  const token = isBrowser ? useAuth.getState().token || localStorage.getItem('token') : null;
  const { headers, revalidate, tags, signal: callerSignal, ...requestOptions } = options;

  const normalizedHeaders = new Headers(headers);
  const method = (requestOptions.method || 'GET').toUpperCase();
  const isAnonymousPublicGet =
    method === 'GET' &&
    !token &&
    !normalizedHeaders.has('authorization') &&
    !normalizedHeaders.has('cookie') &&
    isPublicCatalogEndpoint(endpoint);

  const timeoutSignal = AbortSignal.timeout(20000);
  const combinedSignal =
    callerSignal && typeof AbortSignal.any === 'function'
      ? AbortSignal.any([timeoutSignal, callerSignal])
      : callerSignal || timeoutSignal;

  const useNextRevalidate =
    !isBrowser && isAnonymousPublicGet && requestOptions.cache !== 'no-store';

  const fetchInit: RequestInit = {
    ...requestOptions,
    signal: combinedSignal,
    ...(useNextRevalidate
      ? {
          next: {
            revalidate: revalidate ?? 30,
            ...(tags && tags.length > 0 ? { tags } : {}),
          },
        }
      : { cache: requestOptions.cache ?? 'no-store' }),
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...Object.fromEntries(normalizedHeaders.entries()),
    },
  };

  let res = await fetch(`${API_URL}${endpoint}`, fetchInit);
  // A request can reach the backend before a sleeping instance is ready. Retry the
  // public catalog read once. Checkout and account actions retain their behavior.
  if (res.status === 502 && isAnonymousPublicGet && !callerSignal?.aborted) {
    await res.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 500));
    res = await fetch(`${API_URL}${endpoint}`, {
      ...fetchInit,
      signal:
        callerSignal && typeof AbortSignal.any === 'function'
          ? AbortSignal.any([AbortSignal.timeout(20000), callerSignal])
          : callerSignal || AbortSignal.timeout(20000),
    });
  }

  // Check if the response is actually JSON
  const contentType = res.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');

  if (!isJson) {
    throw new Error(
      `Invalid response content-type: ${contentType || 'unknown'}. Expected JSON but received ${res.status === 404 ? 'HTML (404)' : 'non-JSON'}.`
    );
  }

  const data = await res.json();

  if (!res.ok) {
    if (res.status === 401 && isBrowser) useAuth.getState().logout();
    throw Object.assign(
      new Error(data.message || data.error || `Request failed with status ${res.status}.`),
      { status: res.status }
    );
  }

  return (data.data !== undefined ? data.data : data) as T;
}

// React cache deduplicates identical server-render GETs within a single request.
const cachedGet = cache((endpoint: string) => fetcher<unknown>(endpoint, { method: 'GET' }));
export const api = {
  get: <T>(endpoint: string, options?: FetcherOptions) =>
    (options ? fetcher<T>(endpoint, { ...options, method: 'GET' }) : cachedGet(endpoint)) as Promise<T>,
  post: <T>(endpoint: string, body: any, options?: FetcherOptions) =>
    fetcher<T>(endpoint, { ...options, method: 'POST', body: JSON.stringify(body) }),
  put: <T>(endpoint: string, body: any, options?: FetcherOptions) =>
    fetcher<T>(endpoint, { ...options, method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(endpoint: string, options?: FetcherOptions) =>
    fetcher<T>(endpoint, { ...options, method: 'DELETE' }),
};
