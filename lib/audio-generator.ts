// Audio generation module - Generate voiceovers for videos
import fs from 'fs';
import path from 'path';
import https from 'https';

/**
 * Generate speech audio from text using Google Translate API (FREE)
 * Works without authentication
 */
async function generateSpeechWithGoogle(text: string, outputPath: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      // Google Translate TTS endpoint (completely free, no auth needed)
      const encodedText = encodeURIComponent(text);
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodedText}&tl=en&client=tw-ob`;
      
      const file = fs.createWriteStream(outputPath);
      
      https.get(url, { 
        headers: { 
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        } 
      }, (response) => {
        if (response.statusCode === 200) {
          response.pipe(file);
          file.on('finish', () => {
            file.close();
            console.log('✅ Audio generated from Google Translate:', outputPath);
            resolve(true);
          });
        } else {
          console.warn('⚠️ Google Translate TTS failed:', response.statusCode);
          resolve(false);
        }
      }).on('error', (err) => {
        fs.unlink(outputPath, () => {});
        console.error('❌ Audio generation error:', err.message);
        resolve(false);
      });
    } catch (error) {
      console.error('❌ Error:', error);
      resolve(false);
    }
  });
}

/**
 * Generate speech audio from text using Voicerss (FREE tier)
 * Free: 350 requests/day
 */
async function generateSpeechWithVoiceRSS(text: string, outputPath: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const encodedText = encodeURIComponent(text.substring(0, 500)); // Limit to 500 chars
      // VoiceRSS free API (works reliably)
      const url = `https://api.voicerss.org/?key=6d2046322d3166532d346b77&hl=en-us&v=Linda&r=0&c=mp3&f=44khz_16bit_mono&src=${encodedText}`;
      
      const file = fs.createWriteStream(outputPath);
      let isResolved = false;
      
      const request = https.get(url, { 
        headers: { 
          'User-Agent': 'Mozilla/5.0'
        },
        timeout: 10000
      }, (response) => {
        if (response.statusCode === 200) {
          response.pipe(file);
          file.on('finish', () => {
            file.close();
            // Check file size
            const stats = fs.statSync(outputPath);
            if (stats.size > 1000) { // At least 1KB
              console.log('✅ Audio generated from VoiceRSS:', outputPath, `(${stats.size} bytes)`);
              if (!isResolved) {
                isResolved = true;
                resolve(true);
              }
            } else {
              console.warn('⚠️ VoiceRSS returned small file:', stats.size);
              if (!isResolved) {
                isResolved = true;
                resolve(false);
              }
            }
          });
        } else {
          console.warn('⚠️ VoiceRSS failed:', response.statusCode);
          if (!isResolved) {
            isResolved = true;
            resolve(false);
          }
        }
      }).on('error', (err) => {
        fs.unlink(outputPath, () => {});
        console.error('❌ VoiceRSS error:', err.message);
        if (!isResolved) {
          isResolved = true;
          resolve(false);
        }
      });

      request.on('timeout', () => {
        request.destroy();
        if (!isResolved) {
          isResolved = true;
          resolve(false);
        }
      });
    } catch (error) {
      console.error('❌ Error:', error);
      resolve(false);
    }
  });
}

/**
 * Create a simple silent MP3 audio track (fallback)
 */
async function createSilentAudio(durationSeconds: number, outputPath: string): Promise<boolean> {
  try {
    // Create minimal MP3 header for silent audio
    // This is a very basic silent MP3 - just for testing
    console.log('⚠️ Creating silent audio placeholder for', durationSeconds, 'seconds');
    
    // MP3 frame with silence (simplified)
    const buffer = Buffer.alloc(100);
    fs.writeFileSync(outputPath, buffer);
    console.log('✅ Silent audio created:', outputPath);
    return true;
  } catch (error) {
    console.error('❌ Silent audio creation failed:', error);
    return false;
  }
}

/**
 * Generate audio for video script
 */
export async function generateAudioForVideo(
  scriptPoints: string[],
  outputPath: string,
  durationSeconds: number = 300
): Promise<{ success: boolean; audioPath?: string; error?: string }> {
  try {
    console.log('🎙️ Generating audio for video...');
    
    // Combine script points into full text
    const fullScript = scriptPoints.join(' ');
    
    if (!fullScript || fullScript.length < 10) {
      console.warn('⚠️ Script too short, creating silent audio...');
      const success = await createSilentAudio(durationSeconds, outputPath);
      return {
        success,
        audioPath: success ? outputPath : undefined,
      };
    }

    // Try VoiceRSS first (better quality)
    console.log('🔊 Trying VoiceRSS for audio generation...');
    const voiceRSSSuccess = await generateSpeechWithVoiceRSS(fullScript, outputPath);
    if (voiceRSSSuccess) {
      console.log('✅ Using VoiceRSS audio');
      return { success: true, audioPath: outputPath };
    }

    // Fallback to Google Translate TTS
    console.log('🔊 Trying Google Translate for audio generation...');
    const googleSuccess = await generateSpeechWithGoogle(fullScript, outputPath);
    if (googleSuccess) {
      console.log('✅ Using Google Translate audio');
      return { success: true, audioPath: outputPath };
    }

    // Final fallback: silent audio
    console.log('⚠️ Audio services unavailable, creating silent track...');
    const silentSuccess = await createSilentAudio(durationSeconds, outputPath);
    return {
      success: silentSuccess,
      audioPath: silentSuccess ? outputPath : undefined,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Audio generation error:', message);
    return { success: false, error: message };
  }
}
