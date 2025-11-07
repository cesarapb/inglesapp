
import React, { useState, useEffect } from 'react';
import { TopicList } from './TopicList';
import { TopicDetail } from './TopicDetail';
import { StudyTopic } from '../types';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, query, orderBy, serverTimestamp, DocumentData } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';


export const StudyTopicsView: React.FC = () => {
  const [topics, setTopics] = useState<StudyTopic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<StudyTopic | null>(null);
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const q = query(collection(db, 'users', user.uid, 'topics'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const topicsData = snapshot.docs.map(doc => {
            const data = doc.data() as DocumentData;
            // Handle both server timestamp and local number for createdAt
            const createdAt = data.createdAt?.seconds ? data.createdAt.toMillis() : data.createdAt;
            return {
                ...data,
                id: doc.id,
                createdAt: createdAt || Date.now() 
            } as StudyTopic;
        });
        setTopics(topicsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching topics:", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleCreateTopic = async (topic: Omit<StudyTopic, 'id' | 'createdAt'>) => {
    if (!user) return;
    await addDoc(collection(db, 'users', user.uid, 'topics'), {
        ...topic,
        createdAt: serverTimestamp() 
    });
  };
  
  if (selectedTopic) {
    return <TopicDetail topic={selectedTopic} onBack={() => setSelectedTopic(null)} />;
  }
  
  if (loading) {
      return (
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <svg className="animate-spin mx-auto h-10 w-10 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="mt-2">Loading your study topics...</p>
          </div>
        </div>
      );
  }

  return <TopicList topics={topics} onCreateTopic={handleCreateTopic} onSelectTopic={setSelectedTopic} />;
};