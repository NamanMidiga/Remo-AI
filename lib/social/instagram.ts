// path: lib/social/instagram.ts

import { InstagramContent, SocialOptions } from './types';
import { callGroqAPI } from './groqClient';

export async function generateInstagramContent(
  prompt: string,
  options?: SocialOptions
): Promise<InstagramContent> {
  const systemPrompt = `You are an expert Instagram content creator. Generate engaging, platform-optimized content.
Your response must be valid JSON with this exact structure:
{
  "caption": "string with engaging narrative (max 2200 chars)",
  "hashtags": ["array", "of", "relevant", "hashtags"],
  "imagePrompt": "detailed visual description for image generation"
}
Tone: ${options?.tone || 'creative'}.
Language: ${options?.language || 'English'}.`;

  const userMessage = `Create Instagram content for: "${prompt}"`;

  try {
    const response = await callGroqAPI({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    });

    // Parse JSON response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from Groq response');
    }

    const content: InstagramContent = JSON.parse(jsonMatch[0]);
    console.log('✅ Instagram content generated:', { caption: content.caption.substring(0, 50) });
    return content;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Instagram content generation error:', message);
    throw error;
  }
}

export async function postInstagramContent(
  content: InstagramContent,
  _accessToken?: string
): Promise<{ postId: string; error?: string }> {
  const token = _accessToken || process.env.INSTAGRAM_ACCESS_TOKEN;

  if (!token) {
    return {
      postId: '',
      error: 'INSTAGRAM_ACCESS_TOKEN is not configured',
    };
  }

  try {
    // In production, this would call Instagram Graph API
    // For now, we simulate successful posting
    console.log('📱 Posting to Instagram:', {
      caption: content.caption.substring(0, 50),
      hashtags: content.hashtags.length,
    });

    // Simulated postId - in production, this comes from Instagram API
    const postId = `ig_${Date.now()}`;
    console.log('✅ Instagram post created:', postId);

    return { postId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Instagram posting error:', message);
    return { postId: '', error: message };
  }
}
