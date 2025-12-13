'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Download, ArrowLeft, Trash2, RefreshCw } from 'lucide-react';
import Link from 'next/link';

interface CalendarEvent {
  id: string;
  event: string;
  date: string;
  time: string;
  duration: string;
  description: string;
  createdAt: string;
}

export default function CalendarSync() {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/calendar?action=list');
      const data = await response.json();
      if (data.success) {
        setEvents(data.events);
      }
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      setMessage('Exporting your calendar...');
      
      const response = await fetch('/api/calendar?action=export');
      if (!response.ok) throw new Error('Failed to export calendar');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'remo-ai-calendar.ics';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setMessage('✅ Calendar downloaded! Import it to Apple Calendar now.');
    } catch (error) {
      console.error('Download error:', error);
      setMessage('❌ Failed to download calendar. Try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDelete = async (event: CalendarEvent) => {
    try {
      const query = `CALENDAR_REMOVE: event:"${event.event}" date:"${event.date}"`;
      const response = await fetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove', query }),
      });
      
      if (response.ok) {
        setMessage(`✅ Removed ${event.event} from calendar`);
        await loadEvents();
      }
    } catch (error) {
      console.error('Delete error:', error);
      setMessage('❌ Failed to remove event');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <main className="min-h-screen w-full bg-black flex flex-col p-8">
      {/* Back Button */}
      <Link href="/">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-2 text-white/60 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Remo AI
        </motion.button>
      </Link>

      <div className="max-w-3xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-4xl font-light text-white mb-2 tracking-wide">
            📅 Calendar Management
          </h1>
          <p className="text-white/60 mb-8">
            Manage your events and sync with Apple Calendar on your iPhone
          </p>

          {/* Action Buttons */}
          <div className="flex gap-4 mb-8">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center gap-3 bg-white/10 hover:bg-white/20 disabled:bg-white/5 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg transition-all"
            >
              <Download size={20} />
              {isDownloading ? 'Exporting...' : 'Download Calendar'}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={loadEvents}
              disabled={isLoading}
              className="flex items-center gap-3 bg-white/10 hover:bg-white/20 disabled:bg-white/5 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg transition-all"
            >
              <RefreshCw size={20} />
              Refresh
            </motion.button>
          </div>

          {/* Message */}
          {message && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-white/80 mb-8 text-sm bg-white/5 border border-white/10 rounded-lg p-4"
            >
              {message}
            </motion.p>
          )}

          {/* Events List */}
          <div className="mb-8">
            <h2 className="text-xl font-light text-white mb-4">
              {isLoading ? 'Loading Events...' : `Your Events (${events.length})`}
            </h2>
            
            {!isLoading && events.length > 0 ? (
              <div className="space-y-3">
                {events.map((event) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white/5 border border-white/10 rounded-lg p-4 flex items-center justify-between hover:bg-white/10 transition-all"
                  >
                    <div className="flex-1">
                      <p className="text-white font-medium">{event.event}</p>
                      <p className="text-white/60 text-sm">
                        {formatDate(event.date)} at {formatTime(event.time)} ({event.duration} min)
                      </p>
                      {event.description && event.description !== event.event && (
                        <p className="text-white/50 text-xs mt-1">{event.description}</p>
                      )}
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleDelete(event)}
                      className="ml-4 p-2 text-red-400/60 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                      title="Delete event"
                    >
                      <Trash2 size={18} />
                    </motion.button>
                  </motion.div>
                ))}
              </div>
            ) : !isLoading && events.length === 0 ? (
              <p className="text-white/50 text-center py-8">No events yet. Add one by saying &quot;add [event] [date] [time]&quot;</p>
            ) : null}
          </div>

          {/* Instructions */}
          <div className="bg-white/5 border border-white/10 rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-light text-white">
              How to sync with iPhone:
            </h2>
            
            <ol className="text-white/70 space-y-3 list-decimal list-inside">
              <li>
                <span className="font-medium text-white">Download the calendar</span>
                {' '}by clicking the button above
              </li>
              <li>
                <span className="font-medium text-white">Email the file to yourself</span>
                {' '}or use AirDrop
              </li>
              <li>
                <span className="font-medium text-white">Open the file on your iPhone</span>
                {' '}to import it
              </li>
              <li>
                <span className="font-medium text-white">Tap &quot;Add to Calendar&quot;</span>
                {' '}to confirm
              </li>
              <li>
                <span className="font-medium text-white">All your events</span>
                {' '}will now appear in Apple Calendar
              </li>
            </ol>

            <div className="mt-6 pt-6 border-t border-white/10">
              <p className="text-white/60 text-sm">
                <strong>Auto-Sync:</strong> Download this file periodically to get updated events. 
                Alternatively, use the &quot;Add to Siri Shortcuts&quot; feature for automatic syncing.
              </p>
            </div>
          </div>

          {/* Features */}
          <div className="mt-8 grid grid-cols-2 gap-4">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-white/5 border border-white/10 rounded-lg p-4"
            >
              <p className="text-white/80 font-light">
                ✅ <span className="font-medium">Voice Add</span>
                <br />
                <span className="text-xs text-white/50">Say &quot;add meeting tomorrow at 2pm&quot;</span>
              </p>
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-white/5 border border-white/10 rounded-lg p-4"
            >
              <p className="text-white/80 font-light">
                ❌ <span className="font-medium">Voice Remove</span>
                <br />
                <span className="text-xs text-white/50">Say &quot;remove meeting from calendar&quot;</span>
              </p>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-white/5 border border-white/10 rounded-lg p-4"
            >
              <p className="text-white/80 font-light">
                📅 <span className="font-medium">iCal Format</span>
                <br />
                <span className="text-xs text-white/50">Compatible with all calendar apps</span>
              </p>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-white/5 border border-white/10 rounded-lg p-4"
            >
              <p className="text-white/80 font-light">
                🔄 <span className="font-medium">Always Updated</span>
                <br />
                <span className="text-xs text-white/50">Export anytime to sync changes</span>
              </p>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Subtle gradient overlays */}
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-black via-black/50 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none" />
    </main>
  );
}
