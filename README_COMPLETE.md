# Remo AI - Complete Setup & Features Guide

Welcome to **Remo AI** - Your voice-first AI assistant with Spotify integration and calendar management!

## 🚀 Quick Start

**Access the app:** http://localhost:3000

**How to use:**
1. Click the voice orb (shimmering circle in the center)
2. Speak your command
3. The AI will respond and take action

---

## 🎵 Spotify Music Control

### Voice Commands:
- **"Play Shape of You by Ed Sheeran"** → Searches and plays the song
- **"Search for jazz music"** → Finds and lists jazz songs
- **"Recommend me some pop songs"** → Gets personalized recommendations

### How It Works:
1. AI understands your request and extracts song/artist info
2. App searches Spotify for the exact track
3. Song plays on your Spotify Premium account (must have Spotify app open on a device)
4. AI confirms: "Now playing Shape of You by Ed Sheeran"

### Requirements:
- **Spotify Premium account** (free accounts can't play songs via API)
- Spotify app open on at least one device
- Device must be active/playing something initially

---

## 📅 Calendar Management

### Voice Commands:

#### Add Events:
- **"Add meeting tomorrow at 2 PM"** → Adds to tomorrow's date
- **"Schedule lunch next Friday at 12:30 PM"** → Calculates next Friday's date
- **"Add dentist appointment December 20 at 3 PM"** → Specific date (2025 year)
- **"Add workout for 45 minutes"** → Default time is 00:00 if not specified

#### Remove Events:
- **"Remove lunch from calendar"** → Removes matching event
- **"Delete the meeting"** → Removes event

### Key Features:
✅ Automatic date calculation (tomorrow, next Monday, etc.)
✅ Never uses 2024 - always 2025 (current year)
✅ Converts voice time formats (2 PM → 14:00)
✅ Persistent storage (survives server restart)
✅ iCal format (.ics) compatible with Apple Calendar

### Syncing with iPhone:
1. Go to **http://localhost:3000/calendar**
2. Click **"Download Calendar"** button
3. Email the .ics file to your iPhone or use AirDrop
4. Open the file on iPhone
5. Tap **"Add to Calendar"**
6. Events sync to Apple Calendar automatically ✅

---

## 🧠 How the AI Works

### AI Engine:
- **Model:** Groq's llama-3.3-70b-versatile
- **Speed:** Ultra-fast API responses
- **Accuracy:** Understands context and natural language

### System Prompt:
The AI has special instructions for:
1. **Extracting structured data** from voice commands
2. **Calculating dates correctly** (knows today, tomorrow, next weekday)
3. **Formatting commands** for Spotify and Calendar APIs
4. **Speaking naturally** while returning machine-readable formats

---

## 🔧 Technical Architecture

### File Structure:
```
/app
├── api/
│   ├── chat/route.ts           # Main AI endpoint (Groq)
│   ├── chat/spotify/route.ts   # Spotify playback control
│   └── calendar/route.ts       # Calendar management
├── page.tsx                     # Main UI (voice orb + responses)
├── calendar/page.tsx            # Calendar sync & management page
└── components/
    ├── VoiceOrb.tsx             # Voice input animation
    ├── useVoiceSynthesis.ts     # Text-to-speech
    └── hooks/useVoiceRecognition.ts  # Speech-to-text

/.data/
└── calendar-events.json         # Persistent event storage

/public/
└── calendar.ics                 # Generated iCal file
```

### Data Flow:

#### Voice Command:
```
User speaks → Speech Recognition → Groq AI 
→ AI Formats Response (SPOTIFY_PLAY/CALENDAR_ADD)
→ App routes to correct API
→ Spotify/Calendar API executes
→ Text-to-Speech confirms action
```

#### Calendar Events:
```
Voice → AI Parsing → Calendar API
→ Saved to .data/calendar-events.json
→ iCal file regenerated from database
→ User downloads latest .ics file
```

---

## 🌟 Current Capabilities

### Music (Spotify)
✅ Play any song (Spotify Premium required)
✅ Search for artists/songs
✅ Get recommendations by genre
✅ Fallback URLs if playback fails

### Calendar
✅ Add events with voice
✅ Remove events with voice
✅ View all events
✅ Export to iCal format
✅ Persistent storage
✅ Delete individual events
✅ Auto-calculate dates

### Voice I/O
✅ Speech-to-text recognition (continuous)
✅ Auto-stop after 1.5 seconds silence
✅ Text-to-speech responses
✅ Real-time transcript display

---

## 🎯 Example Workflows

### Workflow 1: Add & Sync Calendar Event
```
1. User: "Schedule gym tomorrow at 6 AM for 45 minutes"
2. AI: "I'll add Gym to your calendar for December 14, 2025 at 6:00 AM"
3. System: Event saved to database
4. User: Clicks calendar icon → Downloads .ics file
5. iPhone: Opens file → Adds to Apple Calendar ✅
```

### Workflow 2: Play Music
```
1. User: "Play Blinding Lights"
2. AI: "Found Blinding Lights by The Weeknd! Now playing"
3. System: Spotify API plays track on active device
4. Result: Song plays on your phone/device ✅
```

### Workflow 3: Smart Date Calculation
```
1. Today: December 13, 2025 (Saturday)
2. User: "Add team meeting next Monday at 9 AM"
3. AI automatically calculates: December 15, 2025
4. Event saved with correct date ✅
```

---

## 🔑 Environment Variables

Required in `.env.local`:
```
GROQ_API_KEY=your_groq_api_key
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REFRESH_TOKEN=your_spotify_refresh_token
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 🐛 Troubleshooting

### Calendar events show wrong date:
✅ **Fixed!** AI now always calculates dates correctly in 2025

### Spotify doesn't play:
- Make sure Spotify Premium account is used
- Open Spotify app on your phone/computer
- Start playing a song (to activate device)
- Try again - it should take over playback

### Calendar won't sync to iPhone:
- Download the .ics file again
- Make sure you have the latest events (click Refresh)
- Email file to yourself or use AirDrop
- Tap the file on iPhone → "Add to Calendar"

---

## 🎨 UI Features

### Voice Orb (Main Screen)
- **Idle:** Glowing white circle with pulse
- **Listening:** Expanding animation, real-time text
- **Processing:** Rotating indicator
- **Speaking:** Response text with fade animation

### Calendar Page
- Download button for iCal export
- View all upcoming events
- Delete individual events with trash icon
- Real-time event list with formatting
- Full date/time in readable format

---

## 📊 Recent Improvements (Latest Session)

✅ **Fixed date calculations** - Now properly calculates tomorrow, next Friday, etc.
✅ **Year hardcoded to 2025** - No more 2024 date errors
✅ **Enhanced system prompt** - AI receives full date context
✅ **Improved calendar UI** - View, manage, and delete events
✅ **Better error handling** - Clear feedback on actions
✅ **Persistent storage** - Events survive server restart
✅ **iCal validation** - Generated files are importable to all calendar apps

---

## 🚀 What's Next?

Possible future features:
- Weather integration
- Email notifications
- Recurring events
- Multiple calendar support
- Dark/Light mode toggle
- Event reminders

---

## 💡 Tips & Best Practices

1. **Speaking clearly** helps speech recognition
2. **Wait for the AI to finish** speaking before talking again
3. **Check the calendar page** to verify events were added
4. **Keep Spotify app active** for music playback
5. **Re-download calendar** after adding events to sync with iPhone
6. **Use specific times** ("2 PM" not "afternoon") for clarity

---

## 📞 Support

If something isn't working:
1. Check browser console (F12) for errors
2. Check server logs in terminal
3. Try refreshing the page
4. Restart the dev server: `npm run dev`
5. Check `.data/calendar-events.json` for stored events

---

**Enjoy your AI assistant! 🎉**
