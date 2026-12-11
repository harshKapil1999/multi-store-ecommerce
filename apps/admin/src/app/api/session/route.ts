import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, getSession } from '@/lib/session';
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session?.userId) return NextResponse.json({ user: null }, { status: 401 });
  try {
    const response = await fetch(
      `${process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1'}/users/me`,
      {
        headers: {
          cookie: `${ADMIN_SESSION_COOKIE}=${request.cookies.get(ADMIN_SESSION_COOKIE)?.value}`,
        },
        cache: 'no-store',
      }
    );
    if (!response.ok) return NextResponse.json({ user: null }, { status: response.status });
    const { data: user } = await response.json();
    if (!['admin', 'store_owner'].includes(user.role))
      return NextResponse.json({ user: null }, { status: 403 });
    return NextResponse.json(
      { user: { id: user._id, email: user.email, role: user.role, name: user.name } },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return NextResponse.json({ user: null }, { status: 503 });
  }
}
