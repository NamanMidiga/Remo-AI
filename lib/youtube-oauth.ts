// YouTube OAuth handler for managing authentication and uploads
import { google } from 'googleapis';
import { OAuth2Client, Credentials } from 'google-auth-library';
import fs from 'fs';
import path from 'path';

// Store tokens in memory and file for persistence
const tokenStore = new Map<string, Credentials>();
const TOKEN_FILE = path.join(process.cwd(), '.youtube_token.json');

// Load token from file on startup
function loadTokenFromFile() {
  try {
    if (fs.existsSync(TOKEN_FILE)) {
      const data = fs.readFileSync(TOKEN_FILE, 'utf-8');
      const token = JSON.parse(data);
      tokenStore.set('youtube_token', token);
      console.log('✅ YouTube token loaded from file');
      return token;
    }
  } catch (error) {
    console.log('⚠️ Could not load token file:', error instanceof Error ? error.message : 'Unknown error');
  }
  return null;
}

// Initialize on module load
loadTokenFromFile();

export function createOAuth2Client(): OAuth2Client {
  return new google.auth.OAuth2(
    process.env.YOUTUBE_OAUTH_CLIENT_ID,
    process.env.YOUTUBE_OAUTH_CLIENT_SECRET,
    process.env.YOUTUBE_OAUTH_REDIRECT_URI
  );
}

/**
 * Get the authorization URL for user to approve YouTube access
 */
export function getAuthorizationUrl(): string {
  const oauth2Client = createOAuth2Client();

  const scopes = ['https://www.googleapis.com/auth/youtube.upload'];

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    state: 'state_parameter_value',
  });

  return authUrl;
}

/**
 * Exchange authorization code for access token
 */
export async function getAccessToken(code: string): Promise<Credentials> {
  const oauth2Client = createOAuth2Client();

  try {
    const { tokens } = await oauth2Client.getToken(code);
    
    // Store token for future use
    if (tokens.access_token) {
      tokenStore.set('youtube_token', tokens);
      
      // Also save to file for persistence across server restarts
      try {
        fs.writeFileSync(TOKEN_FILE, JSON.stringify(tokens, null, 2));
        console.log('✅ YouTube OAuth token saved to file');
      } catch (fileError) {
        console.warn('⚠️ Could not save token to file:', fileError instanceof Error ? fileError.message : 'Unknown error');
      }
      
      console.log('✅ YouTube OAuth token obtained and stored');
    }

    return tokens;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Failed to get access token:', message);
    throw error;
  }
}

/**
 * Get stored access token
 */
export function getStoredAccessToken(): Credentials | undefined {
  const token = tokenStore.get('youtube_token');
  if (!token) {
    console.warn('⚠️ No YouTube OAuth token stored. User needs to authorize first.');
  }
  return token;
}

/**
 * Upload video to YouTube
 */
export async function uploadVideoToYouTube(
  title: string,
  description: string,
  tags: string[],
  videoFilePath: string, // Path to video file
  isPrivate: boolean = true // Start as private/draft
): Promise<{ videoId: string; error?: string }> {
  const token = getStoredAccessToken();

  if (!token || !token.access_token) {
    console.error('❌ No YouTube authorization token available');
    return {
      videoId: '',
      error: 'YouTube not authorized. Please authorize first.',
    };
  }

  try {
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(token);

    const youtube = google.youtube({
      version: 'v3',
      auth: oauth2Client,
    });

    console.log('🎬 Uploading video to YouTube:', { title });

    const response = await youtube.videos.insert(
      {
        part: ['snippet', 'status'],
        requestBody: {
          snippet: {
            title,
            description,
            tags,
            categoryId: '27', // Education category
            defaultLanguage: 'en',
          },
          status: {
            privacyStatus: isPrivate ? 'private' : 'public', // Start as private
            selfDeclaredMadeForKids: false,
          },
        },
        media: {
          body: fs.createReadStream(videoFilePath),
        },
      },
      {
        onUploadProgress: (evt) => {
          const progress = (evt.bytesProcessed / (evt.bytesProcessed + evt.bytesTotal)) * 100;
          console.log(`📤 Upload progress: ${Math.round(progress)}%`);
        },
      }
    );

    const videoId = response.data.id || '';
    console.log('✅ Video uploaded successfully:', videoId);

    return { videoId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ YouTube upload error:', message);
    return { videoId: '', error: message };
  }
}

/**
 * Update video privacy status (publish from draft)
 */
export async function updateVideoPrivacy(
  videoId: string,
  privacyStatus: 'public' | 'private' | 'unlisted' = 'public'
): Promise<{ success: boolean; error?: string }> {
  const token = getStoredAccessToken();

  if (!token || !token.access_token) {
    return {
      success: false,
      error: 'YouTube not authorized',
    };
  }

  try {
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(token);

    const youtube = google.youtube({
      version: 'v3',
      auth: oauth2Client,
    });

    console.log(`📝 Updating video ${videoId} privacy to ${privacyStatus}`);

    await youtube.videos.update({
      part: ['status'],
      requestBody: {
        id: videoId,
        status: {
          privacyStatus,
        },
      },
    });

    console.log('✅ Video privacy updated successfully');
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Privacy update error:', message);
    return { success: false, error: message };
  }
}

/**
 * Check if YouTube is authorized
 */
export function isYouTubeAuthorized(): boolean {
  const token = getStoredAccessToken();
  return !!(token && token.access_token);
}
