import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens } from '@/lib/google-calendar';

export const runtime = 'nodejs';

/**
 * GET /api/calendar/callback - OAuth2 callback handler
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      console.error('Calendar OAuth error:', error);
      return NextResponse.redirect(
        new URL(`/calendar?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    // Validate code
    if (!code) {
      return NextResponse.redirect(
        new URL('/calendar?error=No%20authorization%20code%20received', request.url)
      );
    }

    // Exchange code for tokens
    await exchangeCodeForTokens(code);
    console.log('📅 Calendar authentication successful!');

    // Redirect to calendar page with success
    return NextResponse.redirect(
      new URL('/calendar?success=true', request.url)
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Calendar callback error:', error);
    return NextResponse.redirect(
      new URL(`/calendar?error=${encodeURIComponent(errorMessage)}`, request.url)
    );
  }
}
