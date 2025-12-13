import { NextRequest, NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';

const DATA_DIR = path.join(process.cwd(), '.data');
const EVENTS_FILE = path.join(DATA_DIR, 'calendar-events.json');
const CALENDAR_FILE = path.join(process.cwd(), 'public', 'calendar.ics');

interface CalendarEvent {
  id: string;
  event: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  duration: string; // minutes
  description: string;
  createdAt: string;
}

// Ensure directories exist
function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(path.dirname(CALENDAR_FILE))) {
    fs.mkdirSync(path.dirname(CALENDAR_FILE), { recursive: true });
  }
}

// Load events from JSON file
function loadEvents(): CalendarEvent[] {
  ensureDirectories();
  if (fs.existsSync(EVENTS_FILE)) {
    try {
      const data = fs.readFileSync(EVENTS_FILE, 'utf-8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }
  return [];
}

// Save events to JSON file
function saveEvents(events: CalendarEvent[]) {
  ensureDirectories();
  fs.writeFileSync(EVENTS_FILE, JSON.stringify(events, null, 2));
  // Also regenerate the iCal file
  regenerateICalFile(events);
}

// Generate iCal event string
function generateICalEvent(event: CalendarEvent): string {
  // Parse date and time properly
  const [year, month, day] = event.date.split('-');
  const [hours, minutes] = event.time.split(':');
  
  const dateTime = `${year}${month}${day}T${hours}${minutes}00`;
  
  // Calculate end time based on duration
  const startDate = new Date(`${event.date}T${event.time}:00`);
  const duration = parseInt(event.duration) || 60;
  const endDate = new Date(startDate.getTime() + duration * 60000);
  
  const endYear = endDate.getFullYear();
  const endMonth = String(endDate.getMonth() + 1).padStart(2, '0');
  const endDay = String(endDate.getDate()).padStart(2, '0');
  const endHours = String(endDate.getHours()).padStart(2, '0');
  const endMinutes = String(endDate.getMinutes()).padStart(2, '0');
  
  const endDateTime = `${endYear}${endMonth}${endDay}T${endHours}${endMinutes}00`;
  
  // Current time in UTC for DTSTAMP
  const now = new Date();
  const dtstamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}T${String(now.getUTCHours()).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(2, '0')}${String(now.getUTCSeconds()).padStart(2, '0')}Z`;

  return `BEGIN:VEVENT
UID:${event.id}@remoai.local
DTSTAMP:${dtstamp}
DTSTART:${dateTime}
DTEND:${endDateTime}
SUMMARY:${event.event}
DESCRIPTION:${event.description || event.event}
STATUS:CONFIRMED
END:VEVENT`;
}

// Regenerate iCal file from events
function regenerateICalFile(events: CalendarEvent[]) {
  ensureDirectories();
  
  let iCalContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Remo AI//Calendar//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:Remo AI Calendar
X-WR-TIMEZONE:UTC
X-WR-CALDESC:Synced with Remo AI Voice Assistant
BEGIN:VTIMEZONE
TZID:UTC
BEGIN:STANDARD
TZOFFSETFROM:+0000
TZOFFSETTO:+0000
TZNAME:UTC
DTSTART:19700101T000000
END:STANDARD
END:VTIMEZONE
`;

  // Add all events
  events.forEach(event => {
    iCalContent += generateICalEvent(event) + '\n';
  });

  iCalContent += `END:VCALENDAR`;

  fs.writeFileSync(CALENDAR_FILE, iCalContent);
  console.log(`✅ Calendar file updated with ${events.length} events`);
}

function addEvent(event: Omit<CalendarEvent, 'id' | 'createdAt'>) {
  const events = loadEvents();
  
  const newEvent: CalendarEvent = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    ...event,
    createdAt: new Date().toISOString(),
  };
  
  events.push(newEvent);
  saveEvents(events);
  
  console.log(`✅ Event added: ${event.event} on ${event.date} at ${event.time}`);
  return { success: true, message: `Added ${event.event} to calendar`, event: newEvent };
}

function removeEvent(eventName: string, date: string) {
  let events = loadEvents();
  const originalCount = events.length;
  
  // Remove events matching the name and date
  events = events.filter(e => !(
    e.event.toLowerCase().includes(eventName.toLowerCase()) && 
    e.date === date
  ));
  
  const removed = originalCount - events.length;
  
  if (removed > 0) {
    saveEvents(events);
    console.log(`✅ Removed ${removed} event(s): ${eventName} on ${date}`);
    return { success: true, message: `Removed ${eventName} from calendar`, removedCount: removed };
  } else {
    console.log(`⚠️ No events found to remove: ${eventName} on ${date}`);
    return { success: false, message: `Could not find event: ${eventName} on ${date}` };
  }
}

function getAllEvents() {
  return loadEvents();
}

export async function POST(request: NextRequest) {
  try {
    const { action, query } = await request.json() as { action: string; query: string };

    console.log(`📅 Calendar request: action="${action}"`);
    console.log(`   Query: ${query.substring(0, 100)}...`);

    if (action === 'add') {
      // Parse CALENDAR_ADD format
      const eventMatch = query.match(/CALENDAR_ADD:\s*event:"([^"]+)"\s*date:"([^"]+)"\s*time:"([^"]+)"\s*duration:"([^"]+)"\s*description:"([^"]*)"/);
      
      if (!eventMatch) {
        console.log('❌ Could not parse calendar event format:', query);
        return NextResponse.json({
          success: false,
          message: 'Could not parse calendar event format',
        }, { status: 400 });
      }

      const event = {
        event: eventMatch[1],
        date: eventMatch[2],
        time: eventMatch[3],
        duration: eventMatch[4],
        description: eventMatch[5] || eventMatch[1],
      };

      const result = addEvent(event);
      return NextResponse.json(result);

    } else if (action === 'remove') {
      // Parse CALENDAR_REMOVE format
      const removeMatch = query.match(/CALENDAR_REMOVE:\s*event:"([^"]+)"\s*date:"([^"]+)"/);
      
      if (!removeMatch) {
        console.log('❌ Could not parse remove event format:', query);
        return NextResponse.json({
          success: false,
          message: 'Could not parse remove event format',
        }, { status: 400 });
      }

      const result = removeEvent(removeMatch[1], removeMatch[2]);
      return NextResponse.json(result);

    } else if (action === 'list') {
      const events = getAllEvents();
      return NextResponse.json({
        success: true,
        events,
        count: events.length,
      });

    } else if (action === 'export') {
      // Regenerate fresh iCal from database
      const events = getAllEvents();
      regenerateICalFile(events);
      
      const content = fs.readFileSync(CALENDAR_FILE, 'utf-8');
      
      return new NextResponse(content, {
        headers: {
          'Content-Type': 'text/calendar',
          'Content-Disposition': 'attachment; filename="remo-ai-calendar.ics"',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      });
    }

    return NextResponse.json({
      success: false,
      message: 'Unknown action',
    }, { status: 400 });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Calendar API error:', errorMessage);
    return NextResponse.json(
      { error: 'Calendar API error', details: errorMessage },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const action = request.nextUrl.searchParams.get('action');

    if (action === 'export') {
      const events = getAllEvents();
      regenerateICalFile(events);
      
      const content = fs.readFileSync(CALENDAR_FILE, 'utf-8');
      
      return new NextResponse(content, {
        headers: {
          'Content-Type': 'text/calendar',
          'Content-Disposition': 'attachment; filename="remo-ai-calendar.ics"',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      });
    } else if (action === 'list') {
      const events = getAllEvents();
      return NextResponse.json({
        success: true,
        events,
        count: events.length,
      });
    }

    return NextResponse.json({
      success: false,
      message: 'Use POST to add/remove events, or ?action=export to download calendar or ?action=list to view events',
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Calendar API error:', errorMessage);
    return NextResponse.json(
      { error: 'Calendar API error', details: errorMessage },
      { status: 500 }
    );
  }
}
