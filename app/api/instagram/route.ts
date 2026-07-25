import { NextRequest, NextResponse } from 'next/server';
import '@/lib/server-init';
import {
  loginToInstagram,
  getInstagramStatus,
  sendInstagramDM,
  getInstagramInbox,
  searchInstagramUsers,
  logoutFromInstagram,
  getInstagramCredentials,
} from '@/lib/instagram-client';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * POST /api/instagram
 * Actions: login, send, inbox, search, logout
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, username, password, recipient, message, query } = body;

    switch (action) {
      case 'login': {
        // Use provided credentials or fallback to environment variables
        const loginUsername = username || getInstagramCredentials().username;
        const loginPassword = password || getInstagramCredentials().password;

        if (!loginUsername || !loginPassword) {
          return NextResponse.json(
            {
              success: false,
              error: 'Username and password required (or set INSTAGRAM_USERNAME and INSTAGRAM_PASSWORD in .env.local)',
            },
            { status: 400 }
          );
        }

        const result = await loginToInstagram(loginUsername, loginPassword);
        return NextResponse.json(result);
      }

      case 'send': {
        if (!recipient || !message) {
          return NextResponse.json(
            { success: false, error: 'Recipient and message are required' },
            { status: 400 }
          );
        }

        const result = await sendInstagramDM(recipient, message);
        return NextResponse.json(result);
      }

      case 'inbox': {
        const inbox = await getInstagramInbox();
        return NextResponse.json({ success: true, inbox });
      }

      case 'search': {
        if (!query) {
          return NextResponse.json(
            { success: false, error: 'Search query is required' },
            { status: 400 }
          );
        }

        const users = await searchInstagramUsers(query);
        return NextResponse.json({ success: true, users });
      }

      case 'logout': {
        await logoutFromInstagram();
        return NextResponse.json({
          success: true,
          message: 'Logged out from Instagram',
        });
      }

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('❌ Instagram API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/instagram
 * Get Instagram status
 */
export async function GET() {
  try {
    const status = getInstagramStatus();
    return NextResponse.json({ success: true, status });
  } catch (error) {
    console.error('❌ Instagram status error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
