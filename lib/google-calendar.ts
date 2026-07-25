/**
 * Google Calendar Integration Module
 * 
 * Features:
 * 1. OAuth2 authentication with automatic token refresh
 * 2. Natural language date parsing (e.g., "tomorrow at 5pm")
 * 3. Add/list/delete calendar events
 * 4. Implicit scheduling detection from messages
 */

import { google, calendar_v3 } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import * as fs from 'fs';
import * as path from 'path';

// Token storage path
const TOKEN_PATH = path.join(process.cwd(), '.data', 'google-calendar-tokens.json');

// Default timezone - India Standard Time
const DEFAULT_TIMEZONE = 'Asia/Kolkata';

// Ensure .data directory exists
function ensureDataDir() {
  const dataDir = path.join(process.cwd(), '.data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

// Types for tokens
interface TokenData {
  access_token: string;
  refresh_token: string;
  scope: string;
  token_type: string;
  expiry_date: number;
}

// Scheduling intent keywords
const SCHEDULING_KEYWORDS = [
  'meet', 'meeting', 'schedule', 'appointment', 'call', 'catch up',
  'let\'s meet', 'let\'s grab', 'let\'s have', 'coffee', 'lunch',
  'dinner', 'breakfast', 'hangout', 'get together', 'sync up',
  'discussion', 'chat', 'talk', 'video call', 'zoom', 'teams',
  'catch-up', 'meetup', 'session', 'interview', 'review'
];

// Time reference patterns
const TIME_PATTERNS = [
  // Specific times
  /(\d{1,2})\s*(?::|\.)\s*(\d{2})\s*(am|pm|AM|PM)?/i,
  /(\d{1,2})\s*(am|pm|AM|PM)/i,
  /at\s+(\d{1,2})\s*(o'?clock)?/i,
  // Relative time references
  /tomorrow/i,
  /today/i,
  /tonight/i,
  /this\s+(morning|afternoon|evening|night)/i,
  /next\s+(week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
  /in\s+(\d+)\s*(hour|hours|minute|minutes|min|mins|day|days)/i,
  // Date patterns
  /(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(january|february|march|april|may|june|july|august|september|october|november|december)/i,
  /(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?/i,
];

/**
 * Create OAuth2 client
 */
function createOAuth2Client(): OAuth2Client {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_CALENDAR_REDIRECT_URI || 'http://localhost:3000/api/calendar/callback';

  if (!clientId || !clientSecret) {
    throw new Error('Google Calendar credentials not configured. Set GOOGLE_CALENDAR_CLIENT_ID and GOOGLE_CALENDAR_CLIENT_SECRET');
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Load saved tokens from file
 */
function loadTokens(): TokenData | null {
  try {
    ensureDataDir();
    if (fs.existsSync(TOKEN_PATH)) {
      const data = fs.readFileSync(TOKEN_PATH, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading calendar tokens:', error);
  }
  return null;
}

/**
 * Save tokens to file
 */
function saveTokens(tokens: TokenData): void {
  try {
    ensureDataDir();
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
    console.log('📅 Calendar tokens saved successfully');
  } catch (error) {
    console.error('Error saving calendar tokens:', error);
  }
}

/**
 * Get authenticated OAuth2 client with automatic token refresh
 */
export async function getAuthenticatedClient(): Promise<OAuth2Client> {
  const oauth2Client = createOAuth2Client();
  const tokens = loadTokens();

  if (!tokens) {
    throw new Error('Not authenticated. Please visit /api/calendar/auth to authenticate with Google Calendar.');
  }

  oauth2Client.setCredentials(tokens);

  // Set up automatic token refresh
  oauth2Client.on('tokens', (newTokens) => {
    console.log('📅 Token refreshed automatically');
    const updatedTokens: TokenData = {
      ...tokens,
      access_token: newTokens.access_token || tokens.access_token,
      expiry_date: newTokens.expiry_date || tokens.expiry_date,
    };
    if (newTokens.refresh_token) {
      updatedTokens.refresh_token = newTokens.refresh_token;
    }
    saveTokens(updatedTokens);
  });

  // Force token refresh if expired or about to expire (within 5 minutes)
  const now = Date.now();
  const expiryDate = tokens.expiry_date || 0;
  const isExpiringSoon = expiryDate - now < 5 * 60 * 1000;

  if (isExpiringSoon && tokens.refresh_token) {
    try {
      console.log('📅 Token expiring soon, refreshing...');
      const { credentials } = await oauth2Client.refreshAccessToken();
      const refreshedTokens: TokenData = {
        access_token: credentials.access_token || tokens.access_token,
        refresh_token: credentials.refresh_token || tokens.refresh_token,
        scope: credentials.scope || tokens.scope,
        token_type: credentials.token_type || tokens.token_type,
        expiry_date: credentials.expiry_date || Date.now() + 3600000,
      };
      saveTokens(refreshedTokens);
      oauth2Client.setCredentials(refreshedTokens);
    } catch (error) {
      console.error('Error refreshing token:', error);
      throw new Error('Failed to refresh authentication. Please re-authenticate at /api/calendar/auth');
    }
  }

  return oauth2Client;
}

/**
 * Generate OAuth2 authorization URL
 */
export function getAuthUrl(): string {
  const oauth2Client = createOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
    ],
    prompt: 'consent', // Force consent screen to get refresh_token
  });
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(code: string): Promise<TokenData> {
  const oauth2Client = createOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  
  const tokenData: TokenData = {
    access_token: tokens.access_token || '',
    refresh_token: tokens.refresh_token || '',
    scope: tokens.scope || '',
    token_type: tokens.token_type || 'Bearer',
    expiry_date: tokens.expiry_date || Date.now() + 3600000,
  };

  saveTokens(tokenData);
  return tokenData;
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  const tokens = loadTokens();
  return tokens !== null && !!tokens.refresh_token;
}

/**
 * Parse natural language date/time to Date object
 */
export function parseNaturalDate(input: string): Date {
  const now = new Date();
  const inputLower = input.toLowerCase().trim();

  // Check for "tomorrow"
  if (inputLower.includes('tomorrow')) {
    const date = new Date(now);
    date.setDate(date.getDate() + 1);
    return parseTimeFromString(inputLower, date);
  }

  // Check for "today"
  if (inputLower.includes('today') || inputLower.includes('tonight')) {
    return parseTimeFromString(inputLower, new Date(now));
  }

  // Check for relative days
  const daysMatch = inputLower.match(/in\s+(\d+)\s*days?/i);
  if (daysMatch) {
    const days = parseInt(daysMatch[1]);
    const date = new Date(now);
    date.setDate(date.getDate() + days);
    return parseTimeFromString(inputLower, date);
  }

  // Check for relative hours
  const hoursMatch = inputLower.match(/in\s+(\d+)\s*hours?/i);
  if (hoursMatch) {
    const hours = parseInt(hoursMatch[1]);
    const date = new Date(now);
    date.setHours(date.getHours() + hours);
    return date;
  }

  // Check for "next [weekday]"
  const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (let i = 0; i < weekdays.length; i++) {
    if (inputLower.includes(`next ${weekdays[i]}`)) {
      const date = new Date(now);
      const currentDay = date.getDay();
      const targetDay = i;
      let daysUntil = targetDay - currentDay;
      if (daysUntil <= 0) daysUntil += 7;
      date.setDate(date.getDate() + daysUntil);
      return parseTimeFromString(inputLower, date);
    }
  }

  // Check for "this [weekday]"
  for (let i = 0; i < weekdays.length; i++) {
    if (inputLower.includes(`this ${weekdays[i]}`) || new RegExp(`\\b${weekdays[i]}\\b`).test(inputLower)) {
      const date = new Date(now);
      const currentDay = date.getDay();
      const targetDay = i;
      let daysUntil = targetDay - currentDay;
      if (daysUntil < 0) daysUntil += 7;
      if (daysUntil === 0 && !inputLower.includes('this')) daysUntil = 7; // Next occurrence if not "this"
      date.setDate(date.getDate() + daysUntil);
      return parseTimeFromString(inputLower, date);
    }
  }

  // Check for month + day pattern
  const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  for (let i = 0; i < months.length; i++) {
    const monthPattern = new RegExp(`(${months[i]})\\s+(\\d{1,2})`, 'i');
    const match = inputLower.match(monthPattern);
    if (match) {
      const day = parseInt(match[2]);
      const date = new Date(now.getFullYear(), i, day);
      if (date < now) {
        date.setFullYear(date.getFullYear() + 1);
      }
      return parseTimeFromString(inputLower, date);
    }
  }

  // Default: try to parse time for today
  return parseTimeFromString(inputLower, new Date(now));
}

/**
 * Extract time from string and apply to date
 */
function parseTimeFromString(input: string, date: Date): Date {
  const inputLower = input.toLowerCase();
  
  // Normalize input: replace "p.m." with "pm", "a.m." with "am"
  const normalizedInput = inputLower
    .replace(/p\.\s*m\./gi, 'pm')
    .replace(/a\.\s*m\./gi, 'am')
    .replace(/p\.m/gi, 'pm')
    .replace(/a\.m/gi, 'am');

  console.log('📅 Parsing time from:', input, '→ normalized:', normalizedInput);

  // IMPORTANT: Match time patterns with am/pm FIRST (more specific)
  // Pattern 1: "7:00 pm", "7:00pm", "7 pm", "7pm" - with explicit am/pm
  const timeWithMeridiemMatch = normalizedInput.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  
  if (timeWithMeridiemMatch) {
    let hours = parseInt(timeWithMeridiemMatch[1]);
    const minutes = timeWithMeridiemMatch[2] ? parseInt(timeWithMeridiemMatch[2]) : 0;
    const meridiem = timeWithMeridiemMatch[3]?.toLowerCase();

    console.log('📅 Time with meridiem found:', { hours, minutes, meridiem });

    // Convert to 24-hour format
    if (meridiem === 'pm' && hours !== 12) {
      hours += 12;
    } else if (meridiem === 'am' && hours === 12) {
      hours = 0;
    }

    console.log('📅 Final hours after conversion:', hours);
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  // Pattern 2: "at 7", "at 3:30" - time after "at" keyword
  const atTimeMatch = normalizedInput.match(/at\s+(\d{1,2})(?::(\d{2}))?(?!\s*(?:january|february|march|april|may|june|july|august|september|october|november|december|\d))/i);
  
  if (atTimeMatch) {
    let hours = parseInt(atTimeMatch[1]);
    const minutes = atTimeMatch[2] ? parseInt(atTimeMatch[2]) : 0;

    console.log('📅 "at X" time found:', { hours, minutes });

    // Assume PM for typical meeting times (7-11 without AM/PM after "at")
    if (hours >= 1 && hours <= 11) {
      // For times 7-11, assume PM (evening meetings)
      if (hours >= 7 || hours <= 6) {
        hours += 12;
      }
    }

    console.log('📅 Final hours after conversion:', hours);
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  // Pattern 3: Standalone time like "17:00" (24-hour format)
  const time24Match = normalizedInput.match(/\b(\d{2}):(\d{2})\b/);
  if (time24Match) {
    const hours = parseInt(time24Match[1]);
    const minutes = parseInt(time24Match[2]);
    if (hours >= 0 && hours <= 23) {
      console.log('📅 24-hour time found:', { hours, minutes });
      date.setHours(hours, minutes, 0, 0);
      return date;
    }
  }

  // Check for time of day keywords
  if (normalizedInput.includes('morning')) {
    date.setHours(9, 0, 0, 0);
    return date;
  } else if (normalizedInput.includes('noon') || normalizedInput.includes('midday')) {
    date.setHours(12, 0, 0, 0);
    return date;
  } else if (normalizedInput.includes('afternoon')) {
    date.setHours(14, 0, 0, 0);
    return date;
  } else if (normalizedInput.includes('evening') || normalizedInput.includes('tonight')) {
    date.setHours(18, 0, 0, 0);
    return date;
  } else if (normalizedInput.includes('night')) {
    date.setHours(20, 0, 0, 0);
    return date;
  }

  // Default to 10 AM if no time specified
  console.log('📅 No time found, defaulting to 10 AM');
  date.setHours(10, 0, 0, 0);
  return date;
}

/**
 * Add event to Google Calendar
 */
export async function addEvent(
  summary: string,
  startTime: string | Date,
  options: {
    description?: string;
    duration?: number; // in minutes, default 60
    location?: string;
    attendees?: string[];
  } = {}
): Promise<{ success: boolean; message: string; event?: calendar_v3.Schema$Event }> {
  try {
    const auth = await getAuthenticatedClient();
    const calendar = google.calendar({ version: 'v3', auth });

    // Parse start time if string
    const startDate = typeof startTime === 'string' ? parseNaturalDate(startTime) : startTime;
    
    console.log('📅 Parsed start time:', startTime, '→', startDate.toString());
    console.log('📅 Hours:', startDate.getHours(), 'Minutes:', startDate.getMinutes());
    
    // Calculate end time
    const duration = options.duration || 60;
    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);

    // WORKAROUND: Format as ISO string but WITHOUT timezone conversion
    // Use the local time values directly and append 'Z' to treat them as-is
    const formatAsUTC = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      // Return as UTC string - this tells Google "this IS the UTC time"
      // Since Google will display UTC as-is, user sees the time they said
      return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}Z`;
    };

    const startDateTime = formatAsUTC(startDate);
    const endDateTime = formatAsUTC(endDate);
    
    console.log('📅 Sending to Google Calendar as UTC:', startDateTime);

    // Prepare event object - NO timezone field since we're using Z (UTC)
    const event: calendar_v3.Schema$Event = {
      summary,
      description: options.description,
      location: options.location,
      start: {
        dateTime: startDateTime,
      },
      end: {
        dateTime: endDateTime,
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 30 },
          { method: 'popup', minutes: 10 },
        ],
      },
    };

    // Add attendees if provided
    if (options.attendees && options.attendees.length > 0) {
      event.attendees = options.attendees.map(email => ({ email }));
    }

    // Insert the event
    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
      sendUpdates: options.attendees ? 'all' : 'none',
    });

    const createdEvent = response.data;
    console.log('📅 Event created:', createdEvent.htmlLink);
    const formattedTime = startDate.toLocaleString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return {
      success: true,
      message: `Done. I've put "${summary}" on your calendar for ${formattedTime}.`,
      event: createdEvent,
    };
  } catch (error) {
    console.error('Error adding calendar event:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    if (errorMessage.includes('Not authenticated') || errorMessage.includes('re-authenticate')) {
      return {
        success: false,
        message: 'Calendar not connected. Please authenticate with Google Calendar first.',
      };
    }
    
    return {
      success: false,
      message: `Failed to add event: ${errorMessage}`,
    };
  }
}

/**
 * List upcoming events
 */
export async function listEvents(maxResults: number = 10): Promise<{
  success: boolean;
  message: string;
  events?: calendar_v3.Schema$Event[];
}> {
  try {
    const auth = await getAuthenticatedClient();
    const calendar = google.calendar({ version: 'v3', auth });

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: new Date().toISOString(),
      maxResults,
      singleEvents: true,
      orderBy: 'startTime',
    });

    const events = response.data.items || [];
    
    if (events.length === 0) {
      return {
        success: true,
        message: 'No upcoming events found.',
        events: [],
      };
    }

    const eventList = events.map(event => {
      const start = event.start?.dateTime || event.start?.date;
      const startDate = new Date(start || '');
      return `• ${event.summary} - ${startDate.toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })}`;
    }).join('\n');

    return {
      success: true,
      message: `Your upcoming events:\n${eventList}`,
      events,
    };
  } catch (error) {
    console.error('Error listing calendar events:', error);
    return {
      success: false,
      message: 'Failed to fetch calendar events.',
    };
  }
}

/**
 * Delete an event by summary/title
 */
export async function deleteEvent(summary: string, date?: string): Promise<{
  success: boolean;
  message: string;
  deletedCount?: number;
}> {
  try {
    const auth = await getAuthenticatedClient();
    const calendar = google.calendar({ version: 'v3', auth });

    console.log('📅 Deleting event:', summary, 'on date:', date);

    // Parse the date if provided
    let timeMin: string;
    let timeMax: string | undefined;
    
    if (date) {
      const parsedDate = parseNaturalDate(date);
      const startOfDay = new Date(parsedDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(parsedDate);
      endOfDay.setHours(23, 59, 59, 999);
      timeMin = startOfDay.toISOString();
      timeMax = endOfDay.toISOString();
    } else {
      timeMin = new Date().toISOString();
    }

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 50,
    });

    const events = response.data.items || [];
    console.log('📅 Found', events.length, 'events to search through');
    
    const matchingEvent = events.find(e => 
      e.summary?.toLowerCase().includes(summary.toLowerCase())
    );

    if (!matchingEvent || !matchingEvent.id) {
      return {
        success: false,
        message: `No event found matching "${summary}"${date ? ` on ${date}` : ''}.`,
      };
    }

    await calendar.events.delete({
      calendarId: 'primary',
      eventId: matchingEvent.id,
    });

    console.log('📅 Deleted event:', matchingEvent.summary);

    return {
      success: true,
      message: `Removed "${matchingEvent.summary}" from your calendar.`,
      deletedCount: 1,
    };
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    return {
      success: false,
      message: 'Failed to delete the event.',
    };
  }
}

/**
 * Clear all events for a specific date
 */
export async function clearEventsForDate(date: string): Promise<{
  success: boolean;
  message: string;
  deletedCount: number;
}> {
  try {
    const auth = await getAuthenticatedClient();
    const calendar = google.calendar({ version: 'v3', auth });

    console.log('📅 Clearing all events for date:', date);

    // Parse the date
    const parsedDate = parseNaturalDate(date);
    const startOfDay = new Date(parsedDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(parsedDate);
    endOfDay.setHours(23, 59, 59, 999);

    console.log('📅 Date range:', startOfDay.toISOString(), 'to', endOfDay.toISOString());

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 100,
    });

    const events = response.data.items || [];
    console.log('📅 Found', events.length, 'events to delete');

    if (events.length === 0) {
      const dateStr = parsedDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      });
      return {
        success: true,
        message: `No events found on ${dateStr}.`,
        deletedCount: 0,
      };
    }

    // Delete all events for this date
    let deletedCount = 0;
    for (const event of events) {
      if (event.id) {
        try {
          await calendar.events.delete({
            calendarId: 'primary',
            eventId: event.id,
          });
          deletedCount++;
          console.log('📅 Deleted:', event.summary);
        } catch (e) {
          console.error('📅 Failed to delete:', event.summary, e);
        }
      }
    }

    const dateStr = parsedDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });

    return {
      success: true,
      message: `Cleared ${deletedCount} event${deletedCount !== 1 ? 's' : ''} from ${dateStr}.`,
      deletedCount,
    };
  } catch (error) {
    console.error('Error clearing calendar events:', error);
    return {
      success: false,
      message: 'Failed to clear events.',
      deletedCount: 0,
    };
  }
}

/**
 * ============================================
 * ACTIVE LISTENER LOGIC - Implicit Scheduling
 * ============================================
 */

export interface SchedulingIntent {
  hasSchedulingIntent: boolean;
  hasTimeReference: boolean;
  detectedKeywords: string[];
  detectedTime: string | null;
  suggestedEventTitle: string | null;
  parsedDateTime: Date | null;
}

/**
 * Analyze message for scheduling intent
 */
export function analyzeSchedulingIntent(message: string, recipientName?: string): SchedulingIntent {
  const messageLower = message.toLowerCase();
  
  // Find scheduling keywords
  const detectedKeywords: string[] = [];
  for (const keyword of SCHEDULING_KEYWORDS) {
    if (messageLower.includes(keyword.toLowerCase())) {
      detectedKeywords.push(keyword);
    }
  }

  // Find time references
  let detectedTime: string | null = null;
  let parsedDateTime: Date | null = null;

  for (const pattern of TIME_PATTERNS) {
    const match = messageLower.match(pattern);
    if (match) {
      detectedTime = match[0];
      break;
    }
  }

  // Try to parse the detected time
  if (detectedTime) {
    try {
      parsedDateTime = parseNaturalDate(message);
    } catch {
      parsedDateTime = null;
    }
  }

  const hasSchedulingIntent = detectedKeywords.length > 0;
  const hasTimeReference = detectedTime !== null;

  // Generate suggested event title
  let suggestedEventTitle: string | null = null;
  if (hasSchedulingIntent && hasTimeReference) {
    if (recipientName) {
      // Determine type of meeting from keywords
      if (detectedKeywords.some(k => ['coffee', 'lunch', 'dinner', 'breakfast'].includes(k))) {
        const mealType = detectedKeywords.find(k => ['coffee', 'lunch', 'dinner', 'breakfast'].includes(k));
        suggestedEventTitle = `${mealType?.charAt(0).toUpperCase()}${mealType?.slice(1)} with ${recipientName}`;
      } else if (detectedKeywords.some(k => ['call', 'video call', 'zoom', 'teams'].includes(k))) {
        suggestedEventTitle = `Call with ${recipientName}`;
      } else {
        suggestedEventTitle = `Meeting with ${recipientName}`;
      }
    } else {
      suggestedEventTitle = 'Scheduled Meeting';
    }
  }

  return {
    hasSchedulingIntent,
    hasTimeReference,
    detectedKeywords,
    detectedTime,
    suggestedEventTitle,
    parsedDateTime,
  };
}

/**
 * Process message and automatically create calendar event if scheduling intent detected
 * This is the "Active Listener" function to be called after sending messages
 */
export async function processImplicitScheduling(
  messageText: string,
  recipientName: string,
  messageType: 'whatsapp' | 'email'
): Promise<{
  schedulingDetected: boolean;
  eventCreated: boolean;
  message: string;
  intent?: SchedulingIntent;
}> {
  const intent = analyzeSchedulingIntent(messageText, recipientName);

  // Only proceed if both scheduling intent AND time reference are found
  if (!intent.hasSchedulingIntent || !intent.hasTimeReference || !intent.parsedDateTime) {
    return {
      schedulingDetected: false,
      eventCreated: false,
      message: '',
    };
  }

  // Check if calendar is authenticated
  if (!isAuthenticated()) {
    return {
      schedulingDetected: true,
      eventCreated: false,
      message: `I noticed you mentioned a time (${intent.detectedTime}), but your calendar isn't connected yet. Connect it at /api/calendar/auth to enable automatic scheduling.`,
      intent,
    };
  }

  // Create the calendar event
  const eventTitle = intent.suggestedEventTitle || `Meeting with ${recipientName}`;
  const result = await addEvent(eventTitle, intent.parsedDateTime, {
    description: `Auto-scheduled from ${messageType === 'whatsapp' ? 'WhatsApp message' : 'email'} to ${recipientName}.\n\nOriginal message: "${messageText}"`,
  });

  if (result.success) {
    const timeStr = intent.parsedDateTime.toLocaleString('en-US', {
      weekday: 'long',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    
    return {
      schedulingDetected: true,
      eventCreated: true,
      message: `I also noticed you mentioned a time, so I've added "${eventTitle}" at ${timeStr} to your calendar.`,
      intent,
    };
  } else {
    return {
      schedulingDetected: true,
      eventCreated: false,
      message: `I noticed you mentioned a time, but couldn't add it to your calendar: ${result.message}`,
      intent,
    };
  }
}

/**
 * Format voice feedback for calendar operations
 */
export function formatVoiceFeedback(
  operation: 'add' | 'list' | 'delete' | 'implicit',
  result: { success: boolean; message: string },
  context?: { recipientName?: string; messageType?: string }
): string {
  if (operation === 'implicit' && result.success && context?.recipientName) {
    // Scenario B feedback
    return `${context.messageType === 'email' ? 'Email' : 'Message'} sent to ${context.recipientName}. ${result.message}`;
  }
  
  // Direct command feedback (Scenario A)
  return result.message;
}
