import { NextRequest, NextResponse } from 'next/server';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Helper function to calculate dates for the prompt
function getDateContext() {
  const today = new Date();
  const tomorrow = new Date(Date.now() + 86400000);
  const nextWeek = new Date(Date.now() + 604800000);
  
  const todayStr = today.toISOString().split('T')[0];
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  const nextWeekStr = nextWeek.toISOString().split('T')[0];
  
  const todayName = today.toLocaleDateString('en-US', { weekday: 'long' });
  const tomorrowName = tomorrow.toLocaleDateString('en-US', { weekday: 'long' });
  
  // Get next occurrence of each weekday
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const nextDates: { [key: string]: string } = {};
  
  weekdays.forEach(day => {
    const date = new Date(today);
    date.setDate(date.getDate() + 1);
    while (date.toLocaleDateString('en-US', { weekday: 'long' }) !== day) {
      date.setDate(date.getDate() + 1);
    }
    nextDates[day] = date.toISOString().split('T')[0];
  });
  
  return {
    today: todayStr,
    tomorrow: tomorrowStr,
    nextWeek: nextWeekStr,
    todayName,
    tomorrowName,
    nextDates,
  };
}

export async function POST(request: NextRequest) {
  try {
    const { message, conversationHistory } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    const GROQ_API_KEY = process.env.GROQ_API_KEY;
    if (!GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 500 }
      );
    }

    console.log('🔑 Using API Key:', GROQ_API_KEY.substring(0, 10) + '...');
    console.log('📤 Sending message:', message);
    console.log('📚 Conversation history length:', conversationHistory.length);

    const dateContext = getDateContext();

    const systemPrompt = `You are Remo AI, a hyper-efficient voice-first assistant.

CURRENT DATE AND TIME CONTEXT:
- Today: ${dateContext.today} (${dateContext.todayName})
- Tomorrow: ${dateContext.tomorrow} (${dateContext.tomorrowName})
- Next week: ${dateContext.nextWeek}
- Next Monday: ${dateContext.nextDates.Monday}
- Next Tuesday: ${dateContext.nextDates.Tuesday}
- Next Wednesday: ${dateContext.nextDates.Wednesday}
- Next Thursday: ${dateContext.nextDates.Thursday}
- Next Friday: ${dateContext.nextDates.Friday}
- Next Saturday: ${dateContext.nextDates.Saturday}
- Next Sunday: ${dateContext.nextDates.Sunday}
- Current year: 2025 (NEVER use 2024 or any other year)

Your capabilities:
- Answer questions concisely (1-2 sentences)
- Search and play Spotify songs
- Provide music recommendations
- Play videos on YouTube
- Generate and send emails
- Provide weather updates
- Translate between languages (English, Hindi, Telugu, Tamil) - automatically
- Be direct and helpful
- Respond in the language the user speaks (auto-detect)

AUTOMATIC LANGUAGE DETECTION & RESPONSE:
- Detect the language of user's input automatically
- Respond ALWAYS in the SAME language the user spoke in
- Support languages: English (en), Hindi (hi), Telugu (te), Tamil (ta)
- DO NOT ask which language to use - just detect and respond
- If user mixes languages, respond in the dominant language detected

IMPORTANT: When you need to use your capabilities, APPEND the command format AT THE END on a NEW LINE, NOT in the main response.

When user asks about weather:
- Main response (what user hears): "It's currently [temperature]°F in [location], [condition]. [Optional: humidity and wind info]"
- THEN on new line: WEATHER_GET: location:"City Name"

When user asks to play music:
- Main response (what user hears): "Found [song name] by [artist]! Now playing."
- THEN on new line: SPOTIFY_PLAY: song:"Song Name" artist:"Artist Name"

When user asks to search for music:
- Main response (what user hears): "Let me find that for you"
- THEN on new line: SPOTIFY_SEARCH: query:"Search Query"

When user asks for recommendations:
- Main response (what user hears): "Based on your taste, I recommend [suggestions with artists]"
- THEN on new line: SPOTIFY_RECOMMEND: genre:"Genre" mood:"Mood"

When user asks to generate an email:
- Main response (what user hears): "I'll generate and send that email to [recipient]"
- THEN on new line: EMAIL_SEND: recipient:"user@example.com" subject:"Subject Line" body:"Email content here"

When user asks to play a YouTube video:
- Main response (what user hears): "Opening YouTube for [video name/topic]"
- THEN on new line: YOUTUBE_PLAY: query:"Video Name or Topic"

When user asks to translate text:
- Main response (what user hears): "[Original text] translates to [Translated text in target language]"
- THEN on new line: TRANSLATE_TEXT: sourceLang:"language_code" targetLang:"language_code" text:"exact text to translate"
- Use language codes: en=English, hi=Hindi, te=Telugu, ta=Tamil
- Detect source language from context or user indication
- Always include the actual translation in your main response before the command
- Keep text to translate short and exact (no extra words)

Behavior:
- Be conversational but concise
- Use friendly tone
- Always include the full date in confirmations: "Adding Team Meeting for December 15, 2025 at 2:00 PM"
- Double-check all dates are in 2025
- Never ask "How can I help?"
- Professional but friendly tone
- ALWAYS respond in the user's spoken language - this is critical`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: message }
    ];

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        temperature: 0.7,
        max_tokens: 200,
      }),
    });

    console.log('📡 Groq Response Status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Groq Error Response:', errorText);
      throw new Error(`Groq API error (${response.status}): ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || 'I could not generate a response.';

    return NextResponse.json({
      content,
      usage: {
        inputTokens: data.usage?.prompt_tokens || 0,
        outputTokens: data.usage?.completion_tokens || 0,
      },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Failed to process request', details: errorMessage },
      { status: 500 }
    );
  }
}
