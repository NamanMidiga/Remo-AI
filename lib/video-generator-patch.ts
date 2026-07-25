// Patch to replace first 10 lines
import fs from 'fs';
import path from 'path';
import https from 'https';
import ffmpeg from 'fluent-ffmpeg';

// Use system ffmpeg (installed via Homebrew)
ffmpeg.setFfmpegPath('/opt/homebrew/bin/ffmpeg');
