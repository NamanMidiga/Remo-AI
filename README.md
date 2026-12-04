# Remo AI - Voice-First AI Assistant

Remo AI is a voice-first assistant built with Next.js. It combines real-time speech input, multilingual translation, music and video automations, social messaging integrations, and deployment tooling in one app.

## What changed

This repository now keeps its documentation in one place: this README. All other top-level Markdown files were merged into this file and removed from the repo.

## Core Features

- Voice-first interaction with continuous listening and voice feedback
- Multilingual support with automatic language detection
- Translation across supported languages
- Spotify search and playback from voice commands
- YouTube search, OAuth setup, and upload workflows
- Gmail-based email generation and sending
- Weather lookup with no paid weather key required
- Calendar setup and verification notes
- WhatsApp automation with Baileys
- Instagram and LinkedIn setup guidance
- Video generation workflows, including free video support and Pexels-backed assets
- Render deployment and production readiness notes
- Security audit and verification guidance

## Setup

### Prerequisites

- Node.js 18+ and npm
- A `.env.local` file with the credentials for the integrations you want to use

### Install

```bash
git clone <repo-url>
cd remo-ai
npm install
cp .env.example .env.local
```

### Run

```bash
npm run dev
npm run build
npm run start
npm run lint
```

Open `http://localhost:3000` after starting the dev server.

## Environment Variables

Use the variables needed by the integrations you enable (see `.env.example` for the full list):

```env
GROQ_API_KEY=your_groq_api_key
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REFRESH_TOKEN=your_spotify_refresh_token
GMAIL_USER=your_gmail@gmail.com
GMAIL_APP_PASSWORD=your_app_specific_password
PEXELS_API_KEY=your_pexels_api_key
```

## Architecture

### Frontend

- Voice orb (`VoiceOrb`) for live voice input and feedback
- Calendar dashboard (`/calendar`) for Google Calendar connection and upcoming events

### Backend APIs

- `/api/chat` for the main Groq assistant flow and memory injection
- `/api/memory` for long-term user memory storage and search
- `/api/translate` for multilingual translation (MyMemory)
- `/api/email` for Gmail-based email sending
- `/api/weather` for weather lookup (Open-Meteo)
- `/api/youtube` (+ `/api/youtube/auth`, `/api/youtube/callback`) for YouTube playback and OAuth uploads
- `/api/chat/spotify` (+ `/api/spotify/callback`) for Spotify search, recommendations, and playback
- `/api/calendar` (+ `/api/calendar/auth`, `/api/calendar/callback`) for Google Calendar management
- `/api/whatsapp` for WhatsApp messaging and contacts (Baileys)
- `/api/instagram` for Instagram DMs
- `/api/linkedin` (+ `/api/linkedin/auth`, `/api/linkedin/callback`) for LinkedIn post generation and publishing
- `/api/social/auto-post` for multi-platform content generation and YouTube video generation/upload
- `/api/launcher` for opening local apps and websites

### Voice Hooks

- `useVoiceRecognition` for Web Speech API capture
- `useVoiceLevel` for real-time microphone audio level detection
- `useVoiceSynthesis` for text-to-speech playback
- `useClapDetection` for double-clap hands-free activation

## Feature Notes

### Voice and Speech

The voice stack covers recognition, synthesis, tap-to-speak behavior, male voice switching, command shortcuts, and clap detection. The app is designed to start from a voice orb and keep the interaction lightweight.

### Multilingual and Translation

Supported languages include English, Hindi, Telugu, and Tamil. The assistant supports automatic language detection, translation between supported languages, and a language selector in the UI.

### Calendar

Calendar setup and test notes were consolidated here as well. Follow the app's calendar flow in the UI and verify access, timezone handling, and event creation in your connected account.

### Spotify

Spotify support covers search, playback, and track matching fixes. Verify the refresh token, connected device, and account permissions if playback fails.

### YouTube

YouTube docs were merged into this README, including OAuth setup, full integration, and upload quick-start guidance. The flow supports video search, linking, and upload-oriented setup steps.

### Video Generation

Video generation documentation now lives here too, including free video generation, video API integration, Pexels configuration, and test results.

### Social Automation

WhatsApp, Instagram, LinkedIn, and connected account setup notes were combined into this file. WhatsApp uses Baileys, and the social docs also cover account linking, developer-role issues, and Instagram Graph API setup.

### Deployment and Readiness

Deployment notes for localhost, Render, verification, and production readiness are now included here. Security audit guidance was also kept in the consolidated documentation set.

## Troubleshooting

- Microphone problems usually mean browser permission, HTTPS, or device access issues
- Spotify problems usually mean a bad refresh token, missing device, or account permission issue
- Translation problems usually mean invalid language codes or connectivity issues
- Deployment issues usually mean missing environment variables or a failed build

## Technologies Used

- Next.js, React, TypeScript, Tailwind CSS, and Framer Motion
- Next.js API routes on the backend
- Groq for AI chat
- MyMemory for translation
- Open-Meteo for weather
- Spotify Web API
- YouTube API and OAuth flow
- Gmail sending via nodemailer
- Web Speech API and Web Audio API

## Project Structure

```text
app/
├── api/
│   ├── calendar/
│   ├── chat/
│   │   └── spotify/
│   ├── email/
│   ├── instagram/
│   ├── launcher/
│   ├── linkedin/
│   ├── memory/
│   ├── social/
│   ├── spotify/
│   ├── translate/
│   ├── weather/
│   ├── whatsapp/
│   └── youtube/
├── calendar/
├── components/
│   ├── VoiceOrb.tsx
│   ├── useVoiceSynthesis.ts
│   └── hooks/
│       ├── useClapDetection.ts
│       ├── useVoiceLevel.ts
│       └── useVoiceRecognition.ts
├── page.tsx
├── layout.tsx
└── globals.css
```

## Documentation Archive

The following files were merged into this README and removed from the repository:

| Area | Former Markdown files |
| --- | --- |
| Onboarding and status | ACTION_REQUIRED.md, ALL_COMPLETE.md, COMPLETION_CHECKLIST.md, CURRENT_STATUS.md, FINAL_REPORT.md, FINAL_SUMMARY.md, FIXES_COMPLETED.md, IMPLEMENTATION_PLAN.md, INTEGRATION_COMPLETE.md, ISSUE_FIXED.md, QUICK_REFERENCE.md, QUICK_START.md, QUICK_START_NOW.md, READY_NOW.md, README_COMPLETE.md, README_FINAL.md, README_SETUP.md, SCREENSHOT.md, START_HERE.md, START_HERE_LOCALHOST.md, SETUP_COMPLETE_GUIDE.md, SETUP_GUIDE_FOR_USER.md, TEST_NOW.md, USER_ACTION_REQUIRED.md |
| Voice and speech | CLAP_DETECTION_GUIDE.md, CLAP_DETECTION_READY.md, SPEECH_INTEGRATION_DONE.md, SPEECH_QUICK_START.md, SPEECH_RECOGNITION_GUIDE.md, SPEECH_RECOGNITION_IMPLEMENTATION.md, TAP_TO_SPEAK_FIX.md, VOICE_CHANGE_MALE.md, VOICE_COMMANDS_QUICK_REF.md |
| Multilingual and translation | CHANGELOG_MULTILINGUAL.md, LANGUAGE_AUTO_DETECT.md, MULTILINGUAL_COMPLETE.md, MULTILINGUAL_GUIDE.md, MULTILINGUAL_IMPLEMENTATION.md, TRANSLATION_FIXED.md |
| Calendar and productivity | CALENDAR_GUIDE.md, CALENDAR_TEST_RESULTS.md |
| Spotify and music | SPOTIFY_FIX.md, SPOTIFY_FIXED_VERIFIED.md |
| YouTube | YOUTUBE_SETUP.md, YOUTUBE_OAUTH_SETUP.md, YOUTUBE_OAUTH_COMPLETE.md, YOUTUBE_INTEGRATION_COMPLETE.md, YOUTUBE_UPLOAD_QUICK_START.md, YOUR_YOUTUBE_VIDEO.md |
| Video generation | COMPLETE_FREE_VIDEO_SETUP.md, FREE_VIDEO_GENERATION.md, PEXELS_API_CONFIGURED.md, QUICK_START_FREE_VIDEOS.md, QUICK_START_VIDEO_API.md, SETUP_COMPLETE_VIDEO_API.md, TEST_RESULTS_ML_VIDEO.md, VIDEO_API_INTEGRATION.md, VIDEO_GENERATION_COMPLETE.md |
| Social automation and connected accounts | ACCOUNT_CONNECTIONS.md, FIX_DEVELOPER_ROLE.md, INSTAGRAM_FIX_GUIDE.md, INSTAGRAM_GRAPH_API_SETUP.md, LINKEDIN_SETUP.md, SOCIAL_MEDIA_COMPLETE.md, SOCIAL_MEDIA_FEATURE.md, SOCIAL_MEDIA_SETUP.md, SOCIAL_QUICK_START.md, WHATSAPP_CALLING_GUIDE.md, WHATSAPP_FEATURE_DEVELOPMENT.md, WHATSAPP_INSTAGRAM_SETUP.md, WHATSAPP_READY.md, WHATSAPP_TEST_SUCCESS.md |
| Deployment, hosting, and security | DEPLOY_NOW.md, DEPLOY_SUMMARY.md, DEPLOYMENT_COMPLETE.md, DEPLOYMENT_FLOWCHART.md, DEPLOYMENT_STEPS.md, DEPLOYMENT_VERIFICATION.md, FINAL_DEPLOYMENT_GUIDE.md, LOCALHOST_READY.md, RENDER_DEPLOYMENT.md, RENDER_READY.md, SECURITY_AUDIT.md |

## License

MIT License.

## Support

Open an issue in the repository if you need follow-up changes or want this README reorganized further.

