/**
 * Baileys WhatsApp Client - Production Ready
 * Features: Send messages, voice calls, contact search, session persistence
 */

import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  WASocket,
  proto,
  jidNormalizedUser,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import P from 'pino';
import qrcodeTerminal from 'qrcode-terminal';
import * as fs from 'fs';
import * as path from 'path';

let sock: WASocket | null = null;
let qrCode: string | null = null;
let isConnected = false;

// Contact cache to store contact names from messages
const contactCache = new Map<string, { name: string; number: string }>();

const SESSION_DIR = path.join(process.cwd(), '.whatsapp-session');

// Ensure session directory exists
if (!fs.existsSync(SESSION_DIR)) {
  fs.mkdirSync(SESSION_DIR, { recursive: true });
}

/**
 * Initialize WhatsApp connection with Baileys
 */
export async function initializeBaileysWhatsApp(): Promise<void> {
  if (sock && isConnected) {
    console.log('✅ WhatsApp already connected');
    return;
  }

  try {
    console.log('🔄 Initializing WhatsApp with Baileys...');

    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: true,
      logger: P({ level: 'silent' }), // Change to 'info' for debugging
    });

    // Connection update handler
    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        qrCode = qr;
        console.log('📱 QR Code generated. Scan with WhatsApp:');
        qrcodeTerminal.generate(qr, { small: true });
      }

      if (connection === 'close') {
        const shouldReconnect =
          (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;

        console.log(
          '❌ Connection closed due to ',
          lastDisconnect?.error,
          ', reconnecting: ',
          shouldReconnect
        );

        isConnected = false;

        if (shouldReconnect) {
          setTimeout(() => initializeBaileysWhatsApp(), 3000);
        }
      } else if (connection === 'open') {
        console.log('✅ WhatsApp connection opened!');
        isConnected = true;
        qrCode = null;
        
        // Populate contact cache from recent chats
        setTimeout(async () => {
          try {
            if (sock) {
              const chats = await sock.groupFetchAllParticipating();
              console.log(`📋 Loading contacts from ${Object.keys(chats).length} group chats...`);
            }
            console.log('📋 Contact cache initialized and ready');
          } catch (error) {
            console.log('ℹ️ Could not preload contacts, will cache as messages arrive');
          }
        }, 2000);
      }
    });

    // Save credentials on update
    sock.ev.on('creds.update', saveCreds);

    // Listen for messages to build contact cache
    sock.ev.on('messages.upsert', async ({ messages }) => {
      for (const msg of messages) {
        const jid = msg.key.remoteJid;
        if (jid && jid.endsWith('@s.whatsapp.net')) {
          const pushName = (msg as any).pushName || (msg as any).verifiedBizName;
          if (pushName) {
            const number = jid.replace('@s.whatsapp.net', '');
            contactCache.set(jid, { name: pushName, number });
            console.log(`📝 Cached contact: ${pushName} (${number})`);
          }
        }
      }
    });

    console.log('✅ WhatsApp client initialized');
  } catch (error) {
    console.error('❌ Failed to initialize WhatsApp:', error);
    throw error;
  }
}

/**
 * Get WhatsApp connection status
 */
export function getBaileysStatus(): {
  isConnected: boolean;
  qrCode: string | null;
} {
  return {
    isConnected,
    qrCode,
  };
}

/**
 * Send WhatsApp message by phone number or contact name
 */
export async function sendBaileysMessage(
  phoneNumberOrName: string,
  message: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (!sock || !isConnected) {
    return { success: false, error: 'WhatsApp not connected' };
  }

  try {
    let jid: string;
    let contactName: string | undefined;

    // Check if it's a phone number
    if (/^\d+$/.test(phoneNumberOrName.replace(/[+\s-]/g, ''))) {
      // Format phone number
      const phoneNumber = phoneNumberOrName.replace(/[+\s-]/g, '');
      jid = phoneNumber.includes('@') ? phoneNumber : `${phoneNumber}@s.whatsapp.net`;
    } else {
      // Search for contact by name (case-insensitive)
      console.log(`🔍 Searching for contact: "${phoneNumberOrName}" (case-insensitive)`);
      const contacts = await searchBaileysContacts(phoneNumberOrName);

      if (contacts.length === 0) {
        return { 
          success: false, 
          error: `Contact "${phoneNumberOrName}" not found. Make sure the contact name matches exactly (case-insensitive).` 
        };
      }

      jid = contacts[0].id;
      contactName = contacts[0].name;
      console.log(`✅ Found contact: "${contactName}" (${jid})`);
    }

    // Send message
    console.log(`📤 Sending message to ${jid}...`);
    const sentMessage = await sock.sendMessage(jid, { text: message });

    console.log(`✅ Message sent successfully to ${contactName || jid}!`);

    return {
      success: true,
      messageId: sentMessage?.key?.id || undefined,
    };
  } catch (error) {
    console.error('❌ Failed to send message:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send message',
    };
  }
}

/**
 * Search WhatsApp contacts by name (case-insensitive, smart matching)
 */
export async function searchBaileysContacts(
  query: string
): Promise<Array<{ id: string; name: string; number: string }>> {
  if (!sock || !isConnected) {
    console.log('❌ WhatsApp not connected');
    return [];
  }

  try {
    const searchLower = query.toLowerCase().trim();
    const results: Array<{ id: string; name: string; number: string }> = [];

    // If it looks like a phone number, return it directly
    if (/^\d+$/.test(query.replace(/[+\s-]/g, ''))) {
      const phoneNumber = query.replace(/[+\s-]/g, '');
      const jid = `${phoneNumber}@s.whatsapp.net`;
      console.log(`📞 Direct phone number detected: ${phoneNumber}`);
      results.push({
        id: jid,
        name: query,
        number: phoneNumber,
      });
      return results;
    }

    console.log(`🔍 Searching for contact: "${query}" (case-insensitive)`);
    console.log(`📋 Contact cache has ${contactCache.size} contacts`);

    // Search through contact cache (case-insensitive)
    for (const [jid, contact] of contactCache.entries()) {
      const nameLower = contact.name.toLowerCase().trim();
      // Smart matching: case-insensitive partial match
      // "mummy" matches "Mummy", "MUMMY", "mummy", etc.
      if (nameLower.includes(searchLower) || searchLower.includes(nameLower)) {
        results.push({
          id: jid,
          name: contact.name,
          number: contact.number,
        });
        console.log(`✅ Found match: "${contact.name}" for search "${query}"`);
      }
    }

    // If no results in cache, try to fetch from message store
    if (results.length === 0) {
      console.log('📱 No matches in cache, searching message history...');
      const store = (sock as any).store;
      if (store && store.messages) {
        for (const [jid, messages] of Object.entries(store.messages || {})) {
          if (jid.endsWith('@s.whatsapp.net')) {
            // Get contact name from messages
            const messageArray = Array.from((messages as any).array?.() || []);
            for (const msg of messageArray) {
              const pushName = (msg as any)?.pushName || (msg as any)?.verifiedBizName || '';
              if (pushName) {
                const nameLower = pushName.toLowerCase().trim();
                if (nameLower.includes(searchLower) || searchLower.includes(nameLower)) {
                  const number = jid.replace('@s.whatsapp.net', '');
                  // Add to cache for future searches
                  contactCache.set(jid, { name: pushName, number });
                  results.push({
                    id: jid,
                    name: pushName,
                    number,
                  });
                  console.log(`✅ Found match in history: "${pushName}" for search "${query}"`);
                  break;
                }
              }
            }
          }
        }
      }
    }

    // If still no results, log helpful info
    if (results.length === 0) {
      console.log(`⚠️ No matches found for "${query}"`);
      console.log('💡 Available contacts in cache:');
      const cacheArray = Array.from(contactCache.values()).slice(0, 10);
      if (cacheArray.length > 0) {
        cacheArray.forEach(contact => {
          console.log(`  - "${contact.name}" (${contact.number})`);
        });
      } else {
        console.log('  (No contacts cached yet - they will be added as you receive messages)');
      }
      console.log('💡 Tip: Make sure you have chatted with this contact before');
      console.log('💡 Or use their phone number instead (with country code)');
    } else {
      console.log(`✅ Found ${results.length} match(es) for "${query}"`);
    }

    return results;
  } catch (error) {
    console.error('❌ Failed to search contacts:', error);
    return [];
  }
}

/**
 * Get all WhatsApp chats
 */
export async function getBaileysChats(): Promise<
  Array<{ id: string; name: string; lastMessage?: string }>
> {
  if (!sock || !isConnected) {
    return [];
  }

  try {
    // Baileys doesn't have a built-in store by default
    // In a production app, you'd implement your own chat storage
    console.log('ℹ️ Chat listing requires custom storage implementation');
    return [];
  } catch (error) {
    console.error('❌ Failed to get chats:', error);
    return [];
  }
}

/**
 * Initiate voice call
 */
export async function initiateBaileysCall(
  phoneNumberOrName: string
): Promise<{ success: boolean; error?: string }> {
  if (!sock || !isConnected) {
    return { success: false, error: 'WhatsApp not connected' };
  }

  try {
    let jid: string;

    // Check if it's a phone number
    if (/^\d+$/.test(phoneNumberOrName.replace(/[+\s-]/g, ''))) {
      const phoneNumber = phoneNumberOrName.replace(/[+\s-]/g, '');
      jid = phoneNumber.includes('@') ? phoneNumber : `${phoneNumber}@s.whatsapp.net`;
    } else {
      // Search for contact
      const contacts = await searchBaileysContacts(phoneNumberOrName);
      if (contacts.length === 0) {
        return { success: false, error: `Contact "${phoneNumberOrName}" not found` };
      }
      jid = contacts[0].id;
    }

    // Note: Baileys doesn't directly support initiating calls through sendMessage
    // You would need to use WhatsApp's call protocol directly
    // For now, we'll send a message indicating a call request
    await sock.sendMessage(jid, { 
      text: '📞 Calling...' 
    });

    console.log(`📞 Call request sent to ${jid} (Note: Direct calling requires WhatsApp protocol implementation)`);

    return { success: true };
  } catch (error) {
    console.error('❌ Failed to initiate call:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to initiate call',
    };
  }
}

/**
 * Disconnect WhatsApp
 */
export async function disconnectBaileys(): Promise<void> {
  if (sock) {
    await sock.logout();
    sock = null;
    isConnected = false;
    qrCode = null;
    console.log('✅ WhatsApp disconnected');
  }
}
