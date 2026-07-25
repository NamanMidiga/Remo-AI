import { NextRequest, NextResponse } from 'next/server';
import {
  initializeBaileysWhatsApp,
  getBaileysStatus,
  sendBaileysMessage,
  searchBaileysContacts,
  getBaileysChats,
  initiateBaileysCall,
  endBaileysCall,
  disconnectBaileys,
  getAllContacts,
  getRecentMessages,
  addContactManually,
  setMessageNotificationCallback,
  addContactAlias,
  getContactAliases,
  registerContacts,
  updateContact,
  deleteContact,
} from '@/lib/baileys-whatsapp-v2';

// Store for pending message notifications (polled by frontend)
const pendingNotifications: Array<{
  from: string;
  fromNumber: string;
  message: string;
  timestamp: Date;
}> = [];

// Track last message sender for reply functionality
let lastMessageSender: { name: string; number: string } | null = null;

// Set up notification callback
setMessageNotificationCallback((notification) => {
  console.log(`🔔 New notification: ${notification.from} (${notification.fromNumber}): ${notification.message}`);
  pendingNotifications.push(notification);
  lastMessageSender = { name: notification.from, number: notification.fromNumber };
  console.log(`📱 Last sender set to: ${notification.from} (${notification.fromNumber})`);
  // Keep only last 10 notifications
  while (pendingNotifications.length > 10) {
    pendingNotifications.shift();
  }
});

// Export for use in other modules
export function getLastMessageSender() {
  return lastMessageSender;
}

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * GET /api/whatsapp - Get WhatsApp status
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    // Get notifications
    if (type === 'notifications') {
      const notifications = [...pendingNotifications];
      pendingNotifications.length = 0; // Clear after reading
      return NextResponse.json({ 
        success: true, 
        notifications,
        lastSender: lastMessageSender,
      });
    }

    // Get all contacts
    if (type === 'contacts') {
      const contacts = getAllContacts();
      return NextResponse.json({ success: true, contacts });
    }

    // Get recent messages
    if (type === 'messages') {
      const messages = getRecentMessages(50);
      return NextResponse.json({ success: true, messages });
    }

    // Get contact aliases
    if (type === 'aliases') {
      const aliases = getContactAliases();
      return NextResponse.json({ success: true, aliases });
    }

    // Get last message sender
    if (type === 'last-sender') {
      return NextResponse.json({ success: true, lastSender: lastMessageSender });
    }

    const status = getBaileysStatus();

    return NextResponse.json({
      success: true,
      status: {
        isConnected: status.isConnected,
        qrCode: status.qrCode,
        contactCount: status.contactCount,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get status',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/whatsapp
 * Actions: init, send, search, chats, call, disconnect
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, phoneNumber, recipient, message, query } = body;

    switch (action) {
      case 'init': {
        // Initialize WhatsApp connection
        await initializeBaileysWhatsApp();
        const status = getBaileysStatus();

        return NextResponse.json({
          success: true,
          message: status.isConnected
            ? 'WhatsApp connected'
            : 'WhatsApp initializing, scan QR code',
          qrCode: status.qrCode,
        });
      }

      case 'send': {
        // Send WhatsApp message - accept phoneNumber OR recipient (name)
        const targetPhoneOrName = phoneNumber || recipient;
        if (!targetPhoneOrName || !message) {
          return NextResponse.json(
            { success: false, error: 'Phone number/recipient and message are required' },
            { status: 400 }
          );
        }

        // Auto-initialize if not connected
        const status = getBaileysStatus();
        if (!status.isConnected) {
          console.log('🔄 Auto-initializing WhatsApp for send...');
          await initializeBaileysWhatsApp();
          // Wait a bit for connection
          await new Promise(resolve => setTimeout(resolve, 2000));
        }

        const result = await sendBaileysMessage(targetPhoneOrName, message);

        if (!result.success) {
          return NextResponse.json({ success: false, error: result.error }, { status: 500 });
        }

        return NextResponse.json({
          success: true,
          messageId: result.messageId,
          message: 'Message sent successfully',
        });
      }

      case 'search': {
        // Search contacts
        if (!query) {
          return NextResponse.json(
            { success: false, error: 'Query is required' },
            { status: 400 }
          );
        }

        const contacts = await searchBaileysContacts(query);

        return NextResponse.json({
          success: true,
          contacts,
        });
      }

      case 'chats': {
        // Get all chats
        const chats = await getBaileysChats();

        return NextResponse.json({
          success: true,
          chats,
        });
      }

      case 'call': {
        // Initiate voice or video call
        if (!phoneNumber) {
          return NextResponse.json(
            { success: false, error: 'Phone number is required' },
            { status: 400 }
          );
        }

        // Check if it's a video call (default is audio/voice)
        const isVideo = body.isVideo === true || body.callType === 'video';

        const result = await initiateBaileysCall(phoneNumber, isVideo);

        if (!result.success) {
          return NextResponse.json({ success: false, error: result.error }, { status: 500 });
        }

        return NextResponse.json({
          success: true,
          message: `${result.callType} call initiated successfully`,
          callType: result.callType,
        });
      }

      case 'end-call': {
        // End an active call
        const { phoneNumber: endCallNumber } = body;
        
        const result = await endBaileysCall(endCallNumber);

        if (!result.success) {
          return NextResponse.json({ success: false, error: result.error }, { status: 500 });
        }

        return NextResponse.json({
          success: true,
          message: result.contactName ? `Call ended with ${result.contactName}` : 'Call ended',
          contactName: result.contactName,
        });
      }

      case 'disconnect': {
        // Disconnect WhatsApp
        await disconnectBaileys();

        return NextResponse.json({
          success: true,
          message: 'WhatsApp disconnected',
        });
      }

      case 'add-contact': {
        // Manually add a contact
        const { name, number } = body;
        if (!name || !number) {
          return NextResponse.json(
            { success: false, error: 'Name and number are required' },
            { status: 400 }
          );
        }
        addContactManually(name, number);
        return NextResponse.json({
          success: true,
          message: `Contact "${name}" added successfully`,
        });
      }

      case 'add-alias': {
        // Add a contact alias (map push name to custom name)
        const { pushName, customName } = body;
        if (!pushName || !customName) {
          return NextResponse.json(
            { success: false, error: 'pushName and customName are required' },
            { status: 400 }
          );
        }
        addContactAlias(pushName, customName);
        return NextResponse.json({
          success: true,
          message: `Alias added: "${pushName}" -> "${customName}"`,
        });
      }

      case 'reply': {
        // Reply to last message sender using their phone number directly
        const { message: replyMessage } = body;
        if (!replyMessage) {
          return NextResponse.json(
            { success: false, error: 'Message is required' },
            { status: 400 }
          );
        }
        if (!lastMessageSender) {
          return NextResponse.json(
            { success: false, error: 'No recent message to reply to' },
            { status: 400 }
          );
        }
        
        console.log(`📤 Replying to ${lastMessageSender.name} (${lastMessageSender.number}): ${replyMessage}`);
        
        // Use the phone number directly to send (not the name)
        const result = await sendBaileysMessage(lastMessageSender.number, replyMessage);
        if (!result.success) {
          console.error(`❌ Reply failed: ${result.error}`);
          return NextResponse.json({ success: false, error: result.error }, { status: 500 });
        }
        
        console.log(`✅ Reply sent to ${lastMessageSender.name}`);
        return NextResponse.json({
          success: true,
          message: `Reply sent to ${lastMessageSender.name}`,
          sentTo: lastMessageSender.name,
        });
      }

      case 'register-contacts': {
        // Register multiple contacts at once
        const { contacts } = body;
        if (!contacts || !Array.isArray(contacts)) {
          return NextResponse.json(
            { success: false, error: 'contacts array is required' },
            { status: 400 }
          );
        }
        registerContacts(contacts);
        return NextResponse.json({
          success: true,
          message: `Registered ${contacts.length} contacts`,
          contacts: getAllContacts(),
        });
      }

      case 'update-contact': {
        // Update/edit an existing contact
        const { oldName, newName, newNumber } = body;
        if (!oldName) {
          return NextResponse.json(
            { success: false, error: 'oldName is required' },
            { status: 400 }
          );
        }
        if (!newName && !newNumber) {
          return NextResponse.json(
            { success: false, error: 'newName or newNumber is required' },
            { status: 400 }
          );
        }
        const result = updateContact(oldName, newName, newNumber);
        if (!result.success) {
          return NextResponse.json({ success: false, error: result.error }, { status: 404 });
        }
        return NextResponse.json({
          success: true,
          message: `Contact updated: ${oldName} -> ${result.newName}`,
          contact: { name: result.newName, number: result.newNumber },
        });
      }

      case 'delete-contact': {
        // Delete a contact
        const { name } = body;
        if (!name) {
          return NextResponse.json(
            { success: false, error: 'name is required' },
            { status: 400 }
          );
        }
        const result = deleteContact(name);
        if (!result.success) {
          return NextResponse.json({ success: false, error: result.error }, { status: 404 });
        }
        return NextResponse.json({
          success: true,
          message: `Contact "${name}" deleted`,
        });
      }

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('❌ WhatsApp API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
