/**
 * Instagram Client using instagram-private-api
 * Allows sending DMs, posting, and managing Instagram conversations
 */

import { IgApiClient } from 'instagram-private-api';

let instagramClient: IgApiClient | null = null;
let isLoggedIn = false;
let currentUsername: string | null = null;

/**
 * Initialize and login to Instagram
 */
export async function loginToInstagram(
  username: string,
  password: string
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log(`🔄 Logging into Instagram as @${username}...`);

    instagramClient = new IgApiClient();
    instagramClient.state.generateDevice(username);

    await instagramClient.account.login(username, password);

    isLoggedIn = true;
    currentUsername = username;

    console.log(`✅ Successfully logged into Instagram as @${username}`);

    return { success: true };
  } catch (error) {
    console.error('❌ Instagram login failed:', error);
    isLoggedIn = false;
    instagramClient = null;
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Login failed',
    };
  }
}

/**
 * Get Instagram login status
 */
export function getInstagramStatus(): {
  isLoggedIn: boolean;
  username: string | null;
} {
  return {
    isLoggedIn,
    username: currentUsername,
  };
}

/**
 * Send Instagram Direct Message by username (with search support)
 */
export async function sendInstagramDM(
  recipientUsername: string,
  message: string
): Promise<{ success: boolean; messageId?: string; error?: string; fullName?: string }> {
  if (!instagramClient || !isLoggedIn) {
    return { success: false, error: 'Not logged into Instagram' };
  }

  try {
    console.log(`📤 Sending Instagram DM to @${recipientUsername}...`);

    // Remove @ symbol if present
    const cleanUsername = recipientUsername.replace('@', '');

    // Search for user (exact match first, then fuzzy)
    let userSearch = await instagramClient.user.searchExact(cleanUsername);
    
    if (!userSearch) {
      // Try fuzzy search if exact match fails
      console.log(`🔍 Exact match not found, searching for similar usernames...`);
      const searchResults = await instagramClient.user.search(cleanUsername) as unknown as {
        users?: Array<{ pk: string | number; username: string; full_name?: string }>;
      };
      const users = searchResults.users || [];
      
      if (users.length === 0) {
        return { success: false, error: `User @${cleanUsername} not found` };
      }
      
      // Use the first result
      const foundUser = users[0];
      userSearch = foundUser as typeof userSearch;
      console.log(`✅ Found user: @${userSearch.username} (${userSearch.full_name})`);
    }

    const userId = userSearch.pk;
    const fullName = userSearch.full_name || userSearch.username;

    // Get or create thread with user
    const thread = instagramClient.entity.directThread([userId.toString()]);
    
    // Send message
    const sentMessage = await thread.broadcastText(message) as unknown as { item_id?: string };

    console.log(`✅ Instagram DM sent successfully to @${userSearch.username}`);

    return {
      success: true,
      messageId: sentMessage?.item_id || 'sent',
      fullName,
    };
  } catch (error) {
    console.error('❌ Failed to send Instagram DM:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get Instagram Direct Message inbox
 */
export async function getInstagramInbox(): Promise<
  Array<{
    threadId: string;
    username: string;
    lastMessage: string;
    timestamp: number;
    unreadCount: number;
  }>
> {
  if (!instagramClient || !isLoggedIn) {
    return [];
  }

  try {
    const inbox = await instagramClient.feed.directInbox().items();

    return inbox.slice(0, 20).map((thread) => ({
      threadId: thread.thread_id,
      username: thread.users[0]?.username || 'Unknown',
      lastMessage: thread.last_permanent_item?.text || '',
      timestamp: parseInt(thread.last_activity_at) / 1000,
      unreadCount: (thread as unknown as { read_state?: number }).read_state || 0,
    }));
  } catch (error) {
    console.error('❌ Failed to get Instagram inbox:', error);
    return [];
  }
}

/**
 * Search Instagram users
 */
export async function searchInstagramUsers(
  query: string
): Promise<Array<{ userId: string; username: string; fullName: string; profilePic: string }>> {
  if (!instagramClient || !isLoggedIn) {
    return [];
  }

  try {
    const results = await instagramClient.user.search(query) as unknown as {
      users?: Array<{ pk: string | number; username: string; full_name?: string; profile_pic_url?: string }>;
    };
    const users = results.users || [];

    return users.slice(0, 10).map((user) => ({
      userId: user.pk.toString(),
      username: user.username,
      fullName: user.full_name || '',
      profilePic: user.profile_pic_url || '',
    }));
  } catch (error) {
    console.error('❌ Failed to search Instagram users:', error);
    return [];
  }
}

/**
 * Logout from Instagram
 */
export async function logoutFromInstagram(): Promise<void> {
  if (instagramClient) {
    try {
      await instagramClient.account.logout();
    } catch (error) {
      console.error('❌ Instagram logout error:', error);
    }
    
    instagramClient = null;
    isLoggedIn = false;
    currentUsername = null;
    console.log('📴 Logged out from Instagram');
  }
}

/**
 * Get Instagram credentials from environment
 */
export function getInstagramCredentials(): {
  username: string | undefined;
  password: string | undefined;
} {
  return {
    username: process.env.INSTAGRAM_USERNAME,
    password: process.env.INSTAGRAM_PASSWORD,
  };
}
