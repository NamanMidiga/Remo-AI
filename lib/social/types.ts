// path: lib/social/types.ts

export interface SocialOptions {
  language?: string;
  youtubeDurationSeconds?: number;
  tone?: 'professional' | 'casual' | 'creative';
}

export interface AutoPostInput {
  prompt: string;
  scheduleTimeUtc?: string;
  options?: SocialOptions;
}

export interface PlatformResult {
  status: 'success' | 'failed';
  postId?: string;
  error?: string;
  scheduledFor?: string;
}

export interface AutoPostResponse {
  instagram: PlatformResult;
  youtube: PlatformResult;
  linkedin: PlatformResult;
}

export interface InstagramContent {
  caption: string;
  hashtags: string[];
  imagePrompt: string;
  mediaUrl?: string;
}

export interface YouTubeContent {
  title: string;
  description: string;
  tags: string[];
  scriptOrBulletPoints: string[];
  thumbnailPrompt: string;
  durationSeconds: number;
  category?: string;
}

export interface LinkedInContent {
  text: string;
  hashtags: string[];
  mediaPrompt?: string;
  articleUrl?: string;
}
