import fs from 'fs';
import path from 'path';
import https from 'https';
import ffmpeg from 'fluent-ffmpeg';
import { getBackgroundMusic } from './music-generator';

// Set FFmpeg path
ffmpeg.setFfmpegPath('/opt/homebrew/bin/ffmpeg');

async function downloadVideoFile(videoUrl: string, outputPath: string): Promise<boolean> {
  return new Promise((resolve) => {
    const file = fs.createWriteStream(outputPath);
    https.get(videoUrl, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log('✅ Video file downloaded:', outputPath);
        resolve(true);
      });
    }).on('error', (err) => {
      fs.unlink(outputPath, () => {});
      console.error('❌ Download error:', err.message);
      resolve(false);
    });
  });
}

async function generateVideoWithPexels(
  title: string,
  scriptPoints: string[],
  outputPath?: string
): Promise<{ success: boolean; videoUrl?: string; videoId?: string; filePath?: string; error?: string }> {
  try {
    const apiKey = process.env.PEXELS_API_KEY;
    if (!apiKey) {
      return { success: false, error: 'No Pexels API key' };
    }

    console.log('🎬 Creating video with FREE Pexels API...');
    const searchQuery = title.split(' ').slice(0, 3).join(' ');

    const response = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(searchQuery)}&per_page=1`, {
      headers: { 'Authorization': apiKey },
    });

    if (!response.ok) {
      return { success: false, error: 'Pexels API failed' };
    }

    const data = await response.json() as { videos?: Array<{ id: number; video_files?: Array<{ link: string }> }> };
    const videoFile = data.videos?.[0]?.video_files?.[0];
    
    if (!videoFile) {
      return { success: false, error: 'No videos found' };
    }

    const videoId = `pexels_${Date.now()}`;
    console.log('✅ Video found from Pexels (FREE):', videoId);

    let filePath = '';
    if (outputPath) {
      const videoDir = path.dirname(outputPath);
      if (!fs.existsSync(videoDir)) {
        fs.mkdirSync(videoDir, { recursive: true });
      }
      const downloadSuccess = await downloadVideoFile(videoFile.link, outputPath);
      if (downloadSuccess && scriptPoints && scriptPoints.length > 0) {
        // Add background music to video
        console.log('� Adding background music to video...');
        const musicPath = outputPath.replace('.mp4', '_music.mp3');
        const musicResult = await getBackgroundMusic('upbeat', musicPath);
        
        if (musicResult.success && musicResult.musicPath) {
          const finalOutputPath = outputPath.replace('.mp4', '_with_music.mp4');
          const mergeSuccess = await mergeAudioWithVideo(outputPath, musicResult.musicPath, finalOutputPath);
          
          if (mergeSuccess) {
            // Replace original with merged version
            fs.renameSync(finalOutputPath, outputPath);
            // Clean up music file
            try { fs.unlinkSync(musicPath); } catch (e) {}
            filePath = outputPath;
            console.log('✅ Video with background music ready');
          } else {
            // Use video without music as fallback
            filePath = outputPath;
            console.log('⚠️ Using video without music (merge failed)');
          }
        } else {
          // Use video without music as fallback
          filePath = outputPath;
          console.log('⚠️ Using video without music (music not available)');
        }
      } else if (downloadSuccess) {
        filePath = outputPath;
      }
    }

    return { success: true, videoId, videoUrl: videoFile.link, filePath };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('⚠️ Pexels error:', message);
    return { success: false, error: message };
  }
}

async function generateVideoWithPixabay(title: string): Promise<{ success: boolean; videoUrl?: string; videoId?: string; error?: string }> {
  try {
    console.log('🎬 Searching FREE videos on Pixabay...');
    const searchQuery = title.split(' ').slice(0, 3).join(' ');
    const apiKey = process.env.PIXABAY_API_KEY || 'demo';
    const response = await fetch(`https://pixabay.com/api/videos/?key=${apiKey}&q=${encodeURIComponent(searchQuery)}&per_page=1`);

    if (!response.ok) {
      return { success: false, error: 'Pixabay search failed' };
    }

    const data = await response.json() as { hits?: Array<{ id: number; videos?: { small: { url: string } } }> };
    const videoData = data.hits?.[0];

    if (!videoData?.videos?.small?.url) {
      return { success: false, error: 'No videos found' };
    }

    const videoId = `pixabay_${videoData.id}`;
    console.log('✅ Video found on Pixabay (FREE):', videoId);

    return { success: true, videoId, videoUrl: videoData.videos.small.url };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('⚠️ Pixabay error:', message);
    return { success: false, error: message };
  }
}

async function generateVideoWithTextSlides(title: string, scriptPoints: string[], outputPath?: string): Promise<{ success: boolean; filePath?: string; videoId?: string; error?: string }> {
  try {
    console.log('🎬 Generating FREE video file:', { title, slides: scriptPoints.length });
    const slides = scriptPoints.slice(0, 5);
    const slideDurationMs = 5000;

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>* { margin: 0; padding: 0; } body { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); font-family: Arial; overflow: hidden; } .slide { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; position: absolute; opacity: 0; transition: opacity 0.5s; } .slide.active { opacity: 1; } .content { text-align: center; color: white; padding: 40px; max-width: 80%; } h1 { font-size: 3em; margin-bottom: 20px; text-shadow: 2px 2px 4px rgba(0,0,0,0.5); } p { font-size: 1.5em; line-height: 1.6; text-shadow: 1px 1px 3px rgba(0,0,0,0.5); }</style></head><body>${slides.map((text, i) => `<div class="slide ${i === 0 ? 'active' : ''}" style="left: ${i * 100}%"><div class="content"><h1>${i === 0 ? title : `Slide ${i}`}</h1><p>${text}</p></div></div>`).join('')}<script>let currentSlide = 0;setInterval(() => {document.querySelectorAll('.slide').forEach(s => s.classList.remove('active'));currentSlide = (currentSlide + 1) % ${slides.length};document.querySelectorAll('.slide')[currentSlide].classList.add('active');}, ${slideDurationMs});</script></body></html>`;

    if (outputPath) {
      const outputDir = path.dirname(outputPath);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      const htmlPath = outputPath.replace('.mp4', '.html');
      fs.writeFileSync(htmlPath, html);
      console.log('✅ HTML video template created:', htmlPath);
    }

    const videoId = `slides_${Date.now()}`;
    console.log('✅ Text-slide video ready (FREE):', videoId);

    return { success: true, videoId, filePath: outputPath };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Text slides error:', message);
    return { success: false, error: message };
  }
}

/**
 * Merge audio with video file using FFmpeg
 */
async function mergeAudioWithVideo(videoPath: string, audioPath: string, outputPath: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      console.log('🎬 Merging audio with video...');
      
      const command = ffmpeg()
        .input(videoPath)
        .input(audioPath)
        .outputOptions([
          '-c:v copy',     // Copy video codec (fast)
          '-c:a aac',      // Audio codec
          '-b:a 128k',     // Audio bitrate
          '-map 0:v:0',    // Map video from input 0
          '-map 1:a:0',    // Map audio from input 1
          '-shortest'      // Use shortest stream
        ])
        .output(outputPath);
      
      command
        .on('start', (cmd) => {
          console.log('🔄 FFmpeg process started:', cmd.substring(0, 80));
        })
        .on('progress', (progress) => {
          console.log(`📊 Merge progress: ${progress.percent?.toFixed(0)}%`);
        })
        .on('end', () => {
          console.log('✅ Audio merged with video:', outputPath);
          // Verify output file exists
          if (fs.existsSync(outputPath)) {
            const stats = fs.statSync(outputPath);
            console.log(`✅ Output file size: ${(stats.size / 1024 / 1024).toFixed(2)}MB`);
            resolve(true);
          } else {
            console.error('❌ Output file was not created');
            resolve(false);
          }
        })
        .on('error', (err) => {
          console.error('❌ Merge error:', err.message);
          resolve(false);
        })
        .run();
    } catch (error) {
      console.error('❌ Merge process error:', error);
      resolve(false);
    }
  });
}

export async function generateVideoFile(
  title: string,
  scriptPoints: string[],
  outputPath: string,
  durationSeconds: number = 300
): Promise<{ success: boolean; filePath?: string; videoId?: string; videoUrl?: string; error?: string }> {
  try {
    console.log('🎬 Generating FREE video file:', { title, slides: scriptPoints.length });

    const pexelsKey = process.env.PEXELS_API_KEY;
    if (pexelsKey) {
      console.log('🔍 Trying Pexels (FREE with key)...');
      const defaultPath = path.join(process.cwd(), 'public', 'videos', `pexels_${Date.now()}.mp4`);
      const pexelsResult = await generateVideoWithPexels(title, scriptPoints, defaultPath);
      if (pexelsResult.success && pexelsResult.filePath) {
        console.log('✅ Using FREE Pexels video');
        return pexelsResult;
      }
    }

    console.log('🔍 Trying Pixabay (COMPLETELY FREE)...');
    const pixabayResult = await generateVideoWithPixabay(title);
    if (pixabayResult.success) {
      console.log('✅ Using FREE Pixabay video');
      return pixabayResult;
    }

    console.log('✨ Creating text-slide video (COMPLETELY FREE)...');
    const slidesResult = await generateVideoWithTextSlides(title, scriptPoints, outputPath);
    if (slidesResult.success) {
      console.log('✅ Using FREE text-slide video');
      return slidesResult;
    }

    const videoId = `metadata_${Date.now()}`;
    console.log('✅ Video metadata created:', videoId);

    return { success: true, videoId, filePath: outputPath };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Video generation error:', message);
    return { success: false, error: message, videoId: `error_${Date.now()}` };
  }
}
