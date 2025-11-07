import React, { useState, useCallback } from 'react';
import { GoogleGenAI, GenerateContentResponse, Type, Modality } from "@google/genai";
import { SparklesIcon, RouteIcon as LearningPathIcon, Volume2Icon } from './Icons';
import { Level, LearningPathData } from '../types';
import { decode, decodeAudioData } from '../utils/audioUtils';

export const LearningPathView: React.FC = () => {
    const [level, setLevel] = useState<Level | null>(null);
    const [learningData, setLearningData] = useState<LearningPathData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [audioLoading, setAudioLoading] = useState<string | null>(null);

    const generateSuggestions = useCallback(async (selectedLevel: Level) => {
        setLoading(true);
        setError(null);
        setLearningData(null);

        try {
            const ai = new GoogleGenAI({apiKey: process.env.API_KEY as string});
            const prompt = `Generate a daily English learning suggestion for a ${selectedLevel} learner. The response must be a JSON object containing:
            1. 'wordOfTheDay': An object with 'word', 'phonetic' (IPA), 'definition', and an 'example' sentence.
            2. 'readingChallenge': A short paragraph (2-3 sentences) for reading practice.
            3. 'grammarTip': A simple, actionable grammar tip.
            4. 'speakingPrompt': A question to encourage the user to speak.`;

            const responseSchema = {
                type: Type.OBJECT,
                properties: {
                    wordOfTheDay: {
                        type: Type.OBJECT,
                        properties: {
                            word: { type: Type.STRING },
                            phonetic: { type: Type.STRING },
                            definition: { type: Type.STRING },
                            example: { type: Type.STRING }
                        },
                        required: ['word', 'phonetic', 'definition', 'example']
                    },
                    readingChallenge: { type: Type.STRING },
                    grammarTip: { type: Type.STRING },
                    speakingPrompt: { type: Type.STRING }
                },
                required: ['wordOfTheDay', 'readingChallenge', 'grammarTip', 'speakingPrompt']
            };

            const response: GenerateContentResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: { responseMimeType: 'application/json', responseSchema },
            });
            
            const parsedResult = JSON.parse(response.text);
            setLearningData(parsedResult);

        } catch (e) {
            console.error("Error generating learning suggestions:", e);
            setError("Failed to generate suggestions. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);
    
    const handleLevelSelect = (selectedLevel: Level) => {
        setLevel(selectedLevel);
        generateSuggestions(selectedLevel);
    };
    
    const playAudio = async (text: string, key: string) => {
        if (!text) return;
        setAudioLoading(key);
        try {
            const ai = new GoogleGenAI({apiKey: process.env.API_KEY as string});
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ parts: [{ text }] }],
                config: { responseModalities: [Modality.AUDIO] },
            });
            const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
            const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
                const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
                const source = outputAudioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputAudioContext.destination);
                source.start();
            }
        } catch (e) {
            console.error("Error generating audio:", e);
            setError("Could not generate audio pronunciation.");
        } finally {
            setAudioLoading(null);
        }
    };

    const renderContent = () => {
        if (loading) {
            return (
                <div className="text-center p-10">
                    <SparklesIcon className="w-12 h-12 mx-auto text-indigo-500 animate-pulse mb-4"/>
                    <p className="text-lg font-semibold dark:text-gray-200">Crafting your personalized plan...</p>
                </div>
            );
        }
        
        if (error) {
            return <p className="text-red-500 text-center mt-4">{error}</p>;
        }

        if (learningData) {
            return (
                <div className="space-y-6 animate-fade-in">
                    <div className="p-6 bg-indigo-50 dark:bg-indigo-900/50 rounded-lg">
                        <h4 className="text-lg font-bold mb-2">Word of the Day</h4>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{learningData.wordOfTheDay.word}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{learningData.wordOfTheDay.phonetic}</p>
                            </div>
                            <button onClick={() => playAudio(learningData.wordOfTheDay.word, 'word')} disabled={audioLoading === 'word'}>
                                <Volume2Icon className="w-6 h-6 text-indigo-500"/>
                            </button>
                        </div>
                        <p className="mt-2 text-sm"><strong>Definition:</strong> {learningData.wordOfTheDay.definition}</p>
                        <p className="mt-1 text-sm italic"><strong>Example:</strong> "{learningData.wordOfTheDay.example}"</p>
                    </div>
                    
                    <div className="p-6 bg-green-50 dark:bg-green-900/50 rounded-lg">
                        <div className="flex items-center justify-between">
                           <h4 className="text-lg font-bold mb-2">Reading Challenge</h4>
                           <button onClick={() => playAudio(learningData.readingChallenge, 'read')} disabled={audioLoading === 'read'}>
                                <Volume2Icon className="w-6 h-6 text-green-500"/>
                            </button>
                        </div>
                        <p>{learningData.readingChallenge}</p>
                    </div>

                    <div className="p-6 bg-yellow-50 dark:bg-yellow-900/50 rounded-lg">
                        <h4 className="text-lg font-bold mb-2">Grammar Tip</h4>
                        <p>{learningData.grammarTip}</p>
                    </div>

                    <div className="p-6 bg-red-50 dark:bg-red-900/50 rounded-lg">
                        <h4 className="text-lg font-bold mb-2">Speaking Prompt</h4>
                        <p>{learningData.speakingPrompt}</p>
                    </div>

                    <div className="text-center pt-4">
                        <button onClick={() => level && generateSuggestions(level)} disabled={loading} className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-indigo-400 transition-colors">
                            <SparklesIcon className="w-6 h-6" />
                            Generate New Suggestions
                        </button>
                    </div>
                </div>
            );
        }

        return (
             <div className="text-center py-10">
                <LearningPathIcon className="w-16 h-16 mx-auto text-indigo-500"/>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-white mt-4 mb-2">Your Personal Learning Path</h3>
                <p className="text-gray-500 dark:text-gray-400 mb-8">
                  Let AI create a custom study plan to guide your English learning journey.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {(['Beginner', 'Intermediate', 'Advanced'] as Level[]).map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => handleLevelSelect(lvl)}
                      className="p-8 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:shadow-lg transition-all transform hover:-translate-y-1 border dark:border-transparent hover:border-indigo-300"
                    >
                      <h4 className={`text-2xl font-bold ${
                          lvl === 'Beginner' ? 'text-green-500' :
                          lvl === 'Intermediate' ? 'text-yellow-500' :
                          'text-red-500'
                      }`}>{lvl}</h4>
                    </button>
                  ))}
                </div>
            </div>
        );
    };

    return (
        <div className="max-w-4xl mx-auto">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
                {renderContent()}
            </div>
        </div>
    );
};
