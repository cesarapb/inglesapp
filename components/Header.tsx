
import React from 'react';
import { LearningMode } from '../types';

interface HeaderProps {
  activeMode: LearningMode;
}

export const Header: React.FC<HeaderProps> = ({ activeMode }) => {
  return (
    <header className="bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-700/50 p-4 sticky top-0 z-10">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-200">{activeMode}</h2>
    </header>
  );
};