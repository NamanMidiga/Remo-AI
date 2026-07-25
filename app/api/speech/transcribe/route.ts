import { NextRequest, NextResponse } from 'next/server';
import { transcribeAudio, detectLanguage, initializeSpeechRecognizer, getModelInfo } from '@/lib/speech-recognizer';

export const runtime = 'nodejs';
export const maxDuration = 60; // Allow up to 60 seconds for processing

/**
 * POST /api/speech/transcribe
 * Transcribe audio to text
 *
 * Request body:
 * - audio: Base64 encoded audio data or binary
 * - language?: Language code (e.g., 'en', 'es', 'fr')
 * - autoDetectLanguage?: boolean (default: true)
 *
 * Response:
 * - text: Transcribed text
 * - language: Detected/specified language
 * - duration: Processing time in ms
 * - confidence: Confidence score (0-1)
 */
export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';

    let audioBuffer: Buffer;
    let language: string | undefined;

    // Handle different request formats
    if (contentType.includes('application/json')) {
      // JSON with base64 audio
      const body = await request.json();
      audioBuffer = Buffer.from(body.audio, 'base64');
      language = body.language;
    } else if (contentType.includes('application/octet-stream')) {
      // Binary audio directly
      const arrayBuffer = await request.arrayBuffer();
      audioBuffer = Buffer.from(arrayBuffer);
    } else if (contentType.includes('multipart/form-data')) {
      // Form data with audio file
      const formData = await request.formData();
      const audioFile = formData.get('audio') as File;
      const formLanguage = formData.get('language') as string;

      if (!audioFile) {
        return NextResponse.json(
          { error: 'No audio file provided' },
          { status: 400 }
        );
      }

      const arrayBuffer = await audioFile.arrayBuffer();
      audioBuffer = Buffer.from(arrayBuffer);
      language = formLanguage;
    } else {
      return NextResponse.json(
        { error: 'Unsupported content type. Use JSON, binary, or multipart/form-data' },
        { status: 400 }
      );
    }

    if (!audioBuffer || audioBuffer.length === 0) {
      return NextResponse.json(
        { error: 'Empty audio data' },
        { status: 400 }
      );
    }

    console.log(`🎙️ Received audio: ${audioBuffer.length} bytes`);

    // Initialize model on first request
    await initializeSpeechRecognizer();

    // Auto-detect language if not provided
    if (!language) {
      language = await detectLanguage(audioBuffer);
    }

    // Transcribe audio
    const result = await transcribeAudio(audioBuffer, { language });

    return NextResponse.json(
      {
        success: true,
        text: result.text,
        language: result.language,
        duration: result.duration,
        confidence: result.confidence,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('❌ Speech transcription API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Transcription failed',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/speech/transcribe
 * Get model information and supported languages
 */
export async function GET() {
  try {
    const info = getModelInfo();
    return NextResponse.json({
      success: true,
      model: info.model,
      size: info.size,
      supportedLanguages: info.supportedLanguages,
      features: info.features,
      accuracy: info.accuracy,
    });
  } catch (error) {
    console.error('❌ Failed to get model info:', error);
    return NextResponse.json(
      { error: 'Failed to get model information' },
      { status: 500 }
    );
  }
}
