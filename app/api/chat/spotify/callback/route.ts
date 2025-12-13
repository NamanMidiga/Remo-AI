import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  if (!code) {
    return NextResponse.json({ error: 'No code provided' }, { status: 400 });
  }

  try {
    const clientId = process.env.SPOTIFY_CLIENT_ID;
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
    const redirectUri = 'http://localhost:3000/api/spotify/callback';

    // Exchange code for tokens
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64'),
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    });

    const data = await response.json();

    if (data.error) {
      return NextResponse.json({ error: data.error }, { status: 400 });
    }

    // Return the tokens in a nice HTML page
    return new NextResponse(
      `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Spotify Authorization</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, sans-serif;
              background: #000;
              color: #fff;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              padding: 20px;
            }
            .container {
              max-width: 600px;
              background: rgba(255,255,255,0.05);
              border: 1px solid rgba(255,255,255,0.1);
              border-radius: 12px;
              padding: 40px;
            }
            h1 {
              margin: 0 0 20px 0;
              font-size: 24px;
              font-weight: 600;
            }
            .success {
              color: #4ade80;
              margin-bottom: 30px;
            }
            .token-box {
              background: rgba(0,0,0,0.5);
              border: 1px solid rgba(255,255,255,0.1);
              border-radius: 8px;
              padding: 15px;
              margin: 15px 0;
              word-break: break-all;
              font-family: 'Courier New', monospace;
              font-size: 12px;
            }
            .label {
              color: rgba(255,255,255,0.6);
              font-size: 12px;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin-bottom: 8px;
            }
            .instructions {
              margin-top: 30px;
              padding-top: 30px;
              border-top: 1px solid rgba(255,255,255,0.1);
              color: rgba(255,255,255,0.7);
              font-size: 14px;
              line-height: 1.6;
            }
            code {
              background: rgba(255,255,255,0.1);
              padding: 2px 6px;
              border-radius: 4px;
              font-size: 13px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1 class="success">✅ Successfully Connected to Spotify!</h1>
            
            <div class="label">Refresh Token (Save This!):</div>
            <div class="token-box">${data.refresh_token}</div>
            
            <div class="label">Access Token (Temporary):</div>
            <div class="token-box">${data.access_token}</div>
            
            <div class="instructions">
              <strong>Next Steps:</strong>
              <ol>
                <li>Copy the <strong>Refresh Token</strong> above</li>
                <li>Open your <code>.env.local</code> file in VS Code</li>
                <li>Add this line:<br>
                    <code>SPOTIFY_REFRESH_TOKEN=your_refresh_token_here</code>
                </li>
                <li>Restart your dev server (<code>Ctrl+C</code> then <code>npm run dev</code>)</li>
                <li>Close this tab</li>
              </ol>
              <p>The refresh token never expires unless you revoke it!</p>
            </div>
          </div>
        </body>
      </html>
      `,
      {
        headers: {
          'Content-Type': 'text/html',
        },
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: 'Failed to exchange code', details: errorMessage },
      { status: 500 }
    );
  }
}
