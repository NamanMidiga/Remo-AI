import { Suspense } from 'react';
import CalendarClient from './CalendarClient';

export default function CalendarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-gradient-to-br from-black via-gray-900 to-black p-8 text-white">
          Loading calendar...
        </div>
      }
    >
      <CalendarClient />
    </Suspense>
  );
}