import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * GET /api/linkedin/callback
 * Handles OAuth callback from LinkedIn
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error) {
    return NextResponse.json(
      { error: `LinkedIn authorization failed: ${error}` },
      { status: 400 }
    );
  }

  if (!code) {
    return NextResponse.json(
      { error: 'No authorization code received' },
      { status: 400 }
    );
  }

  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  const redirectUri = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3000/api/linkedin/callback';

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { error: 'LinkedIn credentials not configured' },
      { status: 500 }
    );
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      throw new Error(`Token exchange failed: ${errorData}`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Return success page with token
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>LinkedIn Authorization Success</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
              margin: 0;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            }
            .container {
              background: white;
              padding: 3rem;
              border-radius: 1rem;
              box-shadow: 0 20px 60px rgba(0,0,0,0.3);
              max-width: 600px;
              text-align: center;
            }
            h1 { color: #0077b5; margin-bottom: 1rem; }
            .token-box {
              background: #f5f5f5;
              padding: 1rem;
              border-radius: 0.5rem;
              margin: 1.5rem 0;
              word-break: break-all;
              font-family: 'Courier New', monospace;
              font-size: 0.9rem;
            }
            .success { color: #22c55e; font-size: 3rem; margin-bottom: 1rem; }
            .instructions {
              text-align: left;
              background: #fffbeb;
              padding: 1rem;
              border-radius: 0.5rem;
              border-left: 4px solid #f59e0b;
              margin-top: 1.5rem;
            }
            code {
              background: #f3f4f6;
              padding: 0.25rem 0.5rem;
              border-radius: 0.25rem;
              font-family: 'Courier New', monospace;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="success">✅</div>
            <h1>LinkedIn Authorization Successful!</h1>
            <p>Your LinkedIn access token has been generated.</p>
            
            <div class="token-box">
              <strong>Access Token:</strong><br>
              ${accessToken}
            </div>

            <div class="instructions">
              <strong>⚠️ IMPORTANT - Next Steps:</strong>
              <ol style="margin: 0.5rem 0; padding-left: 1.5rem;">
                <li>Copy the access token above</li>
                <li>Tell your AI assistant to add it to <code>.env.local</code></li>
                <li>Or manually add this line to <code>.env.local</code>:
                  <div style="background: #f3f4f6; padding: 0.5rem; margin-top: 0.5rem; border-radius: 0.25rem;">
                    <code>LINKEDIN_ACCESS_TOKEN=${accessToken}</code>
                  </div>
                </li>
                <li>Restart your server</li>
                <li>LinkedIn posting will now work!</li>
              </ol>
            </div>

            <p style="margin-top: 1.5rem; color: #666; font-size: 0.9rem;">
              You can close this window now.
            </p>
          </div>
        </body>
      </html>
    `;

    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html' },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Failed to exchange authorization code',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
