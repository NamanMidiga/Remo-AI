// Replace with your actual Client ID from Spotify Dashboard
const CLIENT_ID = '1c2d4e22d0eb45fb9445e73c2e86cf09';

const REDIRECT_URI = 'http://127.0.0.1:3000/api/spotify/callback';
const SCOPES = 'user-read-playback-state user-modify-playback-state user-read-currently-playing';

const authUrl = `https://accounts.spotify.com/authorize?client_id=${CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=${encodeURIComponent(SCOPES)}`;

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📋 STEP 1: COPY THIS URL');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
console.log(authUrl);
console.log('\n📍 STEP 2: PASTE IN BROWSER AND PRESS ENTER\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
