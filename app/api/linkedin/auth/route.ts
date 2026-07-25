import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * GET /api/linkedin/auth
 * Redirects to LinkedIn OAuth authorization page
 */
export async function GET(request: NextRequest) {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const redirectUri = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3000/api/linkedin/callback';
  
  if (!clientId) {
    return NextResponse.json(
      { error: 'LinkedIn Client ID not configured. Please add LINKEDIN_CLIENT_ID to .env.local' },
      { status: 500 }
    );
  }

  // LinkedIn OAuth 2.0 authorization URL
  const scope = 'openid profile email w_member_social'; // Permissions for posting
  const state = Math.random().toString(36).substring(7); // CSRF protection
  
  const authUrl = new URL('https://www.linkedin.com/oauth/v2/authorization');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', scope);
  authUrl.searchParams.set('state', state);

  // Redirect to LinkedIn
  return NextResponse.redirect(authUrl.toString());
}
