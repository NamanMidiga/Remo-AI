// YouTube OAuth callback handler
import { NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/youtube-oauth';

export async function GET(request: NextRequest) {
  try {
    // Get authorization code from URL
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');

    if (!code) {
      return NextResponse.json(
        { error: 'No authorization code received' },
        { status: 400 }
      );
    }

    console.log('🔐 Received YouTube OAuth callback with code');

    // Exchange code for access token
    const tokens = await getAccessToken(code);

    console.log('✅ YouTube authorization successful!');

    // Redirect back to app with success message
    return NextResponse.redirect(
      new URL(
        '/?youtube_authorized=true&message=YouTube%20authorization%20successful!',
        request.url
      )
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ OAuth callback error:', message);

    // Redirect back with error
    return NextResponse.redirect(
      new URL(
        `/?youtube_error=true&error_message=${encodeURIComponent(message)}`,
        request.url
      )
    );
  }
}
