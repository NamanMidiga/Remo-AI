// YouTube authorization endpoint
import { NextRequest, NextResponse } from 'next/server';
import { getAuthorizationUrl, isYouTubeAuthorized } from '@/lib/youtube-oauth';

export async function GET(request: NextRequest) {
  try {
    // Redirect to Google OAuth directly
    const authUrl = getAuthorizationUrl();
    console.log('🔐 Redirecting to Google OAuth');
    return NextResponse.redirect(authUrl);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Authorization error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Return authorization status
    const authorized = isYouTubeAuthorized();

    return NextResponse.json({
      authorized,
      message: authorized
        ? 'YouTube is already authorized'
        : 'YouTube is not authorized',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Status check error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
