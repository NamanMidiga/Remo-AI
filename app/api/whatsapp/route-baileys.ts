import { NextRequest, NextResponse } from 'next/server';
import {
  initializeBaileysWhatsApp,
  getBaileysStatus,
  sendBaileysMessage,
  searchBaileysContacts,
  getBaileysChats,
  initiateBaileysCall,
  disconnectBaileys,
} from '@/lib/baileys-whatsapp';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * GET /api/whatsapp - Get WhatsApp status
 */
export async function GET() {
  try {
    const status = getBaileysStatus();

    return NextResponse.json({
      success: true,
      status: {
        isConnected: status.isConnected,
        qrCode: status.qrCode,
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
    const { action, phoneNumber, message, query } = body;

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
        // Send WhatsApp message
        if (!phoneNumber || !message) {
          return NextResponse.json(
            { success: false, error: 'Phone number and message are required' },
            { status: 400 }
          );
        }

        const result = await sendBaileysMessage(phoneNumber, message);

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
        // Initiate voice call
        if (!phoneNumber) {
          return NextResponse.json(
            { success: false, error: 'Phone number is required' },
            { status: 400 }
          );
        }

        const result = await initiateBaileysCall(phoneNumber);

        if (!result.success) {
          return NextResponse.json({ success: false, error: result.error }, { status: 500 });
        }

        return NextResponse.json({
          success: true,
          message: 'Call initiated successfully',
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
