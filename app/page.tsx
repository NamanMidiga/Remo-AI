'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import VoiceOrb from './components/VoiceOrb';
import SolarSystem from './components/SolarSystem';
import { useVoiceRecognition } from './components/hooks/useVoiceRecognition';
import { useVoiceLevel } from './components/hooks/useVoiceLevel';
import { useVoiceSynthesis } from './components/useVoiceSynthesis';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

export default function Home() {
  const {
    transcript,
    interimTranscript,
    isListening,
    startListening,
    stopListening,
    resetTranscript,
  } = useVoiceRecognition();

  const voiceLevel = useVoiceLevel();

  const { speak, isSpeaking } = useVoiceSynthesis();

  const [isProcessing, setIsProcessing] = useState(false);
  const [response, setResponse] = useState('');
  const [notification, setNotification] = useState('');
  const [conversationHistory, setConversationHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const previousListeningRef = useRef(false);

  const handleOrbClick = () => {
    if (isListening) {
      stopListening();
    } else {
      resetTranscript();
      setResponse('');
      startListening();
    }
  };

  const sendMessage = useCallback(async (message: string) => {
    const trimmedMessage = message.trim();
    
    if (!trimmedMessage) return;
    
    setIsProcessing(true);
    
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmedMessage,
          conversationHistory,
        }),
      });

      if (!res.ok) {
        throw new Error(`API error: ${res.status}`);
      }

      const data = await res.json();
      
      if (data.content) {
        // Extract user-facing response (before any command format)
        const fullResponse = data.content;
        // Remove everything after the first command marker (SPOTIFY_PLAY, WEATHER_GET, etc.)
        let userResponse = fullResponse.split(/\n(?=[A-Z_]+:)/)[0].trim();
        // Remove any bracket notations or command prefixes that slipped through
        userResponse = userResponse.replace(/\[.*?\]/g, ''); // Remove [brackets]
        userResponse = userResponse.replace(/\(.*?\)/g, ''); // Remove (parentheses)
        userResponse = userResponse.trim();
        
        setResponse(userResponse);
        speak(userResponse);
        
        setConversationHistory(prev => [
          ...prev,
          { role: 'user', content: trimmedMessage },
          { role: 'assistant', content: fullResponse },
        ]);

        // Handle Spotify commands - pass AI's response, not user input!
        if (fullResponse.includes('SPOTIFY_PLAY:')) {
          console.log('🎵 Playing track:', fullResponse);
          try {
            const spotifyRes = await fetch('/api/chat/spotify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'play', query: fullResponse }),
            });
            const spotifyData = await spotifyRes.json();
            
            if (spotifyData.success) {
              console.log('✅ Track playing:', spotifyData.message);
              setNotification(`🎵 ${spotifyData.message}`);
              setTimeout(() => setNotification(''), 4000);
            } else {
              console.error('❌ Spotify playback failed:', spotifyData.message);
              setNotification(`⚠️ ${spotifyData.message}`);
              setTimeout(() => setNotification(''), 5000);
              
              // If fallback URL available, log it
              if (spotifyData.spotifyUrl) {
                console.log('🔗 Fallback URL:', spotifyData.spotifyUrl);
              }
            }
          } catch (spotifyError) {
            console.error('❌ Spotify API error:', spotifyError);
            setNotification('❌ Spotify connection failed');
            setTimeout(() => setNotification(''), 4000);
          }
        } else if (fullResponse.includes('SPOTIFY_SEARCH:')) {
          console.log('🔍 Searching tracks:', fullResponse);
          try {
            const spotifyRes = await fetch('/api/chat/spotify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'search', query: fullResponse }),
            });
            const spotifyData = await spotifyRes.json();
            
            if (spotifyData.success) {
              console.log('✅ Search results:', spotifyData.message);
              setNotification(`🔍 ${spotifyData.message}`);
              setTimeout(() => setNotification(''), 4000);
            } else {
              setNotification(`⚠️ ${spotifyData.message}`);
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (spotifyError) {
            console.error('❌ Spotify search error:', spotifyError);
            setNotification('❌ Spotify search failed');
            setTimeout(() => setNotification(''), 4000);
          }
        } else if (fullResponse.includes('SPOTIFY_RECOMMEND:')) {
          console.log('🎶 Getting recommendations:', fullResponse);
          try {
            const spotifyRes = await fetch('/api/chat/spotify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'recommend', query: fullResponse }),
            });
            const spotifyData = await spotifyRes.json();
            
            if (spotifyData.success) {
              console.log('✅ Recommendations found:', spotifyData.message);
              setNotification(`🎶 ${spotifyData.message}`);
              setTimeout(() => setNotification(''), 4000);
            } else {
              setNotification(`⚠️ ${spotifyData.message}`);
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (spotifyError) {
            console.error('❌ Spotify recommendations error:', spotifyError);
            setNotification('❌ Spotify connection failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Email commands
        if (fullResponse.includes('EMAIL_SEND:')) {
          console.log('📧 Sending email:', fullResponse);
          try {
            // Parse EMAIL_SEND: recipient:"..." subject:"..." body:"..."
            const recipientMatch = fullResponse.match(/recipient:"([^"]+)"/);
            const subjectMatch = fullResponse.match(/subject:"([^"]+)"/);
            const bodyMatch = fullResponse.match(/body:"([^"]+)"/);

            if (recipientMatch && subjectMatch && bodyMatch) {
              const recipient = recipientMatch[1];
              const subject = subjectMatch[1];
              const body = bodyMatch[1];

              const emailRes = await fetch('/api/email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  recipient, 
                  subject, 
                  body 
                }),
              });
              
              const emailData = await emailRes.json();
              if (emailData.success) {
                console.log('✅ Email sent successfully:', emailData.recipient);
                setNotification(`✅ Email sent to ${emailData.recipient}`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to send email:', emailData.error);
                setNotification(`❌ ${emailData.error}`);
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse email details from response');
              setNotification('❌ Could not parse email details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (emailError) {
            console.error('❌ Email API error:', emailError);
            setNotification('❌ Failed to send email');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle YouTube commands
        if (fullResponse.includes('YOUTUBE_PLAY:')) {
          console.log('🎬 Opening YouTube:', fullResponse);
          try {
            const youtubeRes = await fetch('/api/youtube', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'play', query: fullResponse }),
            });

            const youtubeData = await youtubeRes.json();
            if (youtubeData.success) {
              console.log('✅ YouTube opened:', youtubeData.message);
              setNotification(`🎬 ${youtubeData.message}`);
              
              // Open YouTube with autoplay parameter - will auto-play the first video
              window.open(youtubeData.youtubeUrl, '_blank');
              
              setTimeout(() => setNotification(''), 4000);
            } else {
              console.error('❌ YouTube action failed:', youtubeData.message);
              setNotification(`⚠️ ${youtubeData.message}`);
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (youtubeError) {
            console.error('❌ YouTube API error:', youtubeError);
            setNotification('❌ YouTube action failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Weather commands
        if (fullResponse.includes('WEATHER_GET:')) {
          console.log('🌤️ Getting weather:', fullResponse);
          try {
            const locationMatch = fullResponse.match(/location:"([^"]+)"/);
            const location = locationMatch ? locationMatch[1] : 'New York';

            const weatherRes = await fetch('/api/weather', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ location }),
            });

            const weatherData = await weatherRes.json();
            if (weatherData.success) {
              console.log('✅ Weather fetched:', weatherData.data);
              setNotification(`🌤️ Weather for ${weatherData.data.location}: ${weatherData.data.temperature}°F, ${weatherData.data.condition}`);
              setTimeout(() => setNotification(''), 5000);
            } else {
              console.error('❌ Failed to get weather:', weatherData.error);
              setNotification(`❌ Could not get weather: ${weatherData.error}`);
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (weatherError) {
            console.error('❌ Weather API error:', weatherError);
            setNotification('❌ Failed to get weather');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Translation commands
        if (fullResponse.includes('TRANSLATE_TEXT:')) {
          console.log('🌐 Translating text:', fullResponse);
          try {
            const sourceLangMatch = fullResponse.match(/sourceLang:"([^"]+)"/);
            const targetLangMatch = fullResponse.match(/targetLang:"([^"]+)"/);
            const textMatch = fullResponse.match(/text:"([^"]+)"/);

            console.log('🔍 Parsed values:', { sourceLangMatch: sourceLangMatch?.[1], targetLangMatch: targetLangMatch?.[1], textMatch: textMatch?.[1] });

            if (sourceLangMatch && targetLangMatch && textMatch) {
              const sourceLang = sourceLangMatch[1];
              const targetLang = targetLangMatch[1];
              const textToTranslate = textMatch[1];

              console.log(`📤 Calling translation API: ${textToTranslate} (${sourceLang} → ${targetLang})`);

              const translateRes = await fetch('/api/translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  text: textToTranslate,
                  sourceLang,
                  targetLang
                }),
              });

              console.log('📨 Translation response status:', translateRes.status);

              const translateData = await translateRes.json();
              console.log('📋 Translation data:', translateData);

              if (translateData.success && translateData.translatedText) {
                console.log('✅ Translation complete:', translateData.translatedText);
                setNotification(`🌐 Translated: ${translateData.translatedText}`);
                setTimeout(() => setNotification(''), 5000);
              } else {
                const errorMsg = translateData.error || translateData.message || 'Unknown error';
                console.error('❌ Failed to translate:', errorMsg, translateData);
                setNotification(`❌ ${errorMsg}`);
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse translation details from response');
              console.error('Full response:', fullResponse);
              console.error('Pattern matches:', { sourceLangMatch, targetLangMatch, textMatch });
              setNotification('❌ Could not parse translation details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (translateError) {
            console.error('❌ Translation API error:', translateError);
            setNotification(`❌ ${translateError instanceof Error ? translateError.message : 'Translation failed'}`);
            setTimeout(() => setNotification(''), 4000);
          }
        }
      }
    } catch (error) {
      console.error('Error:', error);
      const errorMsg = 'Sorry, I could not connect.';
      setResponse(errorMsg);
      speak(errorMsg);
    } finally {
      setIsProcessing(false);
      setTimeout(() => {
        resetTranscript();
      }, 1000);
    }
  }, [conversationHistory, speak, resetTranscript]);

  // Detect when listening stops
  useEffect(() => {
    if (previousListeningRef.current === true && isListening === false) {
      console.log('🛑 Listening STOPPED. Transcript:', transcript);
      
      setTimeout(() => {
        if (transcript.trim()) {
          console.log('📤 Sending message:', transcript);
          sendMessage(transcript);
        } else {
          console.log('⚠️ No transcript to send');
        }
      }, 300);
    }
    
    if (isListening) {
      console.log('🎤 Listening STARTED');
    }
    
    previousListeningRef.current = isListening;
  }, [isListening, transcript, sendMessage]);

  return (
    <main className="min-h-screen w-full bg-black flex flex-col items-center justify-between p-8 relative overflow-hidden">
      
      {/* Top Bar - Brand + Settings */}
      <div className="w-full flex justify-between items-center pt-8 mb-16">
        {/* Spacer for alignment */}
        <div className="w-12" />

        <motion.div 
          className="flex-1 flex justify-center flex-col items-center gap-2"
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        >
          {/* Modern Stylish Logo */}
          <div className="relative px-8 select-none">
            {/* Glowing background effect */}
            <div className="absolute inset-0 blur-2xl opacity-40 rounded-lg" style={{
              background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.3) 0%, transparent 70%)',
            }} />
            
            <div className="relative">
              <h1
                className="text-7xl lg:text-8xl font-black tracking-tighter text-white uppercase leading-none"
                style={{
                  fontFamily: '"Montserrat", "Arial", sans-serif',
                  letterSpacing: '-0.02em',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f0f0f0 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 20px 25px rgba(0, 0, 0, 0.8)) drop-shadow(0 0 40px rgba(255, 255, 255, 0.2))',
                  textShadow: '0 0 80px rgba(255, 255, 255, 0.1)',
                }}
              >
                Remo AI
              </h1>
              
              {/* Enhanced underline accent with glow */}
              <div className="flex justify-center mt-3 gap-2">
                <div className="h-1 w-20 rounded-full bg-gradient-to-r from-transparent via-white to-transparent shadow-lg shadow-white/50" style={{
                  filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.6))',
                }} />
              </div>
              
              {/* Decorative accent */}
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-white rounded-full opacity-60 shadow-lg shadow-white/50" style={{
                filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.8))',
              }} />
            </div>
          </div>
        </motion.div>
        
        {/* Spacer for alignment */}
        <div className="w-12" />
      </div>

      {/* Center - Voice Orb with Solar System Background */}
      <SolarSystem showRings={true}>
        <VoiceOrb
          isListening={isListening}
          isProcessing={isProcessing || isSpeaking}
          transcript={interimTranscript || transcript}
          voiceLevel={voiceLevel}
          onOrbClick={handleOrbClick}
        />
      </SolarSystem>

      {/* Bottom Section - User Request + AI Response */}
      <div className="w-full flex flex-col items-center gap-12 pb-8">
        {/* User Request Text - Listening Feedback */}
        <AnimatePresence mode="wait">
          {(transcript || interimTranscript) && isListening && (
            <motion.div
              key="transcript"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="text-center max-w-2xl px-4"
            >
              <p className="text-white/60 text-sm md:text-base font-light tracking-wide">
                {interimTranscript && <span className="text-white/40">{interimTranscript}</span>}
                {transcript && !interimTranscript && <span className="text-white/70">{transcript}</span>}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* AI Response Text - Bottom Section */}
        <div className="w-full max-w-3xl pb-8">
          <AnimatePresence mode="wait">
            {response && !isProcessing && !isListening && (
              <motion.div
                key={response}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="text-center"
              >
                <p className="text-white/80 text-lg md:text-xl leading-relaxed font-light tracking-wide">
                  {response}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Notification Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-8 right-8 bg-white/10 border border-white/20 text-white px-4 py-3 rounded-lg backdrop-blur-sm"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle gradient overlays for depth */}
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-black via-black/50 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none" />
      
    </main>
  );
}
