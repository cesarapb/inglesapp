
import React, { useState } from 'react';
import { StudyTopic, StudyTopicImage } from '../types';
import { UploadIcon, PlusCircleIcon, BookOpenIcon } from './Icons';

interface TopicListProps {
  topics: StudyTopic[];
  onCreateTopic: (topic: Omit<StudyTopic, 'id' | 'createdAt'>) => void;
  onSelectTopic: (topic: StudyTopic) => void;
}

const fileToDataUrl = (file: File): Promise<StudyTopicImage> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve({
        url: reader.result as string,
        name: file.name,
        type: file.type,
      });
    };
    reader.readAsDataURL(file);
  });
};

export const TopicList: React.FC<TopicListProps> = ({ topics, onCreateTopic, onSelectTopic }) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [newImages, setNewImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [creatingLoading, setCreatingLoading] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      if (files.length + newImages.length > 6) {
          setError("You can upload a maximum of 6 images.");
          return;
      }
      setNewImages(prev => [...prev, ...files]);
      const newPreviews = files.map(file => URL.createObjectURL(file));
      setPreviews(prev => [...prev, ...newPreviews]);
      setError('');
    }
  };

  const resetForm = () => {
    setIsCreating(false);
    setNewName('');
    setNewLevel('Beginner');
    setNewImages([]);
    previews.forEach(URL.revokeObjectURL);
    setPreviews([]);
    setError('');
    setCreatingLoading(false);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || newImages.length === 0) {
      setError('Please provide a topic name and at least one image.');
      return;
    }
    setCreatingLoading(true);

    const imageBases64 = await Promise.all(newImages.map(fileToDataUrl));

    const newTopic: Omit<StudyTopic, 'id' | 'createdAt'> = {
      name: newName,
      level: newLevel,
      images: imageBases64,
    };
    onCreateTopic(newTopic);
    resetForm();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-800 dark:text-white">My Study Topics</h2>
        {!isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
          >
            <PlusCircleIcon className="w-5 h-5" />
            New Topic
          </button>
        )}
      </div>
      
      {isCreating && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg mb-8 border dark:border-gray-700 animate-fade-in">
          <h3 className="text-xl font-bold mb-4">New Topic Details</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="topic-name" className="block text-sm font-medium dark:text-gray-300">Topic Name</label>
              <input id="topic-name" type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g., Unit 5: The Future Tense" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
            </div>
            <div>
              <label htmlFor="topic-level" className="block text-sm font-medium dark:text-gray-300">Level</label>
              <select id="topic-level" value={newLevel} onChange={e => setNewLevel(e.target.value as any)} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500">
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div>
                <label className="block text-sm font-medium dark:text-gray-300 mb-1">Textbook Pages (max 6)</label>
                <label htmlFor="image-upload" className="w-full cursor-pointer">
                    <div className="w-full min-h-32 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                        {previews.length > 0 ? (
                            <div className="grid grid-cols-3 gap-2">
                                {previews.map((src, i) => <img key={i} src={src} alt="Preview" className="w-full h-20 object-cover rounded-md" />)}
                            </div>
                        ) : (
                            <>
                                <UploadIcon className="w-10 h-10 text-gray-400 dark:text-gray-500 mb-2" />
                                <span className="text-gray-500 dark:text-gray-400">Click to upload images</span>
                            </>
                        )}
                    </div>
                </label>
                 <input id="image-upload" type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
            </div>
             {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex gap-4 mt-2">
              <button type="submit" disabled={creatingLoading} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-indigo-400">
                {creatingLoading ? 'Adding...' : 'Add Topic'}
              </button>
              <button type="button" onClick={resetForm} className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {topics.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {topics.map(topic => (
            <div key={topic.id} onClick={() => onSelectTopic(topic)} className="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-xl transition-shadow cursor-pointer border dark:border-gray-700 overflow-hidden">
              <img src={topic.images[0].url} alt={topic.name} className="w-full h-40 object-cover" />
              <div className="p-4">
                <h3 className="text-lg font-bold truncate">{topic.name}</h3>
                <p className={`text-sm font-medium mt-1 px-2 py-0.5 rounded-full inline-block ${
                    topic.level === 'Beginner' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                    topic.level === 'Intermediate' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' :
                    'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                }`}>{topic.level}</p>
                 <p className="text-xs text-gray-400 mt-2">{topic.images.length} pages</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
         <div className="text-center py-16 px-6 bg-white dark:bg-gray-800 rounded-lg border dark:border-gray-700">
             <BookOpenIcon className="w-16 h-16 mx-auto text-gray-400"/>
             <h3 className="mt-4 text-xl font-semibold text-gray-800 dark:text-white">No Topics Yet</h3>
             <p className="mt-2 text-gray-500 dark:text-gray-400">Create your first study topic to get started with personalized learning.</p>
         </div>
      )}

    </div>
  );
};