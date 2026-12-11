import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, createSessionToken, getSessionCookieOptions } from '@/lib/session';
import { verifyFirebaseIdToken } from '@/lib/firebase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (
    request.headers.get('origin') &&
    request.headers.get('origin') !== new URL(request.url).origin
  )
    return NextResponse.json({ message: 'Invalid origin' }, { status: 403 });
  try {
    const { idToken } = await request.json();

    if (!idToken) {
      return NextResponse.json({ message: 'Firebase ID token is required' }, { status: 400 });
    }

    const decodedToken = await verifyFirebaseIdToken(idToken);
    const email = decodedToken.email?.toLowerCase();

    if (!email || !decodedToken.email_verified) {
      return NextResponse.json({ message: 'Firebase user email is required' }, { status: 400 });
    }

    const exchange = await createSessionToken(decodedToken.uid, email, 'store_owner');
    const backend = await fetch(
      `${process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1'}/users/merchant/session`,
      {
        method: 'POST',
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=${exchange.token}` },
        cache: 'no-store',
      }
    );
    const payload = await backend.json();
    if (!backend.ok)
      return NextResponse.json(
        { message: payload.message || 'Merchant authentication failed' },
        { status: backend.status }
      );
    const user = payload.data.user;
    const { token, expiresAt } = await createSessionToken(user.id, user.email, user.role);
    const response = NextResponse.json({
      success: true,
      data: {
        user,
      },
    });
    response.cookies.set(ADMIN_SESSION_COOKIE, token, getSessionCookieOptions(expiresAt));

    return response;
  } catch (error: any) {
    console.error('[Firebase Auth] Session exchange failed:', error);
    const isConfigurationError =
      /project ID is not configured|session signing is not configured/i.test(error?.message || '');
    return NextResponse.json(
      {
        message: isConfigurationError
          ? 'Admin authentication is temporarily unavailable. Please contact support.'
          : error?.message || 'Firebase authentication failed',
      },
      { status: isConfigurationError ? 500 : 401 }
    );
  }
}
