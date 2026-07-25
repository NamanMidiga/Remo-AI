'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface CalendarEvent {
  id: string;
  summary: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  description?: string;
}

export default function CalendarPage() {
  const searchParams = useSearchParams();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    // Check for success/error in URL params
    const success = searchParams.get('success');
    const error = searchParams.get('error');

    if (success === 'true') {
      setNotification('✅ Google Calendar connected successfully!');
      setTimeout(() => setNotification(null), 5000);
    } else if (error) {
      setNotification(`❌ Error: ${error}`);
      setTimeout(() => setNotification(null), 5000);
    }

    // Check authentication status and load events
    checkAuthAndLoadEvents();
  }, [searchParams]);

  const checkAuthAndLoadEvents = async () => {
    try {
      setLoading(true);
      
      // Check status
      const statusRes = await fetch('/api/calendar?action=status');
      const statusData = await statusRes.json();
      setIsAuthenticated(statusData.authenticated);

      // If authenticated, load events
      if (statusData.authenticated) {
        const eventsRes = await fetch('/api/calendar?action=list&maxResults=10');
        const eventsData = await eventsRes.json();
        if (eventsData.success && eventsData.events) {
          setEvents(eventsData.events);
        }
      }
    } catch (error) {
      console.error('Error loading calendar:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatEventTime = (event: CalendarEvent) => {
    const startStr = event.start.dateTime || event.start.date;
    if (!startStr) return 'No date';
    
    const date = new Date(startStr);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-black via-gray-900 to-black p-8">
      {/* Back Button */}
      <Link 
        href="/"
        className="inline-flex items-center text-white/60 hover:text-white transition-colors mb-8"
      >
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Remo
      </Link>

      {/* Notification */}
      {notification && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="fixed top-4 right-4 bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl px-6 py-4 text-white"
        >
          {notification}
        </motion.div>
      )}

      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-5xl font-bold text-white mb-4">
            📅 Smart Calendar
          </h1>
          <p className="text-white/60 text-lg">
            Google Calendar integration with automatic scheduling detection
          </p>
        </motion.div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        ) : isAuthenticated === false ? (
          /* Not Authenticated - Show Connect Button */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-8 text-center"
          >
            <div className="text-6xl mb-6">🔐</div>
            <h2 className="text-2xl font-semibold text-white mb-4">
              Connect Your Google Calendar
            </h2>
            <p className="text-white/60 mb-8 max-w-md mx-auto">
              Link your Google Calendar to enable automatic event creation from your WhatsApp and Email conversations.
            </p>
            
            <a
              href="/api/calendar/auth"
              className="inline-flex items-center px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-colors"
            >
              <svg className="w-6 h-6 mr-3" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
              </svg>
              Connect with Google
            </a>

            {/* Features List */}
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              <div className="bg-white/5 rounded-xl p-6">
                <div className="text-3xl mb-3">🎯</div>
                <h3 className="text-white font-semibold mb-2">Voice Commands</h3>
                <p className="text-white/50 text-sm">
                  Say "Schedule a meeting for tomorrow at 5pm" and it's done.
                </p>
              </div>
              <div className="bg-white/5 rounded-xl p-6">
                <div className="text-3xl mb-3">🤖</div>
                <h3 className="text-white font-semibold mb-2">Auto-Detection</h3>
                <p className="text-white/50 text-sm">
                  Automatically detects meeting times in your messages.
                </p>
              </div>
              <div className="bg-white/5 rounded-xl p-6">
                <div className="text-3xl mb-3">🔄</div>
                <h3 className="text-white font-semibold mb-2">Always Synced</h3>
                <p className="text-white/50 text-sm">
                  Events sync instantly with your Google Calendar.
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          /* Authenticated - Show Events */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {/* Status Card */}
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-8 flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse" />
              <span className="text-green-400">Calendar connected and syncing</span>
            </div>

            {/* Events List */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
              <div className="p-6 border-b border-white/10">
                <h2 className="text-xl font-semibold text-white">Upcoming Events</h2>
              </div>

              {events.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="text-4xl mb-4">📭</div>
                  <p className="text-white/60">No upcoming events</p>
                  <p className="text-white/40 text-sm mt-2">
                    Try saying "Schedule a meeting for tomorrow at 3pm"
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/5">
                  {events.map((event) => (
                    <motion.div
                      key={event.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-6 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-white font-medium text-lg">
                            {event.summary || 'Untitled Event'}
                          </h3>
                          <p className="text-white/50 mt-1">
                            {formatEventTime(event)}
                          </p>
                          {event.description && (
                            <p className="text-white/40 text-sm mt-2 line-clamp-2">
                              {event.description}
                            </p>
                          )}
                        </div>
                        <div className="text-2xl">📅</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Voice Commands Help */}
            <div className="mt-8 bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6">
              <h3 className="text-white font-semibold mb-4">💡 Voice Commands</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-white/60 text-sm">
                <div>
                  <span className="text-white">"Schedule a meeting for tomorrow at 5pm"</span>
                  <p className="text-white/40 mt-1">Creates an event directly</p>
                </div>
                <div>
                  <span className="text-white">"What's on my calendar?"</span>
                  <p className="text-white/40 mt-1">Lists upcoming events</p>
                </div>
                <div>
                  <span className="text-white">"Remove the meeting tomorrow"</span>
                  <p className="text-white/40 mt-1">Deletes an event</p>
                </div>
                <div>
                  <span className="text-white">"Send WhatsApp to John: let's meet at 6pm"</span>
                  <p className="text-white/40 mt-1">Auto-adds meeting to calendar!</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}