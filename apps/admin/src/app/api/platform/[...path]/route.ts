import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const backend = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:4000/api/v1'
).replace(/\/$/, '');
const cookie = 'platform_session';
async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (
    !['GET', 'HEAD'].includes(request.method) &&
    request.headers.get('origin') &&
    request.headers.get('origin') !== new URL(request.url).origin
  )
    return NextResponse.json({ message: 'Invalid origin' }, { status: 403 });
  if (path.join('/') === 'auth/logout') {
    if (request.method !== 'POST')
      return NextResponse.json({ message: 'Method not allowed' }, { status: 405 });
    const response = NextResponse.json({ success: true });
    response.cookies.set(cookie, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/platform',
      maxAge: 0,
    });
    return response;
  }
  const login = path.join('/') === 'auth/login' && request.method === 'POST';
  const token = request.cookies.get(cookie)?.value;
  if (!login && !token)
    return NextResponse.json({ message: 'Platform sign-in required' }, { status: 401 });
  try {
    const response = await fetch(
      `${backend}/platform/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`,
      {
        method: request.method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: request.method === 'GET' ? undefined : await request.text(),
        cache: 'no-store',
        redirect: 'manual',
      }
    );
    const rawText = await response.text();
    let payload: any = null;
    try {
      payload = rawText ? JSON.parse(rawText) : {};
    } catch {
      payload = { message: rawText || 'Unexpected platform response' };
    }
    if (login && response.ok) {
      const result = NextResponse.json({
        success: true,
        data: { administrator: payload.data.administrator },
      });
      result.cookies.set(cookie, payload.data.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/platform',
        maxAge: 8 * 60 * 60,
      });
      return result;
    }
    return NextResponse.json(payload, {
      status: response.status,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return NextResponse.json(
      { message: 'Platform service is unavailable. Check the separate database configuration.' },
      { status: 502 }
    );
  }
}
export const GET = forward;
export const POST = forward;
export const PATCH = forward;
