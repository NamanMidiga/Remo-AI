// path: lib/social/socialService.ts

import {
  AutoPostInput,
  AutoPostResponse,
  PlatformResult,
  SocialOptions,
} from './types';
import {
  generateInstagramContent,
  postInstagramContent,
} from './instagram';
import {
  generateYouTubeContent,
  postYouTubeContent,
} from './youtube';
import {
  generateLinkedInContent,
  postLinkedInContent,
} from './linkedin';
import { scheduleJob, updateJobStatus } from './scheduler';

async function postToInstagram(
  prompt: string,
  options?: SocialOptions,
  scheduleTimeUtc?: string
): Promise<PlatformResult> {
  try {
    console.log('🎨 Generating Instagram content...');
    const content = await generateInstagramContent(prompt, options);

    if (scheduleTimeUtc) {
      const jobId = scheduleJob({
        platform: 'instagram',
        contentPayload: content as unknown as Record<string, unknown>,
        runAt: new Date(scheduleTimeUtc),
      });

      return {
        status: 'success',
        postId: jobId,
        scheduledFor: scheduleTimeUtc,
      };
    }

    const result = await postInstagramContent(content);
    return result.error
      ? { status: 'failed', error: result.error }
      : { status: 'success', postId: result.postId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { status: 'failed', error: message };
  }
}

async function postToYouTube(
  prompt: string,
  options?: SocialOptions,
  scheduleTimeUtc?: string
): Promise<PlatformResult> {
  try {
    console.log('🎬 Generating YouTube content...');
    const content = await generateYouTubeContent(prompt, options);

    if (scheduleTimeUtc) {
      const jobId = scheduleJob({
        platform: 'youtube',
        contentPayload: content as unknown as Record<string, unknown>,
        runAt: new Date(scheduleTimeUtc),
      });

      return {
        status: 'success',
        postId: jobId,
        scheduledFor: scheduleTimeUtc,
      };
    }

    const result = await postYouTubeContent(content);
    return result.error
      ? { status: 'failed', error: result.error }
      : { status: 'success', postId: result.videoId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { status: 'failed', error: message };
  }
}

async function postToLinkedIn(
  prompt: string,
  options?: SocialOptions,
  scheduleTimeUtc?: string
): Promise<PlatformResult> {
  try {
    console.log('💼 Generating LinkedIn content...');
    const content = await generateLinkedInContent(prompt, options);

    if (scheduleTimeUtc) {
      const jobId = scheduleJob({
        platform: 'linkedin',
        contentPayload: content as unknown as Record<string, unknown>,
        runAt: new Date(scheduleTimeUtc),
      });

      return {
        status: 'success',
        postId: jobId,
        scheduledFor: scheduleTimeUtc,
      };
    }

    const result = await postLinkedInContent(content);
    return result.error
      ? { status: 'failed', error: result.error }
      : { status: 'success', postId: result.postId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { status: 'failed', error: message };
  }
}

export async function autoPostSocialFromPrompt(
  input: AutoPostInput
): Promise<AutoPostResponse> {
  const { prompt, scheduleTimeUtc, options } = input;

  console.log('🚀 Starting social media automation:', {
    prompt: prompt.substring(0, 50),
    scheduled: !!scheduleTimeUtc,
  });

  // Execute all three in parallel
  const [instagramResult, youtubeResult, linkedinResult] = await Promise.all([
    postToInstagram(prompt, options, scheduleTimeUtc),
    postToYouTube(prompt, options, scheduleTimeUtc),
    postToLinkedIn(prompt, options, scheduleTimeUtc),
  ]);

  const response: AutoPostResponse = {
    instagram: instagramResult,
    youtube: youtubeResult,
    linkedin: linkedinResult,
  };

  console.log('✅ Social media automation completed:', {
    instagram: response.instagram.status,
    youtube: response.youtube.status,
    linkedin: response.linkedin.status,
  });

  return response;
}
