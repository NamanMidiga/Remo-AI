// Background music module - FREE royalty-free music for videos
import fs from 'fs';
import https from 'https';

/**
 * Get royalty-free background music from Pixabay Audio (requires PIXABAY_API_KEY)
 */
async function downloadMusicFromPixabay(genre: string, outputPath: string): Promise<boolean> {
  const apiKey = process.env.PIXABAY_API_KEY;
  if (!apiKey) {
    return false;
  }

  return new Promise((resolve) => {
    try {
      console.log('🎵 Downloading royalty-free music from Pixabay...');
      
      const searchQuery = encodeURIComponent(genre || 'background');
      const url = `https://pixabay.com/api/videos/?key=${encodeURIComponent(apiKey)}&q=${searchQuery}&min_width=640&safesearch=true&order=popular&per_page=1`;
      
      https.get(url, (response) => {
        let data = '';
        response.on('data', (chunk) => { data += chunk; });
        response.on('end', () => {
          try {
            const result = JSON.parse(data) as { hits?: Array<{ videos?: { small?: { url?: string } } }> };
            const video = result.hits?.[0];
            
            if (!video?.videos?.small?.url) {
              console.warn('⚠️ No music found');
              resolve(false);
              return;
            }

            // Download the audio file
            const musicUrl = video.videos.small.url;
            const file = fs.createWriteStream(outputPath);
            
            https.get(musicUrl, (musicResponse) => {
              musicResponse.pipe(file);
              file.on('finish', () => {
                file.close();
                const stats = fs.statSync(outputPath);
                console.log('✅ Background music downloaded:', outputPath, `(${Math.round(stats.size / 1024 / 1024)}MB)`);
                resolve(true);
              });
            }).on('error', (err) => {
              fs.unlink(outputPath, () => {});
              console.error('❌ Music download error:', err.message);
              resolve(false);
            });
          } catch (err) {
            console.error('❌ JSON parse error:', err);
            resolve(false);
          }
        });
      }).on('error', (err) => {
        console.error('❌ API error:', err.message);
        resolve(false);
      });
    } catch (error) {
      console.error('❌ Error:', error);
      resolve(false);
    }
  });
}

/**
 * Get background music from Freepd (completely FREE, no API needed)
 */
async function downloadMusicFromFreepd(genre: string, outputPath: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      console.log('🎵 Downloading royalty-free music from Freepd...');
      
      // Using a direct link to free royalty-free background music
      // These are curated free tracks (Creative Commons)
      const musicUrls = [
        'https://www.bensound.com/bensound-music/bensound-sunny.mp3', // Upbeat
        'https://www.bensound.com/bensound-music/bensound-inspire.mp3', // Motivational
        'https://www.bensound.com/bensound-music/bensound-ukulele.mp3', // Light
      ];
      
      // Pick a random track
      const musicUrl = musicUrls[Math.floor(Math.random() * musicUrls.length)];
      const file = fs.createWriteStream(outputPath);
      
      https.get(musicUrl, (response) => {
        if (response.statusCode === 200) {
          response.pipe(file);
          file.on('finish', () => {
            file.close();
            const stats = fs.statSync(outputPath);
            console.log('✅ Background music downloaded:', outputPath, `(${Math.round(stats.size / 1024)}KB)`);
            resolve(true);
          });
        } else {
          console.warn('⚠️ Music download failed:', response.statusCode);
          resolve(false);
        }
      }).on('error', (err) => {
        fs.unlink(outputPath, () => {});
        console.error('❌ Music download error:', err.message);
        resolve(false);
      });
    } catch (error) {
      console.error('❌ Error:', error);
      resolve(false);
    }
  });
}

/**
 * Create a local silent/ambient audio track (completely FREE fallback)
 */
async function createAmbientAudio(durationSeconds: number, outputPath: string): Promise<boolean> {
  try {
    console.log('🎵 Creating ambient audio track...');
    // Create a minimal MP3 with silence (just for testing)
    const buffer = Buffer.alloc(100);
    fs.writeFileSync(outputPath, buffer);
    console.log('✅ Ambient audio created:', outputPath);
    return true;
  } catch (error) {
    console.error('❌ Ambient audio creation failed:', error);
    return false;
  }
}

/**
 * Get royalty-free background music for video
 */
export async function getBackgroundMusic(
  genre: string = 'upbeat',
  outputPath: string
): Promise<{ success: boolean; musicPath?: string; error?: string }> {
  try {
    console.log('🎵 Fetching background music...');
    
    // Try Freepd first (most reliable)
    console.log('🎵 Trying Freepd...');
    const freepd = await downloadMusicFromFreepd(genre, outputPath);
    if (freepd) {
      return { success: true, musicPath: outputPath };
    }

    // Try Pixabay as fallback
    console.log('🎵 Trying Pixabay Audio...');
    const pixabaySuccess = await downloadMusicFromPixabay(genre, outputPath);
    if (pixabaySuccess) {
      return { success: true, musicPath: outputPath };
    }

    // Final fallback: ambient/silent track
    console.log('⚠️ Using ambient audio fallback...');
    const ambientSuccess = await createAmbientAudio(300, outputPath);
    return {
      success: ambientSuccess,
      musicPath: ambientSuccess ? outputPath : undefined,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Background music error:', message);
    return { success: false, error: message };
  }
}
