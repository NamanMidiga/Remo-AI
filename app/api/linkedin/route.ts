import { NextRequest, NextResponse } from 'next/server';
import { generateLinkedInContent, postLinkedInContent } from '@/lib/social/linkedin';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * POST /api/linkedin
 * Actions:
 * - generate: Generate LinkedIn post content
 * - post: Post content to LinkedIn with optional image
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, prompt, imageUrl, text, hashtags, accessToken } = body;

    if (!action) {
      return NextResponse.json(
        { error: 'Action is required (generate, post)' },
        { status: 400 }
      );
    }

    switch (action) {
      case 'generate': {
        if (!prompt) {
          return NextResponse.json(
            { error: 'Prompt is required for generate action' },
            { status: 400 }
          );
        }

        const content = await generateLinkedInContent(prompt, {
          language: 'English',
          tone: 'professional', // Always professional for LinkedIn
        });

        return NextResponse.json({
          success: true,
          content,
        });
      }

      case 'post': {
        if (!text) {
          return NextResponse.json(
            { error: 'Text is required for post action' },
            { status: 400 }
          );
        }

        const content = {
          text,
          hashtags: hashtags || [],
          mediaPrompt: imageUrl ? 'Image attached' : undefined,
        };

        const result = await postLinkedInContent(content, imageUrl, accessToken);

        if (result.error) {
          return NextResponse.json(
            { success: false, error: result.error },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          postId: result.postId,
          message: 'LinkedIn post created successfully',
        });
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('LinkedIn API error:', error);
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
 * GET /api/linkedin
 * Get LinkedIn status
 */
export async function GET() {
  const hasToken = !!process.env.LINKEDIN_ACCESS_TOKEN && 
                   process.env.LINKEDIN_ACCESS_TOKEN !== 'your_linkedin_access_token_here';

  return NextResponse.json({
    configured: hasToken,
    mode: hasToken ? 'live' : 'simulated',
    message: hasToken 
      ? 'LinkedIn API is configured' 
      : 'LinkedIn API in simulation mode (posts are logged but not published)',
  });
}
