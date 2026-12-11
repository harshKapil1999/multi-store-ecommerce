import { useAuth } from './auth-store';
import { cache } from 'react';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function fetcher<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const { headers, ...requestOptions } = options;

    const optionsWithHeaders = {
        signal: AbortSignal.timeout(20000),
        cache: 'no-store' as const,
        ...requestOptions,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...headers,
        },
    };
    let res = await fetch(`${API_URL}${endpoint}`, optionsWithHeaders);
    // A request can reach Railway before a sleeping API is ready. Retry the
    // public catalog read once. Checkout and account actions retain their behavior.
    if (
        res.status === 502 &&
        !token &&
        (!requestOptions.method || requestOptions.method === 'GET') &&
        !new Headers(headers).has('authorization') &&
        !new Headers(headers).has('cookie') &&
        /^\/stores(?:\/[^/?]+)*(?:\?.*)?$/.test(endpoint) &&
        !/\/(?:orders|customers|newsletter|admin|stats)(?:\/|\?|$)/.test(endpoint)
    ) {
        await res.body?.cancel();
        await new Promise((resolve) => setTimeout(resolve, 500));
        res = await fetch(`${API_URL}${endpoint}`, optionsWithHeaders);
    }

    // Check if the response is actually JSON
    const contentType = res.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');

    if (!isJson) {
        throw new Error(`Invalid response content-type: ${contentType || 'unknown'}. Expected JSON but received ${res.status === 404 ? 'HTML (404)' : 'non-JSON'}.`);
    }

    const data = await res.json();

    if (!res.ok) {
        if (res.status === 401 && typeof window !== 'undefined') useAuth.getState().logout();
        throw Object.assign(new Error(data.message || data.error || `Request failed with status ${res.status}.`), { status: res.status });
    }

    return data.data || data;
}

// React cache only deduplicates this render's server requests. It does not retain
// account data or stale catalog responses across users or requests.
const get = cache((endpoint: string) => fetcher<unknown>(endpoint, { method: 'GET' }));
export const api = {
    get: <T>(endpoint: string) => get(endpoint) as Promise<T>,
    post: <T>(endpoint: string, body: any) =>
        fetcher<T>(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    put: <T>(endpoint: string, body: any) =>
        fetcher<T>(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
    delete: <T>(endpoint: string) => fetcher<T>(endpoint, { method: 'DELETE' }),
};
