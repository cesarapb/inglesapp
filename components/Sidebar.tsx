
import React from 'react';
import { BookOpenIcon, CameraIcon, ClipboardCheckIcon, RouteIcon, MessageSquareIcon, LogoutIcon, TranslateIcon } from './Icons';
import { LearningMode } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { auth } from '../firebase';

interface SidebarProps {
  activeMode: LearningMode;
  setActiveMode: (mode: LearningMode) => void;
}

const navItems: { mode: LearningMode; icon: React.FC<{className?: string}> }[] = [
  { mode: 'Study Topics', icon: BookOpenIcon },
  { mode: 'Image Explorer', icon: CameraIcon },
  { mode: 'Exams', icon: ClipboardCheckIcon },
  { mode: 'Learning Path', icon: RouteIcon },
  { mode: 'AI Tutor', icon: MessageSquareIcon },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeMode, setActiveMode }) => {
    const { user } = useAuth();

    const handleLogout = () => {
        auth.signOut();
    };

  return (
    <aside className="w-64 bg-white dark:bg-gray-800 shadow-md flex flex-col">
      <div className="p-4 border-b dark:border-gray-700">
        <div className="flex items-center gap-2">
            <TranslateIcon className="w-8 h-8 text-indigo-600 dark:text-indigo-400"/>
            <h1 className="text-xl font-bold text-indigo-600 dark:text-indigo-400">LingoLens AI</h1>
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map(({ mode, icon: Icon }) => (
          <button
            key={mode}
            onClick={() => setActiveMode(mode)}
            className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-left font-semibold transition-colors ${
              activeMode === mode
                ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            <Icon className="w-5 h-5" />
            {mode}
          </button>
        ))}
      </nav>
      <div className="p-4 border-t dark:border-gray-700">
        <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center font-bold">
                {user?.email?.[0].toUpperCase()}
            </div>
            <div>
                <p className="font-semibold text-sm truncate">{user?.email}</p>
            </div>
        </div>
        <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-left font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/50 transition-colors"
        >
          <LogoutIcon className="w-5 h-5" />
          Logout
        </button>
      </div>
    </aside>
  );
};
