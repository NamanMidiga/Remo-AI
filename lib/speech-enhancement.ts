/**
 * Speech Enhancement Module
 * Uses local Whisper model to enhance accuracy of Web Speech API
 * Only called when user is done speaking for best accuracy
 */

export async function enhanceSpeechAccuracy(audioBlob: Blob): Promise<{
  text: string;
  confidence: number;
  isEnhanced: boolean;
}> {
  try {
    // Convert blob to base64
    const reader = new FileReader();
    const base64Promise = new Promise<string>((resolve, reject) => {
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]); // Remove data:audio/webm;base64, prefix
      };
      reader.onerror = reject;
    });

    reader.readAsDataURL(audioBlob);
    const base64Audio = await base64Promise;

    console.log('🎙️ Sending audio to local Whisper model for accuracy enhancement...');

    // Send to our local Whisper API
    const response = await fetch('/api/speech/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audio: base64Audio,
        language: 'en',
      }),
    });

    if (!response.ok) {
      console.warn('⚠️ Whisper enhancement failed:', response.statusText);
      return { text: '', confidence: 0, isEnhanced: false };
    }

    const result = await response.json();

    console.log(`✅ Whisper enhanced text: "${result.text}" (confidence: ${result.confidence || 'N/A'})`);

    return {
      text: result.text || '',
      confidence: result.confidence || 0,
      isEnhanced: true,
    };
  } catch (error) {
    console.error('❌ Speech enhancement error:', error);
    return { text: '', confidence: 0, isEnhanced: false };
  }
}

/**
 * Compare Web Speech API result with Whisper result
 * Returns the more accurate one
 */
export function selectBestTranscript(
  webSpeechText: string,
  whisperText: string,
  webSpeechConfidence: number = 0.85
): { text: string; source: 'web-speech' | 'whisper'; confidence: number } {
  // If Whisper text exists and is different, it might be more accurate
  if (whisperText && whisperText !== webSpeechText) {
    console.log(`🔄 Comparing:\n  Web Speech: "${webSpeechText}"\n  Whisper:    "${whisperText}"`);
    
    // If both are similar length, prefer Whisper for accents and dialects
    if (Math.abs(webSpeechText.length - whisperText.length) < 10) {
      return { text: whisperText, source: 'whisper', confidence: 0.95 };
    }
    
    // Otherwise use Web Speech (faster) with Whisper fallback
    return { text: webSpeechText, source: 'web-speech', confidence: webSpeechConfidence };
  }

  return { text: webSpeechText, source: 'web-speech', confidence: webSpeechConfidence };
}
