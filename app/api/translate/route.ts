import { NextRequest, NextResponse } from 'next/server';

// Map our language codes to MyMemory's language codes
const LANGUAGE_MAP: { [key: string]: string } = {
  'en': 'en-US',
  'hi': 'hi',
  'te': 'te',
  'ta': 'ta',
  'gu': 'gu',
};

export async function POST(request: NextRequest) {
  try {
    const { text, sourceLang, targetLang } = await request.json();

    console.log(`📝 Translation request: "${text}" from ${sourceLang} to ${targetLang}`);

    if (!text || !sourceLang || !targetLang) {
      console.error('❌ Missing parameters');
      return NextResponse.json(
        { success: false, error: 'Text, sourceLang, and targetLang are required' },
        { status: 400 }
      );
    }

    // Map language codes
    const source = LANGUAGE_MAP[sourceLang] || sourceLang;
    const target = LANGUAGE_MAP[targetLang] || targetLang;

    console.log(`🔄 Using language codes: ${source} → ${target}`);

    // Use a free translation API (MyMemory Translation API - no key needed)
    const encodedText = encodeURIComponent(text);
    const translationUrl = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${source}|${target}`;

    console.log(`🌐 Calling: ${translationUrl}`);

    const response = await fetch(translationUrl);
    const data = await response.json();

    console.log(`📋 MyMemory Response Status:`, data.responseStatus);

    if (data.responseStatus === 200) {
      const translatedText = data.responseData?.translatedText;
      if (!translatedText) {
        console.error('❌ No translation text in response:', data);
        return NextResponse.json(
          { success: false, error: 'Translation returned empty result' },
          { status: 400 }
        );
      }

      console.log(`✅ Translation successful: "${translatedText}"`);
      return NextResponse.json({
        success: true,
        translatedText,
        sourceLang,
        targetLang,
      });
    } else if (data.responseStatus === 429) {
      console.error('❌ Rate limited');
      return NextResponse.json(
        { 
          success: false, 
          error: 'Translation service rate limited. Please try again in a moment.',
          message: 'Rate limited'
        },
        { status: 429 }
      );
    } else {
      console.error('❌ Translation failed:', data);
      return NextResponse.json(
        { 
          success: false, 
          error: 'Translation service error',
          message: `Status: ${data.responseStatus}, Details: ${JSON.stringify(data)}`,
          details: data
        },
        { status: 400 }
      );
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Translation API error:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to translate', 
        details: errorMessage,
        message: errorMessage
      },
      { status: 500 }
    );
  }
}
