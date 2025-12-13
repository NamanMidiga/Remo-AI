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
        // Fetch the YouTube search page HTML to get the first video ID
        const encodedQuery = encodeURIComponent(videoQuery);
        const searchUrl = `https://www.youtube.com/results?search_query=${encodedQuery}`;
        
        const response = await fetch(searchUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
        
        const html = await response.text();
        
        // Extract video ID from the HTML (look for watch?v= pattern)
        const videoIdMatch = html.match(/\/watch\?v=([a-zA-Z0-9_-]{11})/);
        
        if (videoIdMatch && videoIdMatch[1]) {
          const videoId = videoIdMatch[1];
          const directPlayUrl = `https://www.youtube.com/watch?v=${videoId}&autoplay=1`;
          
          return NextResponse.json({
            success: true,
            message: `Playing "${videoQuery}" on YouTube`,
            youtubeUrl: directPlayUrl,
            videoQuery: videoQuery,
            videoId: videoId,
            autoplay: true,
            action: 'open-youtube',
          });
        } else {
          // Fallback: use search results page
          const youtubeUrl = `https://www.youtube.com/results?search_query=${encodedQuery}&sp=EgIQAQ%3D%3D`;
          return NextResponse.json({
            success: true,
            message: `Playing "${videoQuery}" on YouTube`,
            youtubeUrl: youtubeUrl,
            videoQuery: videoQuery,
            autoplay: true,
            action: 'open-youtube',
          });
        }
      } catch (fetchError) {
        // Fallback: just use search URL
        const encodedQuery = encodeURIComponent(videoQuery);
        const youtubeUrl = `https://www.youtube.com/results?search_query=${encodedQuery}&sp=EgIQAQ%3D%3D`;
        
        return NextResponse.json({
          success: true,
          message: `Playing "${videoQuery}" on YouTube`,
          youtubeUrl: youtubeUrl,
          videoQuery: videoQuery,
          autoplay: true,
          action: 'open-youtube',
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
