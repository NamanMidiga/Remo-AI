import { NextRequest, NextResponse } from 'next/server';
import {
  addEvent,
  listEvents,
  deleteEvent,
  clearEventsForDate,
  isAuthenticated,
  getAuthUrl,
  analyzeSchedulingIntent,
  processImplicitScheduling,
  formatVoiceFeedback,
} from '@/lib/google-calendar';

export const runtime = 'nodejs';

/**
 * GET /api/calendar - Get calendar status or events
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    // Check authentication status
    if (action === 'status') {
      const authenticated = isAuthenticated();
      return NextResponse.json({
        success: true,
        authenticated,
        authUrl: authenticated ? null : getAuthUrl(),
        message: authenticated 
          ? 'Calendar is connected and ready.' 
          : 'Calendar not connected. Please authenticate.',
      });
    }

    // Get auth URL
    if (action === 'auth-url') {
      return NextResponse.json({
        success: true,
        authUrl: getAuthUrl(),
      });
    }

    // List events
    if (action === 'list' || !action) {
      if (!isAuthenticated()) {
        return NextResponse.json({
          success: false,
          error: 'Not authenticated',
          authUrl: getAuthUrl(),
          message: 'Please connect your Google Calendar first.',
        }, { status: 401 });
      }

      const maxResults = parseInt(searchParams.get('maxResults') || '10');
      const result = await listEvents(maxResults);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Calendar GET error:', error);
    return NextResponse.json(
      { error: 'Failed to process request', details: errorMessage },
      { status: 500 }
    );
  }
}

/**
 * POST /api/calendar - Calendar operations
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (!action) {
      return NextResponse.json(
        { error: 'Action is required' },
        { status: 400 }
      );
    }

    // Add event
    if (action === 'add') {
      const { summary, startTime, description, duration, location, attendees } = body;

      if (!summary || !startTime) {
        return NextResponse.json(
          { error: 'Summary and startTime are required' },
          { status: 400 }
        );
      }

      if (!isAuthenticated()) {
        return NextResponse.json({
          success: false,
          error: 'Not authenticated',
          authUrl: getAuthUrl(),
          message: 'Please connect your Google Calendar first.',
        }, { status: 401 });
      }

      const result = await addEvent(summary, startTime, {
        description,
        duration,
        location,
        attendees,
      });

      const voiceFeedback = formatVoiceFeedback('add', result);
      return NextResponse.json({ ...result, voiceFeedback });
    }

    // Delete event
    if (action === 'delete' || action === 'remove') {
      const { summary, date } = body;

      if (!summary) {
        return NextResponse.json(
          { error: 'Event summary/title is required' },
          { status: 400 }
        );
      }

      if (!isAuthenticated()) {
        return NextResponse.json({
          success: false,
          error: 'Not authenticated',
          authUrl: getAuthUrl(),
          message: 'Please connect your Google Calendar first.',
        }, { status: 401 });
      }

      const result = await deleteEvent(summary, date);
      const voiceFeedback = formatVoiceFeedback('delete', result);
      return NextResponse.json({ ...result, voiceFeedback });
    }

    // Clear all events for a date
    if (action === 'clear') {
      const { date } = body;

      if (!date) {
        return NextResponse.json(
          { error: 'Date is required for clearing events' },
          { status: 400 }
        );
      }

      if (!isAuthenticated()) {
        return NextResponse.json({
          success: false,
          error: 'Not authenticated',
          authUrl: getAuthUrl(),
          message: 'Please connect your Google Calendar first.',
        }, { status: 401 });
      }

      const result = await clearEventsForDate(date);
      return NextResponse.json(result);
    }

    // Analyze scheduling intent (for testing/preview)
    if (action === 'analyze') {
      const { message, recipientName } = body;
      
      if (!message) {
        return NextResponse.json(
          { error: 'Message text is required' },
          { status: 400 }
        );
      }

      const intent = analyzeSchedulingIntent(message, recipientName);
      return NextResponse.json({
        success: true,
        intent,
      });
    }

    // Process implicit scheduling (called after sending messages)
    if (action === 'implicit-schedule') {
      const { messageText, message, recipientName, messageType } = body;
      const text = messageText || message; // Support both parameter names

      if (!text || !recipientName) {
        return NextResponse.json(
          { error: 'Message text and recipientName are required' },
          { status: 400 }
        );
      }

      const result = await processImplicitScheduling(
        text,
        recipientName,
        messageType || 'whatsapp'
      );

      if (result.schedulingDetected) {
        const voiceFeedback = formatVoiceFeedback('implicit', {
          success: result.eventCreated,
          message: result.message,
        }, { recipientName, messageType });
        
        return NextResponse.json({ ...result, voiceFeedback });
      }

      return NextResponse.json(result);
    }

    return NextResponse.json(
      { error: 'Invalid action. Supported: add, delete, analyze, implicit-schedule' },
      { status: 400 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Calendar POST error:', error);
    return NextResponse.json(
      { error: 'Failed to process calendar request', details: errorMessage },
      { status: 500 }
    );
  }
}