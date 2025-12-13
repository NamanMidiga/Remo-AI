'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LanguageSelectorProps {
  onLanguageChange: (lang: string) => void;
  currentLanguage?: string;
}

export default function LanguageSelector({ onLanguageChange, currentLanguage = 'en' }: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const languages = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
    { code: 'te', name: 'Telugu', flag: '🇹🇪' },
    { code: 'ta', name: 'Tamil', flag: '🇱🇰' },
  ];

  const selectedLanguage = languages.find(lang => lang.code === currentLanguage) || languages[0];

  return (
    <div className="fixed top-6 right-6 z-50">
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="relative px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold shadow-lg hover:shadow-xl transition-shadow"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <span className="text-lg mr-2">{selectedLanguage.flag}</span>
        {selectedLanguage.name}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full right-0 mt-2 w-48 rounded-lg bg-slate-900 border border-slate-700 shadow-xl overflow-hidden"
          >
            {languages.map((lang) => (
              <motion.button
                key={lang.code}
                onClick={() => {
                  onLanguageChange(lang.code);
                  setIsOpen(false);
                }}
                className={`w-full px-4 py-3 text-left font-medium transition-all ${
                  lang.code === currentLanguage
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white'
                    : 'text-gray-300 hover:bg-slate-800'
                }`}
                whileHover={{ paddingLeft: '1.5rem' }}
              >
                <span className="text-lg mr-3">{lang.flag}</span>
                {lang.name}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
