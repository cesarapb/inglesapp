
import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { StudyTopicsView } from './StudyTopicsView';
import { ImageExplorer } from './ImageExplorer';
import { ExamsView } from './ExamsView';
import { AITutor } from './AITutor';
import { LearningPathView } from './LearningPathView';
import { LearningMode } from '../types';

export const MainAppLayout: React.FC = () => {
  const [activeMode, setActiveMode] = useState<LearningMode>('Study Topics');

  const renderContent = () => {
    switch (activeMode) {
      case 'Study Topics':
        return <StudyTopicsView />;
      case 'Image Explorer':
        return <ImageExplorer />;
      case 'Exams':
        return <ExamsView />;
      case 'Learning Path':
        return <LearningPathView />;
      case 'AI Tutor':
        return <AITutor />;
      default:
        return <StudyTopicsView />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
      <Sidebar activeMode={activeMode} setActiveMode={setActiveMode} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header activeMode={activeMode} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900">
          <div className="container mx-auto px-6 py-8">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
};
