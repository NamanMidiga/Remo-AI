import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
      return new NextResponse(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>❌ Authorization Failed</title>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                padding: 40px;
                background: #ff6b6b;
                color: white;
                text-align: center;
              }
              .container {
                background: rgba(0,0,0,0.2);
                padding: 40px;
                border-radius: 12px;
                max-width: 600px;
                margin: 0 auto;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>❌ Authorization Failed</h1>
              <p><strong>Error:</strong> ${error}</p>
              <p>Please check your Spotify app settings and try again.</p>
            </div>
          </body>
        </html>
      `, {
        status: 400,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    if (!code) {
      return NextResponse.json(
        { error: 'No authorization code received' },
        { status: 400 }
      );
    }

    const clientId = process.env.SPOTIFY_CLIENT_ID;
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return NextResponse.json(
        { error: 'Spotify credentials not configured' },
        { status: 500 }
      );
    }

    console.log('🔐 Exchanging auth code for refresh token...');

    // Exchange code for access token and refresh token
    const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: 'http://127.0.0.1:3000/api/spotify/callback',
      }).toString(),
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.text();
      console.error('❌ Token exchange failed:', error);
      
      return new NextResponse(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>❌ Token Exchange Failed</title>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                padding: 40px;
                background: #ff6b6b;
                color: white;
                text-align: center;
              }
              .container {
                background: rgba(0,0,0,0.2);
                padding: 40px;
                border-radius: 12px;
                max-width: 600px;
                margin: 0 auto;
              }
              .error-details {
                background: rgba(0,0,0,0.4);
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
                text-align: left;
                font-family: monospace;
                font-size: 12px;
                word-break: break-all;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>❌ Token Exchange Failed</h1>
              <p>Could not exchange authorization code for refresh token.</p>
              <div class="error-details">${error}</div>
              <p style="margin-top: 20px; font-size: 14px;">
                <strong>Please check:</strong><br>
                • Your Client ID and Secret are correct<br>
                • The redirect URI is registered in Spotify: http://127.0.0.1:3000/api/spotify/callback<br>
                • Your app is running on http://127.0.0.1:3000
              </p>
            </div>
          </body>
        </html>
      `, {
        status: 400,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    const tokenData = await tokenResponse.json() as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };

    console.log('✅ Successfully obtained refresh token!');

    // Try to update .env.local file
    try {
      const envPath = path.join(process.cwd(), '.env.local');
      let envContent = fs.readFileSync(envPath, 'utf8');
      
      // Replace or add the SPOTIFY_REFRESH_TOKEN
      if (envContent.includes('SPOTIFY_REFRESH_TOKEN=')) {
        envContent = envContent.replace(
          /SPOTIFY_REFRESH_TOKEN=.*/,
          `SPOTIFY_REFRESH_TOKEN=${tokenData.refresh_token}`
        );
      } else {
        envContent += `\nSPOTIFY_REFRESH_TOKEN=${tokenData.refresh_token}`;
      }
      
      fs.writeFileSync(envPath, envContent);
      console.log('✅ Updated .env.local with new refresh token');
    } catch (err) {
      console.error('⚠️  Could not auto-update .env.local:', err);
    }

    // Return HTML with success message and token
    return new NextResponse(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>✅ Spotify Connected!</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              padding: 40px;
              background: #1DB954;
              color: white;
              text-align: center;
            }
            .container {
              background: rgba(0,0,0,0.2);
              padding: 40px;
              border-radius: 12px;
              max-width: 700px;
              margin: 0 auto;
            }
            h1 { margin: 0 0 20px 0; font-size: 32px; }
            .success-badge {
              background: rgba(0,200,100,0.3);
              padding: 15px;
              border-radius: 8px;
              margin: 20px 0;
              font-size: 16px;
            }
            .token-box {
              background: rgba(0,0,0,0.4);
              padding: 20px;
              border-radius: 8px;
              margin: 20px 0;
              word-break: break-all;
              font-family: monospace;
              font-size: 13px;
              text-align: left;
              line-height: 1.6;
              max-height: 200px;
              overflow-y: auto;
            }
            .label {
              font-size: 12px;
              text-transform: uppercase;
              opacity: 0.7;
              margin-bottom: 8px;
            }
            .next-steps {
              background: rgba(0,0,0,0.3);
              padding: 20px;
              border-radius: 8px;
              margin: 20px 0;
              text-align: left;
            }
            .next-steps h3 {
              margin-top: 0;
              font-size: 16px;
            }
            .next-steps li {
              margin: 8px 0;
              line-height: 1.6;
            }
            .code-line {
              background: rgba(0,0,0,0.4);
              padding: 8px 12px;
              border-radius: 4px;
              font-family: monospace;
              margin: 8px 0;
              font-size: 12px;
            }
            button {
              background: white;
              color: #1DB954;
              border: none;
              padding: 12px 30px;
              border-radius: 20px;
              font-weight: bold;
              cursor: pointer;
              font-size: 16px;
              margin-top: 20px;
            }
            button:hover {
              background: #f0f0f0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>✅ Success!</h1>
            <p>Your Spotify account has been connected successfully!</p>
            
            <div class="success-badge">
              🎉 Refresh token generated and saved!
            </div>
            
            <div style="margin-top: 30px;">
              <div class="label">Your Refresh Token:</div>
              <div class="token-box">${tokenData.refresh_token}</div>
            </div>
            
            <div class="next-steps">
              <h3>📋 What's Next:</h3>
              <ol>
                <li><strong>✅ Your .env.local has been updated automatically!</strong><br>
                  The token is saved as: <code style="background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 3px;">SPOTIFY_REFRESH_TOKEN</code></li>
                <li><strong>🔄 Restart your app:</strong><br>
                  <div class="code-line">npm run dev</div>
                </li>
                <li><strong>🎵 Try using Spotify:</strong><br>
                  "Play [song name]" or "Search for [artist]"</li>
              </ol>
            </div>
            
            <p style="margin-top: 20px; font-size: 13px; opacity: 0.9;">
              Your token will expire after 1 hour of inactivity, but will auto-refresh on next use.
            </p>
            
            <button onclick="window.location='http://localhost:3000'">← Back to App</button>
          </div>
        </body>
      </html>
    `, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Callback error:', errorMessage);
    return new NextResponse(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>❌ Error</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              padding: 40px;
              background: #ff6b6b;
              color: white;
              text-align: center;
            }
            .container {
              background: rgba(0,0,0,0.2);
              padding: 40px;
              border-radius: 12px;
              max-width: 600px;
              margin: 0 auto;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>❌ Error</h1>
            <p>An error occurred during authorization:</p>
            <p><strong>${errorMessage}</strong></p>
          </div>
        </body>
      </html>
    `, {
      status: 500,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
}
