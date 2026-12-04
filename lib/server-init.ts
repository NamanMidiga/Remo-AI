/**
 * Server initialization script
 * Auto-initializes WhatsApp and Instagram on server start
 */

import { initializeBaileysWhatsApp } from './whatsapp-client';
import { loginToInstagram, getInstagramCredentials } from './instagram-client';

let isInitialized = false;

export async function initializeServices() {
  if (isInitialized) {
    console.log('✅ Services already initialized');
    return;
  }

  console.log('🚀 Initializing services...');

  try {
    // Initialize WhatsApp
    console.log('📱 Initializing WhatsApp...');
    await initializeBaileysWhatsApp();
    console.log('✅ WhatsApp initialization started');

    // Initialize Instagram if credentials are available
    const { username, password } = getInstagramCredentials();
    if (username && password && 
        username !== 'your_instagram_username' && 
        password !== 'your_instagram_password') {
      console.log('📸 Logging into Instagram...');
      try {
        await loginToInstagram(username, password);
        console.log('✅ Instagram logged in successfully');
      } catch (error) {
        console.error('⚠️ Instagram login failed:', error instanceof Error ? error.message : 'Unknown error');
        console.log('ℹ️ Instagram will be available after manual login');
      }
    } else {
      console.log('ℹ️ Instagram credentials not configured');
    }

    isInitialized = true;
    console.log('✅ All services initialized');
  } catch (error) {
    console.error('❌ Service initialization error:', error);
  }
}

// Auto-initialize when module is imported (skip during Next.js build phase)
if (typeof window === 'undefined' && process.env.NEXT_PHASE !== 'phase-production-build') {
  // Only run on server-side runtime
  initializeServices().catch(console.error);
}
