import { NextResponse } from 'next/server';
import { getAuthUrl } from '@/lib/google-calendar';

export const runtime = 'nodejs';

/**
 * GET /api/calendar/auth - Redirect to Google OAuth
 */
export async function GET() {
  try {
    const authUrl = getAuthUrl();
    return NextResponse.redirect(authUrl);
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Calendar auth error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to generate auth URL', 
        details: errorMessage,
        hint: 'Make sure GOOGLE_CALENDAR_CLIENT_ID and GOOGLE_CALENDAR_CLIENT_SECRET are set in .env.local'
      },
      { status: 500 }
    );
  }
}
