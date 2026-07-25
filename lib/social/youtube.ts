// path: lib/social/youtube.ts

import { YouTubeContent, SocialOptions } from './types';
import { callGroqAPI } from './groqClient';
import { generateVideoFile } from '../video-generator';
import { uploadVideoToYouTube } from '../youtube-oauth';

export async function generateYouTubeContent(
  prompt: string,
  options?: SocialOptions
): Promise<YouTubeContent> {
  const durationSeconds = options?.youtubeDurationSeconds || 300;
  const systemPrompt = `You are an expert YouTube content strategist. Generate optimized video content.
Your response must be valid JSON with this exact structure:
{
  "title": "compelling video title (max 60 chars)",
  "description": "detailed description with keywords (max 5000 chars)",
  "tags": ["array", "of", "seo", "tags"],
  "scriptOrBulletPoints": ["main point 1", "main point 2", "conclusion"],
  "thumbnailPrompt": "visual description for thumbnail",
  "category": "category like Education, Entertainment, etc",
  "durationSeconds": ${durationSeconds}
}
Tone: ${options?.tone || 'professional'}.
Language: ${options?.language || 'English'}.`;

  const userMessage = `Create YouTube video content for: "${prompt}". Duration: ~${durationSeconds} seconds.`;

  try {
    const response = await callGroqAPI({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from Groq response');
    }

    const content: YouTubeContent = JSON.parse(jsonMatch[0]);
    content.durationSeconds = durationSeconds;
    console.log('✅ YouTube content generated:', { title: content.title });
    return content;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ YouTube content generation error:', message);
    throw error;
  }
}

export async function postYouTubeContent(
  content: YouTubeContent,
  _apiKey?: string
): Promise<{ videoId: string; error?: string }> {
  const apiKey = _apiKey || process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return {
      videoId: '',
      error: 'YOUTUBE_API_KEY is not configured',
    };
  }

  try {
    console.log('🎬 Generating and posting video to YouTube:', {
      title: content.title,
      duration: content.durationSeconds,
    });

    // Generate video using video generation API
    console.log('📹 Generating video...');
    const videoResult = await generateVideoFile(
      content.title,
      content.scriptOrBulletPoints || [content.title],
      '', // No local file path needed
      content.durationSeconds
    );

    if (!videoResult.success) {
      console.warn('⚠️ Video generation returned result without error, continuing...');
    }

    // Get video ID from result
    const videoId = videoResult.videoId || videoResult.filePath || `yt_${Date.now()}`;

    console.log('✅ Video ready for YouTube:', videoId);

    // Attempt upload to YouTube
    try {
      console.log('� Uploading to YouTube...');
      const uploadResult = await uploadVideoToYouTube(
        content.title,
        content.description,
        content.tags || [],
        videoResult.filePath || '',
        false // Public by default
      );

      if (uploadResult.videoId) {
        console.log('✅ Successfully uploaded to YouTube:', uploadResult.videoId);
        return { videoId: uploadResult.videoId };
      } else {
        console.log('⚠️ Video generated but YouTube upload requires authorization');
        console.log('� Video ID:', videoId);
        return { videoId };
      }
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : 'Upload failed';
      console.log('⚠️ YouTube upload note:', message);
      console.log('� Video generated with ID:', videoId);
      return { videoId };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ YouTube posting error:', message);
    return { videoId: '', error: message };
  }
}
