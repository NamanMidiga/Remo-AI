# Multilingual Support Documentation

## Overview
Remo AI now supports 4 Indian languages with full translation capabilities:
- **English** (en) 🇬🇧
- **Hindi** (hi) 🇮🇳
- **Telugu** (te) 🇹🇪
- **Tamil** (ta) 🇱🇰

## Features

### 1. Language Detection
The AI automatically detects the language of your input and responds in the same language.

### 2. Language Selector
Located in the top-right corner of the interface with flag emojis for easy identification:
- Click the button to open the language dropdown
- Select your preferred language
- The AI will respond in your selected language

### 3. Translation Capability
You can ask Remo AI to translate between any of the supported languages:

**Examples:**
- "Translate 'hello' from English to Hindi"
- "என்னை தெలుங்குவுக்கு தமிழ் மொழியை অनुवाद करুं"
- "हिंदी से अंग्रेजी में 'नमस्ते' का अनुवाद करें"

### 4. System Integration
The translation API uses the free MyMemory Translation API which:
- Requires no API keys
- Supports 50+ languages
- Works instantly without external dependencies

## How It Works

### Frontend (Language Selector)
- **Component**: `app/components/LanguageSelector.tsx`
- Provides UI for language selection
- Stores user's language preference
- Displays current language with flag emoji

### Backend (Translation API)
- **Endpoint**: `POST /api/translate`
- **Parameters**:
  - `text`: Text to translate
  - `sourceLang`: Source language code (en, hi, te, ta)
  - `targetLang`: Target language code (en, hi, te, ta)
- **Response**: Translated text with language codes

### Chat Integration
- **System Prompt Update**: Chat API now includes language capabilities
- **Command Format**: `TRANSLATE_TEXT: sourceLang:"lang" targetLang:"lang" text:"content"`
- **Handler**: Page component handles translation commands and displays results

## Example Usage

1. **Select a Language**: Click the language selector in top-right corner
2. **Speak Your Request**: Click the central orb and speak
3. **Get Response**: AI responds in your selected language

### Translation Example
"Translate hello to hindi"
- **AI Response**: "Hello translates to नमस्ते"
- **Backend Action**: Translation API processes the request
- **Result**: Notification shows translated text

## Technical Details

### Language Codes
- `en` - English
- `hi` - Hindi
- `te` - Telugu
- `ta` - Tamil

### Translation API Response
```json
{
  "success": true,
  "translatedText": "नमस्ते",
  "sourceLang": "en",
  "targetLang": "hi"
}
```

### Supported Commands
Users can now use the following command format:
```
TRANSLATE_TEXT: sourceLang:"source_lang_code" targetLang:"target_lang_code" text:"text to translate"
```

## Future Enhancements
- Add more language support
- Language learning mode with pronunciation
- Speech synthesis in multiple languages
- Save language preferences to localStorage
