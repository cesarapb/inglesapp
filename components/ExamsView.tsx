import React, { useState } from 'react';
import { ExamMode } from './ExamMode';
import { ClipboardCheckIcon, ArrowLeftIcon } from './Icons';

type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export const ExamsView: React.FC = () => {
  const [selectedLevel, setSelectedLevel] = useState<Level | null>(null);

  if (selectedLevel) {
      return (
          <div className="max-w-4xl mx-auto">
              <button 
                onClick={() => setSelectedLevel(null)}
                className="flex items-center gap-2 mb-4 text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold"
              >
                  <ArrowLeftIcon className="w-5 h-5" />
                  Back to Level Selection
              </button>
              <ExamMode level={selectedLevel} />
          </div>
      );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="text-center">
            <ClipboardCheckIcon className="w-16 h-16 mx-auto text-indigo-500"/>
            <h3 className="text-3xl font-bold text-gray-800 dark:text-white mt-4 mb-2">General English Exams</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-8">
              Test your overall English knowledge. Select a difficulty level to start.
            </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['Beginner', 'Intermediate', 'Advanced'] as Level[]).map(level => (
            <button
              key={level}
              onClick={() => setSelectedLevel(level)}
              className="p-8 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:shadow-lg transition-all transform hover:-translate-y-1 border dark:border-transparent hover:border-indigo-300"
            >
              <h4 className={`text-2xl font-bold ${
                  level === 'Beginner' ? 'text-green-500' :
                  level === 'Intermediate' ? 'text-yellow-500' :
                  'text-red-500'
              }`}>{level}</h4>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};