// path: lib/social/linkedin.ts

import { LinkedInContent, SocialOptions } from './types';
import { callGroqAPI } from './groqClient';

// LinkedIn API endpoints
const LINKEDIN_API_BASE = 'https://api.linkedin.com/v2';

export async function generateLinkedInContent(
  prompt: string,
  options?: SocialOptions
): Promise<LinkedInContent> {
  const systemPrompt = `You are an expert LinkedIn content strategist for professional networking.
Your response must be valid JSON with this exact structure:
{
  "text": "professional, engaging post text (max 3000 chars) optimized for LinkedIn with formal tone",
  "hashtags": ["array", "of", "professional", "hashtags"],
  "mediaPrompt": "detailed visual concept for image generation if appropriate"
}
ALWAYS use a FORMAL, PROFESSIONAL tone suitable for LinkedIn.
Avoid casual language, emojis, or informal expressions.
Focus on achievements, insights, and professional growth.
Include relevant industry hashtags.
Structure with clear paragraphs for readability.
End with a call-to-action or thought-provoking question.
Language: ${options?.language || 'English'}.`;

  const userMessage = `Create a formal LinkedIn post for: "${prompt}"`;

  try {
    const response = await callGroqAPI({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.6,
      max_tokens: 1500,
    });

    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from Groq response');
    }

    const content: LinkedInContent = JSON.parse(jsonMatch[0]);
    console.log('✅ LinkedIn content generated:', { text: content.text.substring(0, 50) });
    return content;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ LinkedIn content generation error:', message);
    throw error;
  }
}

// Get the user's LinkedIn profile URN (required for posting)
async function getLinkedInUserURN(accessToken: string): Promise<string> {
  const response = await fetch(`${LINKEDIN_API_BASE}/userinfo`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get LinkedIn user info: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  // The 'sub' field contains the member ID
  return `urn:li:person:${data.sub}`;
}

export async function postLinkedInContent(
  content: LinkedInContent,
  imageUrl?: string,
  _accessToken?: string
): Promise<{ postId: string; error?: string }> {
  const token = _accessToken || process.env.LINKEDIN_ACCESS_TOKEN;

  if (!token || token === 'your_linkedin_access_token_here') {
    console.log('⚠️ LinkedIn API not configured, simulating post...');
    
    // Simulate successful posting for demonstration
    const postId = `li_simulated_${Date.now()}`;
    console.log('💼 LinkedIn Post (Simulated):', {
      text: content.text.substring(0, 100) + '...',
      hashtags: content.hashtags,
      hasImage: !!imageUrl,
      postId,
    });

    return { postId };
  }

  try {
    // Get the user's LinkedIn URN
    const authorURN = await getLinkedInUserURN(token);
    console.log('💼 LinkedIn author URN:', authorURN);

    // Build the post text with hashtags
    let postText = content.text;
    if (content.hashtags && content.hashtags.length > 0) {
      const hashtagString = content.hashtags.map(tag => 
        tag.startsWith('#') ? tag : `#${tag}`
      ).join(' ');
      postText = `${postText}\n\n${hashtagString}`;
    }

    // Create the share payload
    const sharePayload: Record<string, unknown> = {
      author: authorURN,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: {
            text: postText,
          },
          shareMediaCategory: 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    // If there's an image URL, we need to handle media upload
    if (imageUrl) {
      // For now, we'll include the image URL in the content
      // Full image upload requires additional API calls
      console.log('📸 Image URL provided:', imageUrl);
      // Note: LinkedIn's UGC API requires uploading images first
      // This is a simplified version - full implementation needs image upload flow
    }

    // Post to LinkedIn UGC API
    const response = await fetch(`${LINKEDIN_API_BASE}/ugcPosts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify(sharePayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ LinkedIn API error:', response.status, errorText);
      
      // Parse error for better message
      try {
        const errorJson = JSON.parse(errorText);
        throw new Error(errorJson.message || `LinkedIn API error: ${response.status}`);
      } catch {
        throw new Error(`LinkedIn API error: ${response.status} - ${errorText}`);
      }
    }

    const result = await response.json();
    const postId = result.id || `li_${Date.now()}`;
    
    console.log('✅ LinkedIn post created successfully:', postId);

    return { postId };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ LinkedIn posting error:', message);
    return { postId: '', error: message };
  }
}
