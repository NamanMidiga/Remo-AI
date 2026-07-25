import { NextRequest, NextResponse } from 'next/server';
import { autoPostSocialFromPrompt } from '@/lib/social';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, scheduleTimeUtc, options } = body;

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'prompt is required and must be a string' },
        { status: 400 }
      );
    }

    console.log('📱 Social auto-post request:', { prompt, scheduleTimeUtc, options });

    const result = await autoPostSocialFromPrompt({
      prompt,
      scheduleTimeUtc,
      options,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Social auto-post error:', errorMessage);
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
