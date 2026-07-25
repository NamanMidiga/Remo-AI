'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import VoiceOrb from './components/VoiceOrb';
// import SolarSystem from './components/SolarSystem'; // Removed from UI
import { useVoiceRecognition } from './components/hooks/useVoiceRecognition';
import { useVoiceLevel } from './components/hooks/useVoiceLevel';
import { useVoiceSynthesis } from './components/useVoiceSynthesis';
import { useClapDetection } from './components/hooks/useClapDetection';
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

  // Clap detection callback - always on, auto-starts listening
  const handleClapDetected = useCallback(() => {
    if (!isListening && !isProcessing) {
      resetTranscript();
      setResponse('');
      startListening();
      setNotification('👏👏 Double clap! Listening...');
      setTimeout(() => setNotification(''), 2000);
    }
  }, [isListening, isProcessing, resetTranscript, startListening]);

  // Clap detection - always on (no manual toggle needed)
  const { isActive: isClapActive } = useClapDetection(handleClapDetected, isListening);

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
                
                // ACTIVE LISTENER: Check for implicit scheduling intent
                try {
                  const scheduleRes = await fetch('/api/calendar', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                      action: 'implicit-schedule',
                      messageText: body,
                      recipientName: recipient.split('@')[0], // Use email prefix as name
                      messageType: 'email'
                    }),
                  });
                  
                  const scheduleData = await scheduleRes.json();
                  if (scheduleData.schedulingDetected && scheduleData.eventCreated) {
                    console.log('📅 Implicit scheduling detected and event created');
                    setNotification(`✅ Email sent to ${emailData.recipient}. ${scheduleData.message}`);
                  } else {
                    setNotification(`✅ Email sent to ${emailData.recipient}`);
                  }
                } catch (scheduleError) {
                  console.log('📅 Implicit scheduling check failed (non-critical):', scheduleError);
                  setNotification(`✅ Email sent to ${emailData.recipient}`);
                }
                
                setTimeout(() => setNotification(''), 5000);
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
            setNotification('❌ Email sending failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle WhatsApp commands
        if (fullResponse.includes('WHATSAPP_SEND:')) {
          console.log('💬 Sending WhatsApp message:', fullResponse);
          try {
            // Parse WHATSAPP_SEND: recipient:"..." message:"..."
            const recipientMatch = fullResponse.match(/recipient:"([^"]+)"/);
            const messageMatch = fullResponse.match(/message:"([^"]+)"/);

            if (recipientMatch && messageMatch) {
              const recipient = recipientMatch[1]; // Can be name or phone number
              const message = messageMatch[1];

              const whatsappRes = await fetch('/api/whatsapp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'send',
                  phoneNumber: recipient, // API accepts name or number
                  message 
                }),
              });
              
              const whatsappData = await whatsappRes.json();
              if (whatsappData.success) {
                const displayName = whatsappData.contactName || recipient;
                console.log('✅ WhatsApp message sent successfully');
                
                // ACTIVE LISTENER: Check for implicit scheduling intent
                try {
                  const scheduleRes = await fetch('/api/calendar', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                      action: 'implicit-schedule',
                      messageText: message,
                      recipientName: displayName,
                      messageType: 'whatsapp'
                    }),
                  });
                  
                  const scheduleData = await scheduleRes.json();
                  if (scheduleData.schedulingDetected && scheduleData.eventCreated) {
                    console.log('📅 Implicit scheduling detected and event created');
                    setNotification(`✅ WhatsApp sent to ${displayName}. ${scheduleData.message}`);
                  } else {
                    setNotification(`✅ WhatsApp sent to ${displayName}`);
                  }
                } catch (scheduleError) {
                  console.log('📅 Implicit scheduling check failed (non-critical):', scheduleError);
                  setNotification(`✅ WhatsApp sent to ${displayName}`);
                }
                
                setTimeout(() => setNotification(''), 5000);
              } else {
                console.error('❌ Failed to send WhatsApp:', whatsappData.error);
                setNotification(`❌ ${whatsappData.error}`);
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse WhatsApp details from response');
              setNotification('❌ Could not parse WhatsApp details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (whatsappError) {
            console.error('❌ WhatsApp API error:', whatsappError);
            setNotification('❌ WhatsApp sending failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle WhatsApp contact registration
        if (fullResponse.includes('WHATSAPP_REGISTER:')) {
          console.log('📝 Registering WhatsApp contact:', fullResponse);
          try {
            // Parse WHATSAPP_REGISTER: name:"..." number:"..."
            const nameMatch = fullResponse.match(/name:"([^"]+)"/);
            const numberMatch = fullResponse.match(/number:"([^"]+)"/);

            if (nameMatch && numberMatch) {
              const name = nameMatch[1];
              const number = numberMatch[1].replace(/[+\s-]/g, ''); // Clean number

              const registerRes = await fetch('/api/whatsapp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'add-contact',
                  name,
                  number
                }),
              });
              
              const registerData = await registerRes.json();
              if (registerData.success) {
                console.log('✅ Contact registered successfully');
                setNotification(`✅ Saved ${name} (${number})`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to register contact:', registerData.error);
                setNotification(`❌ ${registerData.error}`);
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse contact details from response');
              setNotification('❌ Could not parse contact details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (registerError) {
            console.error('❌ Contact registration error:', registerError);
            setNotification('❌ Contact registration failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle WhatsApp contact update
        if (fullResponse.includes('WHATSAPP_UPDATE:')) {
          console.log('✏️ Updating WhatsApp contact:', fullResponse);
          try {
            // Parse WHATSAPP_UPDATE: oldName:"..." newName:"..." newNumber:"..."
            const oldNameMatch = fullResponse.match(/oldName:"([^"]+)"/);
            const newNameMatch = fullResponse.match(/newName:"([^"]+)"/);
            const newNumberMatch = fullResponse.match(/newNumber:"([^"]+)"/);

            if (oldNameMatch && (newNameMatch || newNumberMatch)) {
              const oldName = oldNameMatch[1];
              const newName = newNameMatch ? newNameMatch[1] : undefined;
              const newNumber = newNumberMatch ? newNumberMatch[1].replace(/[+\s-]/g, '') : undefined;

              const updateRes = await fetch('/api/whatsapp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'update-contact',
                  oldName,
                  newName,
                  newNumber
                }),
              });
              
              const updateData = await updateRes.json();
              if (updateData.success) {
                console.log('✅ Contact updated successfully');
                setNotification(`✅ Updated ${oldName}`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to update contact:', updateData.error);
                setNotification(`❌ ${updateData.error}`);
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse update details from response');
              setNotification('❌ Could not parse update details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (updateError) {
            console.error('❌ Contact update error:', updateError);
            setNotification('❌ Contact update failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle WhatsApp contact deletion
        if (fullResponse.includes('WHATSAPP_DELETE:')) {
          console.log('🗑️ Deleting WhatsApp contact:', fullResponse);
          try {
            // Parse WHATSAPP_DELETE: name:"..."
            const nameMatch = fullResponse.match(/name:"([^"]+)"/);

            if (nameMatch) {
              const name = nameMatch[1];

              const deleteRes = await fetch('/api/whatsapp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'delete-contact',
                  name
                }),
              });
              
              const deleteData = await deleteRes.json();
              if (deleteData.success) {
                console.log('✅ Contact deleted successfully');
                setNotification(`✅ Deleted ${name}`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to delete contact:', deleteData.error);
                setNotification(`❌ ${deleteData.error}`);
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse delete details from response');
              setNotification('❌ Could not parse delete details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (deleteError) {
            console.error('❌ Contact deletion error:', deleteError);
            setNotification('❌ Contact deletion failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle WhatsApp calls (voice and video)
        if (fullResponse.includes('WHATSAPP_CALL:')) {
          console.log('📞 Initiating WhatsApp call:', fullResponse);
          try {
            // Parse WHATSAPP_CALL: recipient:"..." type:"voice|video"
            const recipientMatch = fullResponse.match(/recipient:"([^"]+)"/);
            const typeMatch = fullResponse.match(/type:"([^"]+)"/);

            if (recipientMatch && typeMatch) {
              const recipient = recipientMatch[1];
              const callType = typeMatch[1]; // 'voice' or 'video'
              const isVideo = callType.toLowerCase() === 'video';

              const callRes = await fetch('/api/whatsapp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'call',
                  phoneNumber: recipient,
                  isVideo
                }),
              });
              
              const callData = await callRes.json();
              if (callData.success) {
                const emoji = isVideo ? '📹' : '📞';
                console.log(`✅ ${callType} call initiated successfully`);
                setNotification(`${emoji} ${callType} call to ${recipient}`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to initiate call:', callData.error);
                setNotification(`❌ ${callData.error}`);
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse call details from response');
              setNotification('❌ Could not parse call details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (callError) {
            console.error('❌ WhatsApp call error:', callError);
            setNotification('❌ WhatsApp call failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle WhatsApp end call
        if (fullResponse.includes('WHATSAPP_END_CALL:')) {
          console.log('📴 Ending WhatsApp call:', fullResponse);
          try {
            // Parse WHATSAPP_END_CALL: recipient:"..." (optional)
            const recipientMatch = fullResponse.match(/recipient:"([^"]+)"/);
            const recipient = recipientMatch ? recipientMatch[1] : undefined;

            const endCallRes = await fetch('/api/whatsapp', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                action: 'end-call',
                phoneNumber: recipient
              }),
            });
            
            const endCallData = await endCallRes.json();
            if (endCallData.success) {
              console.log('✅ Call ended successfully');
              setNotification(`📴 Call ended${endCallData.contactName ? ` with ${endCallData.contactName}` : ''}`);
              setTimeout(() => setNotification(''), 4000);
            } else {
              console.error('❌ Failed to end call:', endCallData.error);
              setNotification(`❌ ${endCallData.error}`);
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (endCallError) {
            console.error('❌ WhatsApp end call error:', endCallError);
            setNotification('❌ Failed to end call');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Instagram commands
        if (fullResponse.includes('INSTAGRAM_SEND:')) {
          console.log('📸 Sending Instagram DM:', fullResponse);
          try {
            // Parse INSTAGRAM_SEND: recipient:"..." message:"..."
            const recipientMatch = fullResponse.match(/recipient:"([^"]+)"/);
            const messageMatch = fullResponse.match(/message:"([^"]+)"/);

            if (recipientMatch && messageMatch) {
              const recipient = recipientMatch[1];
              const message = messageMatch[1];

              const instagramRes = await fetch('/api/instagram', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'send',
                  recipient, 
                  message 
                }),
              });
              
              const instagramData = await instagramRes.json();
              if (instagramData.success) {
                const displayName = instagramData.fullName || recipient;
                console.log('✅ Instagram DM sent successfully');
                setNotification(`✅ Instagram DM sent to ${displayName}`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to send Instagram DM:', instagramData.error);
                setNotification(`❌ ${instagramData.error}`);
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse Instagram details from response');
              setNotification('❌ Could not parse Instagram details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (instagramError) {
            console.error('❌ Instagram API error:', instagramError);
            setNotification('❌ Instagram sending failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle LinkedIn commands - Generate and send to Naman on WhatsApp
        if (fullResponse.includes('LINKEDIN_POST:')) {
          console.log('💼 Generating LinkedIn post:', fullResponse);
          try {
            // Parse LINKEDIN_POST: prompt:"..." imageUrl:"..."
            const promptMatch = fullResponse.match(/prompt:"([^"]+)"/);

            if (promptMatch) {
              const prompt = promptMatch[1];

              // Generate the LinkedIn content
              const generateRes = await fetch('/api/linkedin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'generate',
                  prompt
                }),
              });
              
              const generateData = await generateRes.json();
              if (generateData.success && generateData.content) {
                // Format the post with hashtags for WhatsApp
                const postText = generateData.content.text;
                const hashtags = generateData.content.hashtags || [];
                const hashtagString = hashtags.map((tag: string) => 
                  tag.startsWith('#') ? tag : `#${tag}`
                ).join(' ');
                
                // Create the full message for WhatsApp
                const whatsappMessage = `📝 *LinkedIn Post Draft*\n\n${postText}\n\n${hashtagString}\n\n---\n_Copy and paste this to LinkedIn!_`;
                
                console.log('📤 Sending LinkedIn draft to Naman on WhatsApp');
                
                // Send to Naman on WhatsApp
                const whatsappRes = await fetch('/api/whatsapp', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ 
                    action: 'send',
                    recipient: 'Naman',
                    message: whatsappMessage
                  }),
                });
                
                const whatsappData = await whatsappRes.json();
                if (whatsappData.success) {
                  console.log('✅ LinkedIn draft sent to Naman on WhatsApp');
                  setNotification('✅ LinkedIn post sent to your WhatsApp!');
                  setTimeout(() => setNotification(''), 4000);
                } else {
                  console.error('❌ Failed to send to WhatsApp:', whatsappData.error);
                  setNotification('❌ Failed to send LinkedIn draft to WhatsApp');
                  setTimeout(() => setNotification(''), 4000);
                }
              } else {
                console.error('❌ Failed to generate LinkedIn content');
                setNotification('❌ Failed to generate LinkedIn content');
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse LinkedIn details from response');
              setNotification('❌ Could not parse LinkedIn details');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (linkedinError) {
            console.error('❌ LinkedIn API error:', linkedinError);
            setNotification('❌ LinkedIn draft failed');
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

        // Handle SOCIAL_POST commands (for YouTube video generation and upload)
        if (fullResponse.includes('SOCIAL_POST:')) {
          console.log('📱 Social post command detected:', fullResponse);
          try {
            // Parse platforms and prompt from command
            const platformMatch = fullResponse.match(/platforms:"([^"]+)"/);
            const promptMatch = fullResponse.match(/prompt:"([^"]+)"/);
            
            const platforms = platformMatch ? platformMatch[1].toLowerCase() : 'youtube';
            const postPrompt = promptMatch ? promptMatch[1] : '';
            
            if (postPrompt) {
              console.log(`🎬 Generating and posting to: ${platforms} - ${postPrompt}`);
              setNotification(`🎬 Generating ${platforms.includes('youtube') ? 'video' : 'content'}...`);
              
              // Determine which platforms to post to
              const platformList = platforms.split(',').map((p: string) => p.trim());
              
              // For YouTube, handle it specially with video generation
              if (platformList.includes('youtube')) {
                console.log('🎥 Starting YouTube video generation and upload...');
                setNotification('🎥 Generating YouTube video... This may take a moment.');
                
                // Call the social auto-post API
                const socialRes = await fetch('/api/social/auto-post', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ 
                    prompt: postPrompt,
                    options: {
                      tone: 'professional',
                      language: 'English',
                      youtubeDurationSeconds: 60 // 1 minute video
                    }
                  }),
                });
                
                const socialData = await socialRes.json();
                console.log('📱 Social post result:', socialData);
                
                if (socialData.youtube?.status === 'success') {
                  const videoId = socialData.youtube.postId;
                  console.log('✅ YouTube video uploaded successfully:', videoId);
                  setNotification(`✅ YouTube video uploaded! ID: ${videoId}`);
                  
                  // Open the video in a new tab if we have a video ID
                  if (videoId && !videoId.startsWith('pexels_')) {
                    window.open(`https://www.youtube.com/watch?v=${videoId}`, '_blank');
                  }
                } else if (socialData.youtube?.error) {
                  console.error('❌ YouTube upload error:', socialData.youtube.error);
                  setNotification(`⚠️ ${socialData.youtube.error}`);
                } else {
                  console.log('⚠️ YouTube post status:', socialData.youtube);
                  setNotification('⚠️ Video generated. Check YouTube authorization.');
                }
                
                setTimeout(() => setNotification(''), 6000);
              } else {
                // For other platforms, use the auto-post API
                const socialRes = await fetch('/api/social/auto-post', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ 
                    prompt: postPrompt,
                    options: { tone: 'professional' }
                  }),
                });
                
                const socialData = await socialRes.json();
                console.log('📱 Social post result:', socialData);
                setNotification('✅ Social content generated!');
                setTimeout(() => setNotification(''), 4000);
              }
            } else {
              console.error('❌ Could not parse social post details');
              setNotification('❌ Could not understand social post request');
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (socialError) {
            console.error('❌ Social post error:', socialError);
            setNotification('❌ Social post failed');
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

        // Handle Calendar ADD commands
        if (fullResponse.includes('CALENDAR_ADD:')) {
          console.log('📅 Adding calendar event:', fullResponse);
          try {
            const summaryMatch = fullResponse.match(/summary:"([^"]+)"/);
            const startTimeMatch = fullResponse.match(/startTime:"([^"]+)"/);
            const durationMatch = fullResponse.match(/duration:"([^"]+)"/);

            if (summaryMatch && startTimeMatch) {
              const summary = summaryMatch[1];
              const startTime = startTimeMatch[1];
              const duration = durationMatch ? parseInt(durationMatch[1]) : 60;

              const calendarRes = await fetch('/api/calendar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'add',
                  summary,
                  startTime,
                  duration
                }),
              });

              const calendarData = await calendarRes.json();
              if (calendarData.success) {
                console.log('✅ Calendar event added:', calendarData.message);
                setNotification(`📅 ${calendarData.message}`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to add calendar event:', calendarData.error || calendarData.message);
                if (calendarData.authUrl) {
                  setNotification('📅 Please connect your Google Calendar first');
                } else {
                  setNotification(`❌ ${calendarData.error || calendarData.message}`);
                }
                setTimeout(() => setNotification(''), 4000);
              }
            }
          } catch (calendarError) {
            console.error('❌ Calendar API error:', calendarError);
            setNotification('❌ Calendar action failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Calendar LIST commands
        if (fullResponse.includes('CALENDAR_LIST:')) {
          console.log('📅 Listing calendar events:', fullResponse);
          try {
            const maxResultsMatch = fullResponse.match(/maxResults:"([^"]+)"/);
            const maxResults = maxResultsMatch ? parseInt(maxResultsMatch[1]) : 10;

            const calendarRes = await fetch(`/api/calendar?action=list&maxResults=${maxResults}`);
            const calendarData = await calendarRes.json();
            
            if (calendarData.success) {
              console.log('✅ Calendar events listed:', calendarData.message);
              setNotification(`📅 ${calendarData.events?.length || 0} upcoming events`);
              setTimeout(() => setNotification(''), 4000);
            } else {
              console.error('❌ Failed to list calendar events:', calendarData.error);
              setNotification(`❌ ${calendarData.error || calendarData.message}`);
              setTimeout(() => setNotification(''), 4000);
            }
          } catch (calendarError) {
            console.error('❌ Calendar API error:', calendarError);
            setNotification('❌ Calendar action failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Calendar DELETE commands
        if (fullResponse.includes('CALENDAR_DELETE:')) {
          console.log('📅 Deleting calendar event:', fullResponse);
          try {
            const summaryMatch = fullResponse.match(/summary:"([^"]+)"/);
            const dateMatch = fullResponse.match(/date:"([^"]+)"/);

            if (summaryMatch) {
              const calendarRes = await fetch('/api/calendar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'delete',
                  summary: summaryMatch[1],
                  date: dateMatch ? dateMatch[1] : undefined
                }),
              });

              const calendarData = await calendarRes.json();
              if (calendarData.success) {
                console.log('✅ Calendar event deleted:', calendarData.message);
                setNotification(`📅 ${calendarData.message}`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to delete calendar event:', calendarData.error);
                setNotification(`❌ ${calendarData.error || calendarData.message}`);
                setTimeout(() => setNotification(''), 4000);
              }
            }
          } catch (calendarError) {
            console.error('❌ Calendar API error:', calendarError);
            setNotification('❌ Calendar action failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Calendar STATUS commands
        if (fullResponse.includes('CALENDAR_STATUS:')) {
          console.log('📅 Checking calendar status');
          try {
            const calendarRes = await fetch('/api/calendar?action=status');
            const calendarData = await calendarRes.json();
            
            if (calendarData.authenticated) {
              console.log('✅ Calendar is connected');
              setNotification('📅 Google Calendar is connected');
            } else {
              console.log('⚠️ Calendar not connected');
              setNotification('📅 Calendar not connected. Visit /api/calendar/auth to connect');
            }
            setTimeout(() => setNotification(''), 4000);
          } catch (calendarError) {
            console.error('❌ Calendar API error:', calendarError);
            setNotification('❌ Calendar status check failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Calendar CLEAR commands (clear all events for a date)
        if (fullResponse.includes('CALENDAR_CLEAR:')) {
          console.log('📅 Clearing calendar events:', fullResponse);
          try {
            const dateMatch = fullResponse.match(/date:"([^"]+)"/);

            if (dateMatch) {
              const calendarRes = await fetch('/api/calendar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'clear',
                  date: dateMatch[1]
                }),
              });

              const calendarData = await calendarRes.json();
              if (calendarData.success) {
                console.log('✅ Calendar cleared:', calendarData.message);
                setNotification(`📅 ${calendarData.message}`);
                setTimeout(() => setNotification(''), 4000);
              } else {
                console.error('❌ Failed to clear calendar:', calendarData.error);
                setNotification(`❌ ${calendarData.error || calendarData.message}`);
                setTimeout(() => setNotification(''), 4000);
              }
            }
          } catch (calendarError) {
            console.error('❌ Calendar API error:', calendarError);
            setNotification('❌ Calendar clear failed');
            setTimeout(() => setNotification(''), 4000);
          }
        }

        // Handle Universal Launcher OPEN_TARGET commands
        if (fullResponse.includes('OPEN_TARGET:')) {
          console.log('🚀 Opening target:', fullResponse);
          try {
            const targetMatch = fullResponse.match(/target:"([^"]+)"/);

            if (targetMatch) {
              const target = targetMatch[1];
              
              const launcherRes = await fetch('/api/launcher', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  action: 'launch',
                  command: `open ${target}`
                }),
              });

              const launcherData = await launcherRes.json();
              if (launcherData.success) {
                console.log('✅ Launched:', launcherData.message);
                const emoji = launcherData.type === 'website' ? '🌐' : launcherData.type === 'application' ? '📱' : '🔍';
                setNotification(`${emoji} ${launcherData.message}`);
                setTimeout(() => setNotification(''), 3000);
              } else {
                console.error('❌ Launch failed:', launcherData.message);
                setNotification(`❌ ${launcherData.message}`);
                setTimeout(() => setNotification(''), 4000);
              }
            }
          } catch (launcherError) {
            console.error('❌ Launcher API error:', launcherError);
            setNotification('❌ Failed to open');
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

  // State for WhatsApp reply mode
  const [awaitingReply, setAwaitingReply] = useState<{ name: string; number: string } | null>(null);

  // Detect when listening stops
  useEffect(() => {
    if (previousListeningRef.current === true && isListening === false) {
      console.log('🛑 Listening STOPPED. Transcript:', transcript);
      
      setTimeout(async () => {
        if (transcript.trim()) {
          const trimmedTranscript = transcript.trim().toLowerCase();
          
          // Check if we're awaiting a reply
          if (awaitingReply) {
            if (trimmedTranscript.includes('no') || trimmedTranscript === 'no' || trimmedTranscript.includes('cancel')) {
              // User doesn't want to reply
              console.log('❌ User declined to reply');
              setAwaitingReply(null);
              setResponse('Okay, no reply sent.');
              speak('Okay, no reply sent.');
              resetTranscript();
              return;
            } else if (trimmedTranscript.includes('yes') || trimmedTranscript.startsWith('reply') || trimmedTranscript.startsWith('send')) {
              // User wants to reply - extract the message
              let replyMessage = trimmedTranscript;
              
              // Remove common prefixes
              replyMessage = replyMessage
                .replace(/^yes\s*/i, '')
                .replace(/^reply\s*/i, '')
                .replace(/^send\s*/i, '')
                .replace(/^say\s*/i, '')
                .replace(/^tell\s*(them|her|him)?\s*/i, '')
                .trim();
              
              if (replyMessage) {
                console.log(`📤 Sending reply to ${awaitingReply.name}: ${replyMessage}`);
                try {
                  const res = await fetch('/api/whatsapp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'reply', message: replyMessage }),
                  });
                  const data = await res.json();
                  if (data.success) {
                    setNotification(`✅ Reply sent to ${awaitingReply.name}`);
                    setResponse(`Reply sent to ${awaitingReply.name}: "${replyMessage}"`);
                    speak(`Reply sent to ${awaitingReply.name}`);
                  } else {
                    setNotification(`❌ ${data.error}`);
                    speak(`Failed to send reply: ${data.error}`);
                  }
                } catch (error) {
                  speak('Failed to send reply');
                }
                setAwaitingReply(null);
                resetTranscript();
                return;
              } else {
                // User said yes but no message
                speak('What would you like to say?');
                setTimeout(() => {
                  resetTranscript();
                  startListening();
                }, 1500);
                return;
              }
            } else {
              // Treat the entire transcript as the reply message
              console.log(`📤 Sending reply to ${awaitingReply.name}: ${transcript.trim()}`);
              try {
                const res = await fetch('/api/whatsapp', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'reply', message: transcript.trim() }),
                });
                const data = await res.json();
                if (data.success) {
                  setNotification(`✅ Reply sent to ${awaitingReply.name}`);
                  setResponse(`Reply sent to ${awaitingReply.name}`);
                  speak(`Reply sent to ${awaitingReply.name}`);
                } else {
                  speak(`Failed to send reply: ${data.error}`);
                }
              } catch (error) {
                speak('Failed to send reply');
              }
              setAwaitingReply(null);
              resetTranscript();
              return;
            }
          }
          
          // Normal message flow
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
  }, [isListening, transcript, sendMessage, awaitingReply, speak, resetTranscript, startListening]);

  // WhatsApp message notification polling
  useEffect(() => {
    const pollNotifications = async () => {
      try {
        const res = await fetch('/api/whatsapp?type=notifications');
        const data = await res.json();
        
        if (data.success && data.notifications && data.notifications.length > 0) {
          for (const notif of data.notifications) {
            // Filter out invalid notifications
            if (!notif.from || !notif.message || notif.from === 'Unknown' || notif.message.trim() === '') {
              continue;
            }

            // Show notification and speak it
            const notificationText = `New WhatsApp message from ${notif.from}. They said: ${notif.message}`;
            console.log('📱 WhatsApp notification:', notificationText);
            setNotification(`📱 ${notif.from}: ${notif.message}`);
            speak(notificationText);
            
            // Ask if user wants to reply and auto-start listening
            if (data.notifications.length === 1) {
              // Store sender info for reply
              setAwaitingReply({ name: notif.from, number: notif.fromNumber });
              
              setTimeout(() => {
                const replyPrompt = `Would you like to reply to ${notif.from}?`;
                setResponse(replyPrompt);
                speak(replyPrompt);
                
                // Auto-start listening after asking
                setTimeout(() => {
                  resetTranscript();
                  startListening();
                }, 2500);
              }, 4000);
            }
          }
          setTimeout(() => setNotification(''), 10000);
        }
      } catch (error) {
        // Silently ignore polling errors
      }
    };

    // Poll every 3 seconds
    const interval = setInterval(pollNotifications, 3000);
    return () => clearInterval(interval);
  }, [speak, resetTranscript, startListening]);

  return (
    <main className="min-h-screen w-full bg-black flex flex-col items-center justify-between p-8 relative overflow-hidden">
      
      {/* Top Bar - Brand + Settings */}
      <div className="w-full flex justify-between items-center pt-8 mb-16">
        {/* Left spacer for alignment */}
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

      {/* Center - Voice Orb */}
      <div className="flex items-center justify-center">
        <VoiceOrb
          isListening={isListening}
          isProcessing={isProcessing || isSpeaking}
          transcript={interimTranscript || transcript}
          voiceLevel={voiceLevel}
          onOrbClick={handleOrbClick}
        />
      </div>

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

      {/* Notification Toast - Bottom Right */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3 }}
            style={{
              position: 'fixed',
              bottom: '2rem',
              right: '2rem',
              zIndex: 9999,
            }}
            className="bg-white/10 border border-white/20 text-white px-4 py-3 rounded-lg backdrop-blur-sm"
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
