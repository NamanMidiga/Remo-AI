import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { action, query } = await request.json();

    if (!action || !query) {
      return NextResponse.json(
        { error: 'Action and query are required' },
        { status: 400 }
      );
    }

    if (action === 'play') {
      // Parse the query to extract video search term from YOUTUBE_PLAY: query:"..."
      const match = query.match(/YOUTUBE_PLAY:\s*query:"([^"]+)"/);
      if (!match || !match[1]) {
        return NextResponse.json(
          { success: false, message: 'Could not parse YouTube query' },
          { status: 400 }
        );
      }

      const videoQuery = match[1];

      try {
        // Fetch from YouTube's internal API to get video ID
        const encodedQuery = encodeURIComponent(videoQuery);
        const searchUrl = `https://www.youtube.com/results?search_query=${encodedQuery}&sp=EgIQAQ%3D%3D`;

        // Try to fetch and parse search results
        const response = await fetch(searchUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch from YouTube');
        }

        const html = await response.text();

        // Extract video ID from the search results HTML
        // Look for "videoId":"..." pattern
        const videoIdMatch = html.match(/"videoId":"([^"]+)"/);

        if (videoIdMatch && videoIdMatch[1]) {
          // Found a video ID, redirect directly to play it
          const videoId = videoIdMatch[1];
          const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}&autoplay=1`;

          console.log(`✅ Found video ID: ${videoId} for query: ${videoQuery}`);

          return NextResponse.json({
            success: true,
            message: `Now playing "${videoQuery}" on YouTube`,
            youtubeUrl: youtubeUrl,
            videoQuery: videoQuery,
            videoId: videoId,
            autoplay: true,
          });
        } else {
          // Fallback: use search URL with video filter
          const youtubeUrl = `https://www.youtube.com/results?search_query=${encodedQuery}&sp=EgIQAQ%3D%3D`;

          return NextResponse.json({
            success: true,
            message: `Searching "${videoQuery}" on YouTube`,
            youtubeUrl: youtubeUrl,
            videoQuery: videoQuery,
            autoplay: false,
          });
        }
      } catch (_fetchError) {
        // Fallback to search if fetching fails
        const encodedQuery = encodeURIComponent(videoQuery);
        const youtubeUrl = `https://www.youtube.com/results?search_query=${encodedQuery}&sp=EgIQAQ%3D%3D`;

        console.log(`⚠️ Could not extract video ID, using search URL for: ${videoQuery}`);

        return NextResponse.json({
          success: true,
          message: `Searching "${videoQuery}" on YouTube`,
          youtubeUrl: youtubeUrl,
          videoQuery: videoQuery,
          autoplay: false,
        });
      }
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('YouTube API error:', error);
    return NextResponse.json(
      { error: 'Failed to process YouTube request', details: errorMessage },
      { status: 500 }
    );
  }
}
