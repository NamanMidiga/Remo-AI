import { NextRequest, NextResponse } from 'next/server';

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_URL = 'https://api.spotify.com/v1';

// Levenshtein distance for fuzzy matching (handles typos and case differences)
function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  
  return dp[m][n];
}

// Cache for access tokens
let cachedAccessToken: string | null = null;
let tokenExpiryTime: number = 0;

async function getSpotifyAccessToken(): Promise<string | null> {
  // Return cached token if still valid
  if (cachedAccessToken && Date.now() < tokenExpiryTime) {
    return cachedAccessToken;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken || refreshToken === 'your_refresh_token_here') {
    console.log('⚠️ Spotify credentials not fully configured');
    return null;
  }

  try {
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const response = await fetch(SPOTIFY_AUTH_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }).toString(),
    });

    if (!response.ok) {
      console.error('❌ Spotify token refresh failed:', response.status);
      return null;
    }

    const data = await response.json() as { access_token: string; expires_in: number };
    cachedAccessToken = data.access_token;
    tokenExpiryTime = Date.now() + (data.expires_in * 1000) - 60000; // Refresh 1 min before expiry
    console.log('✅ Spotify user access token obtained (with playback control)');
    return cachedAccessToken;
  } catch (error) {
    console.error('❌ Spotify token refresh error:', error);
    return null;
  }
}

async function searchSpotify(query: string, token: string, type: string = 'track'): Promise<unknown> {
  try {
    const searchUrl = new URL(`${SPOTIFY_API_URL}/search`);
    searchUrl.searchParams.append('q', query);
    searchUrl.searchParams.append('type', type);
    searchUrl.searchParams.append('limit', '10');

    const response = await fetch(searchUrl.toString(), {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    if (!response.ok) {
      console.error('❌ Spotify search failed:', response.status);
      return { error: 'Search failed' };
    }

    const results = await response.json();
    console.log(`✅ Spotify search successful: "${query}" found ${(results.tracks?.items || []).length} tracks`);
    return results;
  } catch (error) {
    console.error('❌ Spotify search error:', error);
    return { error: 'Search error' };
  }
}

async function getAvailableDevices(token: string): Promise<unknown> {
  try {
    const response = await fetch(`${SPOTIFY_API_URL}/me/player/devices`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    if (!response.ok) {
      console.error('❌ Failed to get devices:', response.status);
      return { error: 'Could not fetch devices' };
    }

    return await response.json();
  } catch (error) {
    console.error('❌ Error getting devices:', error);
    return { error: 'Device fetch error' };
  }
}

async function playTrack(token: string, trackUri: string, deviceId?: string): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(`${SPOTIFY_API_URL}/me/player/play`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uris: [trackUri],
        device_id: deviceId,
      }),
    });

    if (response.ok || response.status === 204) {
      console.log('✅ Playback started successfully');
      return { success: true, message: 'Playback started' };
    } else if (response.status === 403) {
      const errorData = await response.json() as { error?: { message?: string; reason?: string } };
      const reason = errorData.error?.reason || 'Unknown';
      console.error('❌ Playback failed (403):', reason);
      
      if (reason === 'PREMIUM_REQUIRED') {
        return { 
          success: false, 
          message: 'Spotify Premium required for playback control. However, you can open the track on Spotify directly!' 
        };
      }
      return { success: false, message: `Playback failed: ${errorData.error?.message || 'Access denied'}` };
    } else {
      console.error('❌ Playback failed:', response.status);
      const text = await response.text();
      return { success: false, message: `Playback error: ${text}` };
    }
  } catch (error) {
    console.error('❌ Playback error:', error);
    return { success: false, message: 'Playback connection error' };
  }
}

async function getRecommendations(token: string, seedGenres: string[]): Promise<unknown> {
  try {
    const url = new URL(`${SPOTIFY_API_URL}/recommendations`);
    url.searchParams.append('seed_genres', seedGenres.join(','));
    url.searchParams.append('limit', '5');

    const response = await fetch(url.toString(), {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    if (!response.ok) {
      console.error('❌ Spotify recommendations failed:', response.status);
      return { error: 'Recommendations failed' };
    }

    return await response.json();
  } catch (error) {
    console.error('❌ Spotify recommendations error:', error);
    return { error: 'Recommendations error' };
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action, query } = await request.json() as { action: string; query: string };

    console.log(`🎵 Spotify request: ${action} - ${query}`);

    // Get access token (using refresh token if available)
    const token = await getSpotifyAccessToken();
    if (!token) {
      console.log('⚠️ No Spotify token available - using read-only mode');
      return NextResponse.json({
        success: false,
        message: 'Spotify playback requires authentication',
        note: 'Add a valid refresh token to enable playback control',
      }, { status: 401 });
    }

    if (action === 'search') {
      // Extract search query from AI response
      const searchMatch = query.match(/SPOTIFY_SEARCH:\s*query:"([^"]+)"/);
      const searchQuery = searchMatch?.[1] || query;
      
      const results = await searchSpotify(searchQuery, token, 'track');
      const resultsObj = results as Record<string, unknown>;
      
      if (resultsObj.tracks && typeof resultsObj.tracks === 'object' && 'items' in resultsObj.tracks) {
        const tracks = (resultsObj.tracks as { items: Array<{ name: string; artists: Array<{ name: string }>; uri: string }> }).items;
        const trackList = tracks
          .slice(0, 3)
          .map((t: { name: string; artists: Array<{ name: string }>; uri: string }) => `${t.name} by ${t.artists[0]?.name || 'Unknown'}`)
          .join(', ');
        
        return NextResponse.json({
          success: true,
          action,
          message: `Found: ${trackList}`,
          results,
        });
      }
      
      return NextResponse.json({
        success: true,
        action,
        message: 'No tracks found',
        results,
      });
    } else if (action === 'play') {
      // Extract song info from AI response
      const songMatch = query.match(/SPOTIFY_PLAY:\s*song:"([^"]+)"\s*artist:"([^"]+)"/);
      const song = songMatch?.[1] || 'unknown song';
      const artist = songMatch?.[2] || '';
      
      console.log(`🔍 Looking for: "${song}" by "${artist}"`);
      
      const searchQuery = `${song} ${artist}`.trim();
      const searchResults = await searchSpotify(searchQuery, token, 'track');
      const searchObj = searchResults as Record<string, unknown>;
      
      if (searchObj.tracks && typeof searchObj.tracks === 'object' && 'items' in searchObj.tracks) {
        const tracks = (searchObj.tracks as { items: Array<{ uri: string; name: string; artists: Array<{ name: string }>; external_urls: { spotify: string } }> }).items;
        if (tracks.length > 0) {
          // Smart track selection with strict matching rules
          let selectedTrack = null;
          let bestScore = -1;
          
          const songLower = song.toLowerCase().trim();
          const artistLower = artist.toLowerCase().trim();
          
          // First pass: Look for exact matches on both name and artist
          for (const track of tracks) {
            const trackNameLower = track.name.toLowerCase().trim();
            const trackArtistLower = track.artists?.[0]?.name?.toLowerCase().trim() || '';
            
            // Exact match on song name AND artist
            if (trackNameLower === songLower && trackArtistLower === artistLower) {
              selectedTrack = track;
              console.log(`✅ Found EXACT match: "${track.name}" by "${track.artists?.[0]?.name}"`);
              break;
            }
          }
          
          // Second pass: If no exact match, look for close matches
          if (!selectedTrack) {
            for (const track of tracks) {
              const trackNameLower = track.name.toLowerCase().trim();
              const trackArtistLower = track.artists?.[0]?.name?.toLowerCase().trim() || '';
              
              let score = 0;
              
              // Score based on song name match (case-insensitive)
              if (trackNameLower === songLower) {
                score += 100; // Exact song name match
              } else if (trackNameLower.includes(songLower) && songLower.length > 2) {
                score += 60; // Song name contains search term
              } else if (songLower.includes(trackNameLower) && trackNameLower.length > 2) {
                score += 50; // Search contains song name (reverse match)
              } else if (levenshteinDistance(trackNameLower, songLower) <= 2) {
                score += 40; // Very close match (typos, case differences)
              }
              
              // Score based on artist match
              if (artist) {
                if (trackArtistLower === artistLower) {
                  score += 100; // Exact artist match
                } else if (trackArtistLower.includes(artistLower) && artistLower.length > 2) {
                  score += 60; // Artist name contains search term
                } else if (artistLower.includes(trackArtistLower) && trackArtistLower.length > 2) {
                  score += 50; // Search contains artist name
                } else if (levenshteinDistance(trackArtistLower, artistLower) <= 2) {
                  score += 40; // Very close match
                }
              } else {
                score += 10; // If no artist specified, small boost
              }
              
              if (score > bestScore) {
                bestScore = score;
                selectedTrack = track;
              }
            }
          }
          
          // If still no good match found, use the best match we have (even if score is low)
          if (!selectedTrack) {
            console.log(`⚠️ No match found, using first result for: "${song}" by "${artist}"`);
            selectedTrack = tracks[0]; // Use first result as fallback
            bestScore = 10;
          } else if (bestScore < 20) {
            console.log(`⚠️ Low confidence match (score: ${bestScore}) for: "${song}" by "${artist}"`);
          }
          
          console.log(`✅ Found match: "${selectedTrack.name}" by "${selectedTrack.artists?.[0]?.name}" (score: ${bestScore})`);
          
          const trackUri = selectedTrack.uri;
          const trackName = selectedTrack.name;
          const spotifyUrl = selectedTrack.external_urls?.spotify;
          
          // Get available devices
          const devices = await getAvailableDevices(token);
          const devicesObj = devices as Record<string, unknown>;
          
          if (devicesObj.devices && Array.isArray(devicesObj.devices)) {
            const deviceList = devicesObj.devices as Array<{ id: string; is_active: boolean; name: string; type: string }>;
            
            if (deviceList.length === 0) {
              console.log('⚠️ No Spotify devices found');
              return NextResponse.json({
                success: true,
                message: `Found: ${trackName} - Opening on Spotify. Make sure Spotify is open on your device!`,
                action,
                trackUri,
                spotifyUrl,
                requiresDevice: true,
                instructions: 'Opening Spotify - click the link or search for the song',
              });
            }
            
            const activeDevice = deviceList.find(d => d.is_active)?.id || deviceList[0]?.id;
            const deviceName = deviceList.find(d => d.id === activeDevice)?.name || 'Unknown';
            console.log(`📱 Using device: ${deviceName}`);
            
            const playbackResult = await playTrack(token, trackUri, activeDevice);
            
            if (!playbackResult.success && playbackResult.message.includes('NO_ACTIVE_DEVICE')) {
              // If no active device, fall back to opening the Spotify link
              console.log('📱 No active device, using fallback Spotify link');
              return NextResponse.json({
                success: true,
                message: `Found: ${trackName} - Opening on Spotify. Make sure Spotify is open on your device!`,
                action,
                trackUri,
                spotifyUrl,
                requiresDevice: true,
                fallbackUrl: spotifyUrl,
              });
            }
            
            return NextResponse.json({
              success: playbackResult.success,
              message: playbackResult.success 
                ? `Now playing: ${trackName}` 
                : `${trackName} - ${playbackResult.message}`,
              action,
              trackUri,
              spotifyUrl,
              deviceUsed: deviceName,
              fallbackUrl: spotifyUrl,
            });
          } else {
            console.log('⚠️ Could not fetch device list');
            return NextResponse.json({
              success: true,
              message: `Found: ${trackName} - Opening on Spotify. Make sure Spotify is open on your device!`,
              action,
              trackUri,
              spotifyUrl,
              requiresDevice: true,
              fallbackUrl: spotifyUrl,
            });
          }
        }
      }
      
      return NextResponse.json({
        success: false,
        message: `Could not find: ${song}`,
        action,
      });
    } else if (action === 'recommend') {
      // Extract genre from query
      const genreMatch = query.match(/genre:"([^"]+)"/);
      const genres = genreMatch?.[1]?.split(',').map(g => g.trim().toLowerCase()) || ['pop', 'rock'];
      
      const recommendations = await getRecommendations(token, genres.slice(0, 5));
      
      return NextResponse.json({
        success: true,
        action,
        message: `Here are some ${genres[0]} recommendations for you`,
        recommendations,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Spotify ${action} requested for: ${query}`,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Spotify API error:', errorMessage);
    return NextResponse.json(
      { error: 'Spotify API error', details: errorMessage },
      { status: 500 }
    );
  }
}
