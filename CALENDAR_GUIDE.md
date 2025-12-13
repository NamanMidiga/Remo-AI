# 📅 Calendar Feature - Quick Guide

## What's New
Your Remo AI app now has full calendar integration! You can add and remove events using voice commands.

## How to Use

### ✅ Add a Calendar Event
**Say:** "Add meeting tomorrow at 2 PM"

The AI will extract:
- Event name: "meeting"
- Date: tomorrow's date
- Time: 2:00 PM
- Duration: 60 minutes (default)

Then it adds it to your calendar in iCal format.

### ❌ Remove a Calendar Event
**Say:** "Remove meeting from my calendar tomorrow"

The AI will find and delete the event from your calendar.

## iPhone Sync Setup

1. **Click the Calendar icon** ☰ in the top right of the app
2. **Download your calendar** as an iCal file (.ics)
3. **Email it to yourself** or use AirDrop
4. **Open the file on iPhone** → Tap "Add to Calendar"
5. **Events appear in Apple Calendar** ✅

## Format Details

### Voice Commands Supported:
- "Add lunch with Sarah tomorrow at noon"
- "Add dentist appointment Friday at 3 PM for 30 minutes"
- "Remove meeting from calendar"
- "Add team standup every Monday at 9 AM"

### What Gets Sent:
```
CALENDAR_ADD: event:"Event Name" date:"YYYY-MM-DD" time:"HH:MM" duration:"60" description:"Description"
CALENDAR_REMOVE: event:"Event Name" date:"YYYY-MM-DD"
```

## Files Modified

- **`/app/api/chat/route.ts`** - Updated system prompt to handle calendar commands
- **`/app/api/calendar/route.ts`** - New calendar API endpoint (add, remove, export)
- **`/app/calendar/page.tsx`** - New sync instructions page
- **`/app/page.tsx`** - Added calendar icon and command routing

## Features

✅ **Voice Add** - Say "add event" and it's added to your calendar
✅ **Voice Remove** - Say "remove event" and it's deleted
✅ **iCal Format** - Compatible with Apple Calendar, Google Calendar, Outlook, etc.
✅ **iPhone Sync** - Download anytime to get latest events
✅ **Always Updated** - Export to sync changes to your iPhone

## Testing

Try saying:
- "Add dinner reservation Friday at 7 PM"
- "Remove yoga class"
- "Add workout Tuesday at 6 AM for 45 minutes"

Then visit **http://localhost:3000/calendar** to download and sync with your iPhone!
