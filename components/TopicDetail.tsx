
import React, { useState, useCallback, useMemo } from 'react';
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { StudyTopic, TopicContext } from '../types';
import { ArrowLeftIcon, SparklesIcon, MessageSquareIcon, MicIcon, ClipboardCheckIcon } from './Icons';
import { ConversationPractice } from './ConversationPractice';
import { AITutor } from './AITutor';
import { ExamMode } from './ExamMode';

interface TopicDetailProps {
  topic: StudyTopic;
  onBack: () => void;
}

type Activity = 'guide' | 'chat' | 'conversation' | 'exam';

const urlToGenerativePart = async (url: string, type: string) => {
    const response = await fetch(url);
    const blob = await response.blob();
    const base64EncodedDataPromise = new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(blob);
    });
    return {
      inlineData: { data: await base64EncodedDataPromise, mimeType: type },
    };
};

export const TopicDetail: React.FC<TopicDetailProps> = ({ topic, onBack }) => {
  const [context, setContext] = useState<TopicContext | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeActivity, setActiveActivity] = useState<Activity>('guide');

  const generateContext = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
        const ai = new GoogleGenAI({apiKey: process.env.API_KEY as string});

        const imageParts = await Promise.all(
            topic.images.map(img => urlToGenerativePart(img.url, img.type))
        );

        const textPart = {
            text: `These are pages from an English textbook for a ${topic.level} learner, focusing on the topic "${topic.name}".
            Analyze the content and generate a study guide. Your response must be in a JSON format.
            The JSON object should contain:
            1. 'summary': A brief summary of the main topic.
            2. 'keyVocabulary': An array of key vocabulary words, each with the 'word' and its 'phonetic' spelling (IPA).
            3. 'grammarPoints': An array of strings, where each string is a key grammar point explained simply.`
        };
        
        const responseSchema = {
            type: Type.OBJECT,
            properties: {
                summary: { type: Type.STRING },
                keyVocabulary: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            word: { type: Type.STRING },
                            phonetic: { type: Type.STRING }
                        },
                        required: ['word', 'phonetic']
                    }
                },
                grammarPoints: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['summary', 'keyVocabulary', 'grammarPoints']
        };

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [...imageParts, textPart] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: responseSchema,
            }
        });

        const parsedContext = JSON.parse(response.text);
        setContext(parsedContext);
    } catch (e) {
      console.error("Error generating study guide:", e);
      setError("Failed to generate the study guide. The content might be too complex or the image quality is low. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [topic]);

  const renderActivity = () => {
      if(!context) return null;
      switch(activeActivity) {
          case 'chat':
              return <AITutor topicContext={context} topicName={topic.name} />;
          case 'conversation':
              return <ConversationPractice topicContext={context} />;
          case 'exam':
              return <ExamMode level={topic.level} topicContext={context} topicName={topic.name} />;
          case 'guide':
          default:
              return (
                <div className="space-y-6 animate-fade-in">
                    <div>
                        <h3 className="text-xl font-bold mb-2">Summary</h3>
                        <p className="dark:text-gray-300 whitespace-pre-wrap">{context.summary}</p>
                    </div>
                    <div>
                        <h3 className="text-xl font-bold mb-2">Key Vocabulary</h3>
                        <ul className="grid grid-cols-2 md:grid-cols-3 gap-2">
                            {context.keyVocabulary.map(v => (
                                <li key={v.word} className="bg-gray-100 dark:bg-gray-700 p-2 rounded-md">
                                    <p className="font-semibold">{v.word}</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{v.phonetic}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h3 className="text-xl font-bold mb-2">Grammar Points</h3>
                        <ul className="list-disc list-inside space-y-2 dark:text-gray-300">
                            {context.grammarPoints.map((p, i) => <li key={i}>{p}</li>)}
                        </ul>
                    </div>
                </div>
              );
      }
  }

  return (
    <div>
        <button onClick={onBack} className="flex items-center gap-2 mb-4 text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold">
            <ArrowLeftIcon className="w-5 h-5" />
            Back to Topics
        </button>
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg border dark:border-gray-700">
        <h2 className="text-3xl font-bold mb-2">{topic.name}</h2>
        <p className={`text-sm font-medium mb-4 px-2 py-0.5 rounded-full inline-block ${
            topic.level === 'Beginner' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
            topic.level === 'Intermediate' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' :
            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
        }`}>{topic.level}</p>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
            {topic.images.map((image, i) => (
                <img key={i} src={image.url} alt={`Page ${i+1}`} className="w-full h-auto object-cover rounded-md border dark:border-gray-600" />
            ))}
        </div>

        {error && <p className="text-red-500 text-center my-4">{error}</p>}

        {!context && (
            <div className="text-center py-8">
                <button onClick={generateContext} disabled={loading} className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 disabled:bg-indigo-400 flex items-center justify-center gap-2 mx-auto shadow-lg">
                    <SparklesIcon className="w-6 h-6" />
                    {loading ? 'Generating...' : 'Generate AI Study Guide'}
                </button>
            </div>
        )}

        {context && (
           <>
             <div className="border-b dark:border-gray-700 mb-4">
                <nav className="flex space-x-4">
                    <button onClick={() => setActiveActivity('guide')} className={`px-3 py-2 font-semibold ${activeActivity === 'guide' ? 'border-b-2 border-indigo-500 text-indigo-600' : ''}`}>Study Guide</button>
                    <button onClick={() => setActiveActivity('chat')} className={`px-3 py-2 font-semibold ${activeActivity === 'chat' ? 'border-b-2 border-indigo-500 text-indigo-600' : ''}`}>AI Chat</button>
                    <button onClick={() => setActiveActivity('conversation')} className={`px-3 py-2 font-semibold ${activeActivity === 'conversation' ? 'border-b-2 border-indigo-500 text-indigo-600' : ''}`}>Conversation</button>
                    <button onClick={() => setActiveActivity('exam')} className={`px-3 py-2 font-semibold ${activeActivity === 'exam' ? 'border-b-2 border-indigo-500 text-indigo-600' : ''}`}>Exam</button>
                </nav>
             </div>
             <div className="mt-4">{renderActivity()}</div>
           </>
        )}
      </div>
    </div>
  );
};