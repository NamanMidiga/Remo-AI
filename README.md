# Remo AI - Voice-First AI Assistant

A hyper-efficient, voice-activated AI assistant built with Next.js, featuring real-time voice recognition, multilingual support, and seamless integrations with Spotify, YouTube, Gmail, and weather services.

## Features

### 🎤 Voice-First Interface
- Real-time voice recognition and synthesis
- Voice-reactive animated orb with audio visualization
- Smooth command handling with continuous listening

### 🌐 Multilingual Support
- **Supported Languages**: English 🇬🇧, Hindi 🇮🇳, Telugu 🇹🇪, Tamil 🇱🇰
- Automatic language detection
- Real-time translation between all supported languages
- Language preference selector in the UI

### 🎵 Spotify Integration
- Search and play songs directly through voice commands
- Music recommendations based on mood and genre
- One-click playback from your voice request

### 📺 YouTube Integration
- Search and auto-play YouTube videos
- Direct opening with autoplay parameter
- Voice-controlled video search

### 📧 Email Generation
- Generate and send emails via Gmail
- Voice-controlled email composition
- Automatic formatting and delivery

### 🌤️ Weather Information
- Real-time weather updates for any location
- No API key required (uses Open-Meteo API)
- Temperature, condition, humidity, and wind information

### 🎨 Beautiful UI
- Sleek dark theme with gradient elements
- Animated solar system background with orbiting bodies
- Voice-level reactive orb with glow effects
- Smooth animations and transitions

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- .env.local file with API credentials

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd remo-ai

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your credentials
```

### Environment Variables
```env
# Groq API (for AI chat)
GROQ_API_KEY=your_groq_api_key

# Spotify Integration
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REFRESH_TOKEN=your_spotify_refresh_token

# Gmail Integration
GMAIL_USER=your_gmail@gmail.com
GMAIL_APP_PASSWORD=your_app_specific_password
```

### Running the Application

```bash
# Development server
npm run dev

# Production build
npm run build
npm run start

# TypeScript checking
npm run type-check
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Architecture

### Frontend Components
- **VoiceOrb**: Central interactive orb for voice input
- **SolarSystem**: Animated background with orbiting bodies
- **LanguageSelector**: Language preference dropdown
- **CommandBar**: Command input and display

### Backend APIs
- `/api/chat` - Main AI chat endpoint with Groq integration
- `/api/translate` - Multi-language translation (MyMemory API)
- `/api/email` - Gmail email sending
- `/api/weather` - Weather information (Open-Meteo)
- `/api/youtube` - YouTube video search and linking
- `/api/chat/spotify` - Spotify music playback

### Hooks
- `useVoiceRecognition` - Web Speech API integration
- `useVoiceLevel` - Real-time audio level detection
- `useVoiceSynthesis` - Text-to-speech synthesis
- `useWakeWord` - Wake word detection (optional)

## How to Use

1. **Click the Voice Orb** to start listening
2. **Speak Your Command** naturally
3. **Select Your Language** using the top-right selector
4. **Get Instant Results** with voice feedback and visual notifications

### Example Commands
- "Play Bohemian Rhapsody by Queen"
- "What's the weather in London?"
- "Generate an email to john@example.com about the meeting"
- "Translate 'hello world' from English to Hindi"
- "Search for Machine Learning tutorials on YouTube"

## Documentation

For detailed documentation on specific features:
- [Multilingual Support Guide](./MULTILINGUAL_GUIDE.md)
- [Calendar Integration Guide](./CALENDAR_GUIDE.md)

## Technologies Used

- **Frontend**: Next.js 16, React 18, TypeScript, Tailwind CSS, Framer Motion
- **Backend**: Node.js, Next.js API Routes
- **AI**: Groq API (llama-3.3-70b-versatile)
- **APIs**: 
  - MyMemory Translation API
  - Open-Meteo Weather API
  - Spotify Web API
  - YouTube API
  - Gmail API (via nodemailer)
- **Audio**: Web Speech API, Web Audio API

## Project Structure

```
app/
├── api/
│   ├── chat/
│   ├── email/
│   ├── weather/
│   ├── youtube/
│   ├── spotify/
│   └── translate/
├── components/
│   ├── VoiceOrb.tsx
│   ├── SolarSystem.tsx
│   ├── LanguageSelector.tsx
│   ├── CommandBar.tsx
│   └── hooks/
├── page.tsx
├── layout.tsx
└── globals.css
```

## Performance & Optimization

- Optimized images and assets
- Code splitting with dynamic imports
- CSS-based animations for smooth performance
- Efficient API caching and error handling
- Voice processing with Web Audio API

## Troubleshooting

### Microphone Not Working
- Check browser permissions for microphone access
- Ensure you're using HTTPS (or localhost)
- Try a different browser if the issue persists

### Spotify Integration Issues
- Verify Spotify credentials are correct in .env.local
- Ensure your Spotify account has an active device
- Check that the refresh token hasn't expired

### Translation Errors
- Verify internet connection
- Check if the language codes are valid (en, hi, te, ta)
- Try a different language pair

## License

MIT License - Feel free to use this project for personal or commercial purposes.

## Support

For issues, questions, or suggestions, please open an issue in the repository.

---

Built with ❤️ for voice-first AI interactions

