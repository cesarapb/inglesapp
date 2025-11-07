import React, { useState, useRef, useEffect, useCallback, FormEvent } from 'react';
import { GoogleGenAI, Chat, LiveServerMessage, Modality, Blob as GenaiBlob, Type } from "@google/genai";
import { SendIcon, BotIcon, UserIcon, MicIcon, StopCircleIcon, TranslateIcon } from './Icons';
import { TopicContext, PronunciationAnalysis } from '../types';
import { decode, encode, decodeAudioData } from '../utils/audioUtils';

// Sub-component for Text Chat
const ChatTutor: React.FC<{ topicContext?: TopicContext | null, topicName?: string }> = ({ topicContext, topicName }) => {
    const [messages, setMessages] = useState< { role: 'user' | 'model'; text: string; }[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const chatRef = useRef<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
  
    useEffect(() => {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      let systemInstruction = 'You are a friendly and helpful English language tutor. Your name is Lingo. Be concise and encouraging.';
      if (topicContext) {
        systemInstruction = `You are an AI language tutor helping a user with the topic: "${topicName}".
        - Summary: ${topicContext.summary}
        - Key Vocabulary: ${topicContext.keyVocabulary.map(v => v.word).join(', ')}
        - Grammar Points: ${topicContext.grammarPoints.join(', ')}
        Answer questions and provide explanations related to this topic. Keep your responses helpful and concise.`;
      }
      
      chatRef.current = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: { systemInstruction },
      });
  
      if (!topicContext) {
          setMessages([{ role: 'model' as const, text: "Hello! I'm Lingo, your AI English tutor. How can I help you today in writing?" }]);
      } else {
          setMessages([{ role: 'model' as const, text: `Hi there! Let's talk about "${topicName}". What would you like to know?` }]);
      }
    }, [topicContext, topicName]);
    
    const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
    useEffect(scrollToBottom, [messages]);
  
    const handleSubmit = async (e: FormEvent) => {
      e.preventDefault();
      if (!input.trim() || loading || !chatRef.current) return;
  
      const userMessage = { role: 'user' as const, text: input };
      setMessages(prev => [...prev, userMessage]);
      setInput('');
      setLoading(true);
      setError(null);
      
      try {
          const result = await chatRef.current.sendMessageStream({ message: input });
          let modelResponse = '';
          setMessages(prev => [...prev, { role: 'model' as const, text: '' }]);
          
          for await (const chunk of result) {
              modelResponse += chunk.text;
              setMessages(prev => {
                  const newMessages = [...prev];
                  newMessages[newMessages.length - 1].text = modelResponse;
                  return newMessages;
              });
          }
      } catch (err) {
          console.error("AI Tutor Error:", err);
          setError("Sorry, I encountered an error. Please try again.");
          setMessages(prev => prev.slice(0, -1)); // Remove the empty model message
      } finally {
          setLoading(false);
      }
    };

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                         {msg.role === 'model' && <div className="p-2 bg-gray-200 dark:bg-gray-900 rounded-full"><BotIcon className="w-6 h-6" /></div>}
                        <div className={`max-w-md p-3 rounded-lg ${msg.role === 'user' ? 'bg-indigo-500 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                        {msg.role === 'user' && <div className="p-2 bg-gray-200 dark:bg-gray-900 rounded-full"><UserIcon className="w-6 h-6" /></div>}
                    </div>
                ))}
                 {loading && (
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-gray-200 dark:bg-gray-900 rounded-full"><BotIcon className="w-6 h-6" /></div>
                        <div className="max-w-md p-3 rounded-lg bg-gray-100 dark:bg-gray-700">
                           <div className="flex items-center space-x-1">
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></span>
                           </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
             {error && <p className="text-red-500 text-center text-sm px-4 pb-2">{error}</p>}
            <div className="p-4 border-t dark:border-gray-700">
                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                    <input
                        type="text" value={input} onChange={e => setInput(e.target.value)}
                        placeholder="Ask a question..."
                        className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        disabled={loading}
                    />
                    <button type="submit" disabled={loading || !input.trim()} className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:bg-indigo-400">
                        <SendIcon className="w-5 h-5" />
                    </button>
                </form>
            </div>
        </div>
    );
};

// Sub-component for Translator
const Translator: React.FC = () => {
    // ... implementation from previous correct version
    const [textToTranslate, setTextToTranslate] = useState('');
    const [translatedText, setTranslatedText] = useState('');
    const [sourceLang, setSourceLang] = useState<'EN' | 'ES'>('ES');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleTranslate = async () => {
        if(!textToTranslate.trim()) return;
        setLoading(true);
        setError('');
        setTranslatedText('');
        try {
            const ai = new GoogleGenAI({apiKey: process.env.API_KEY as string});
            const targetLang = sourceLang === 'ES' ? 'English' : 'Spanish';
            const prompt = `Translate the following text to ${targetLang}. Only return the translated text, nothing else:\n\n${textToTranslate}`;
            const response = await ai.models.generateContent({model: 'gemini-2.5-flash', contents: prompt});
            setTranslatedText(response.text.trim());
        } catch (e) {
            console.error(e);
            setError('Translation failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const playAudio = async () => {
        if (!translatedText) return;
        try {
            const ai = new GoogleGenAI({apiKey: process.env.API_KEY as string});
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ parts: [{ text: translatedText }] }],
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
        }
    };
    
    return (
         <div className="p-4 space-y-4">
             <div className="flex items-center justify-center gap-2 p-1 bg-gray-200 dark:bg-gray-700 rounded-lg">
                 <button onClick={() => setSourceLang('ES')} className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${sourceLang === 'ES' ? 'bg-white dark:bg-gray-800 shadow' : ''}`}>Spanish to English</button>
                 <button onClick={() => setSourceLang('EN')} className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${sourceLang === 'EN' ? 'bg-white dark:bg-gray-800 shadow' : ''}`}>English to Spanish</button>
             </div>
             <textarea value={textToTranslate} onChange={e => setTextToTranslate(e.target.value)} rows={5} placeholder="Enter text to translate..." className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"></textarea>
             <button onClick={handleTranslate} disabled={loading} className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-indigo-400">
                {loading ? 'Translating...' : 'Translate'}
             </button>
             {error && <p className="text-red-500 text-center">{error}</p>}
             {translatedText && (
                 <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-md">
                     <div className="flex justify-between items-center">
                         <h4 className="font-semibold">Translation:</h4>
                         <button onClick={playAudio} className="text-indigo-500">Listen 🔊</button>
                     </div>
                     <p className="mt-2">{translatedText}</p>
                 </div>
             )}
         </div>
    );
};

interface LiveSession { sendRealtimeInput(input: { media: GenaiBlob }): void; close(): void; }
interface Transcription { sender: 'user' | 'ai'; text: string; isFinal: boolean; }
// Sub-component for Live Conversation
const LiveConversation: React.FC<{ topicContext?: TopicContext | null }> = ({ topicContext }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [pronunciationFeedback, setPronunciationFeedback] = useState<PronunciationAnalysis | null>(null);
    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const lastUserTranscriptRef = useRef<string>('');

    const analyzePronunciation = async (text: string) => {
        if (!text.trim()) return;
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            const prompt = `Analyze the pronunciation of the following English phrase from a non-native speaker: "${text}". Provide a score from 0 to 100 on accuracy and a short, constructive feedback tip. Respond in JSON format with keys "score" and "feedback".`;
            const responseSchema = {type: Type.OBJECT, properties: { score: {type: Type.NUMBER}, feedback: {type: Type.STRING}}, required: ['score', 'feedback']};
            const response = await ai.models.generateContent({model: 'gemini-2.5-flash', contents: prompt, config: { responseMimeType: 'application/json', responseSchema }});
            const analysis = JSON.parse(response.text);
            setPronunciationFeedback(analysis);
        } catch (e) {
            console.error("Pronunciation analysis failed:", e);
        }
    };
    
    const stopConversation = useCallback(() => {
        setIsRecording(false);
        streamRef.current?.getTracks().forEach(track => track.stop());
        processorRef.current?.disconnect();
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
        sessionPromiseRef.current?.then(session => session.close());
        streamRef.current = null;
        processorRef.current = null;
        audioContextRef.current = null;
        sessionPromiseRef.current = null;
    }, []);

    const startConversation = async () => {
        setIsRecording(true);
        setError(null);
        setTranscriptions([]);
        setPronunciationFeedback(null);
        lastUserTranscriptRef.current = '';

        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const outputNode = outputAudioContext.createGain();
        outputNode.connect(outputAudioContext.destination);
        let nextStartTime = 0;

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            let systemInstruction = `You are an AI English tutor. The user can speak Spanish or English. You MUST always respond in English. Keep responses short and conversational. Start with a friendly greeting.`;
            if (topicContext) {
                 systemInstruction = `You are an AI English tutor. The user can speak Spanish or English. You MUST always respond in English. Your conversation should be about this topic: ${topicContext.summary}. Start with a greeting related to the topic.`;
            }

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: { responseModalities: [Modality.AUDIO], inputAudioTranscription: {}, outputAudioTranscription: {}, systemInstruction },
                callbacks: {
                    onopen: async () => {
                        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                        streamRef.current = stream;
                        const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                        audioContextRef.current = inputAudioContext;
                        const source = inputAudioContext.createMediaStreamSource(stream);
                        const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
                        processorRef.current = scriptProcessor;
                        scriptProcessor.onaudioprocess = (audioProcessingEvent: AudioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob: GenaiBlob = { data: encode(new Uint8Array(new Int16Array(inputData.map(x => x * 32768)).buffer)), mimeType: 'audio/pcm;rate=16000' };
                            sessionPromiseRef.current?.then(session => session.sendRealtimeInput({ media: pcmBlob }));
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContext.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.serverContent?.outputTranscription) {
                            const text = message.serverContent.outputTranscription.text;
                            setTranscriptions(prev => {
                                const last = prev[prev.length - 1];
                                if (last?.sender === 'ai' && !last.isFinal) return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                                return [...prev, { sender: 'ai', text, isFinal: false }];
                            });
                        }
                        if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            setTranscriptions(prev => {
                                const last = prev[prev.length - 1];
                                if (last?.sender === 'user' && !last.isFinal) {
                                    lastUserTranscriptRef.current = last.text + text;
                                    return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                                }
                                lastUserTranscriptRef.current = text;
                                return [...prev, { sender: 'user', text, isFinal: false }];
                            });
                        }
                        if (message.serverContent?.turnComplete) {
                           setTranscriptions(prev => prev.map(t => ({...t, isFinal: true})));
                           if (lastUserTranscriptRef.current) {
                               // Check if the last transcript seems to be in English before analyzing
                               if (/[a-zA-Z]/.test(lastUserTranscriptRef.current)) {
                                   analyzePronunciation(lastUserTranscriptRef.current);
                               }
                               lastUserTranscriptRef.current = '';
                           }
                        }
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
                        if (base64Audio) {
                            nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
                            const source = outputAudioContext.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputNode);
                            source.start(nextStartTime);
                            nextStartTime += audioBuffer.duration;
                        }
                    },
                    onerror: (e: ErrorEvent) => { console.error('Live API Error:', e); setError('An error occurred.'); stopConversation(); },
                    onclose: (e: CloseEvent) => { stopConversation(); },
                },
            });
        } catch (err) {
            console.error(err);
            setError("Failed to start. Check microphone permissions.");
            setIsRecording(false);
        }
    };
    
    useEffect(() => { return () => stopConversation(); }, [stopConversation]);

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
                 {transcriptions.map((t, index) => (
                    <div key={index} className={`flex items-start gap-3 ${t.sender === 'user' ? 'justify-end' : ''}`}>
                         {t.sender === 'ai' && <div className="p-2 bg-gray-200 dark:bg-gray-900 rounded-full"><BotIcon className="w-6 h-6" /></div>}
                        <div className={`max-w-md p-3 rounded-lg ${t.sender === 'user' ? 'bg-indigo-500 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
                            <p className={t.isFinal ? '' : 'opacity-70'}>{t.text}</p>
                        </div>
                        {t.sender === 'user' && <div className="p-2 bg-gray-200 dark:bg-gray-900 rounded-full"><UserIcon className="w-6 h-6" /></div>}
                    </div>
                ))}
                {pronunciationFeedback && (
                    <div className="p-4 bg-yellow-100 dark:bg-yellow-900/50 rounded-lg text-center animate-fade-in">
                        <p className="font-semibold">Pronunciation Score: <span className="text-lg">{pronunciationFeedback.score}/100</span></p>
                        <p className="text-sm mt-1"><strong>Tip:</strong> {pronunciationFeedback.feedback}</p>
                    </div>
                )}
            </div>
            <div className="p-4 border-t dark:border-gray-700 text-center">
                {error && <p className="text-red-500 mb-2">{error}</p>}
                {!isRecording ? (
                    <button onClick={startConversation} className="px-6 py-3 bg-green-600 text-white rounded-full flex items-center gap-2 mx-auto">
                        <MicIcon className="w-5 h-5"/> Start Conversation
                    </button>
                    ) : (
                    <button onClick={stopConversation} className="px-6 py-3 bg-red-600 text-white rounded-full flex items-center gap-2 mx-auto">
                        <StopCircleIcon className="w-5 h-5"/> Stop Conversation
                    </button>
                )}
            </div>
        </div>
    );
};

// Main AITutor component with tabs
// FIX: Define the missing AITutorProps interface.
interface AITutorProps {
  topicContext?: TopicContext | null;
  topicName?: string;
}

export const AITutor: React.FC<AITutorProps> = ({ topicContext, topicName }) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'translator' | 'live'>('chat');
  
  const containerClass = topicContext ? '' : 'max-w-4xl mx-auto';

  return (
    <div className={containerClass}>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border dark:border-gray-700 flex flex-col h-[75vh]">
        <div className="flex border-b dark:border-gray-700">
          <button onClick={() => setActiveTab('chat')} className={`flex-1 py-2 font-semibold text-center ${activeTab === 'chat' ? 'border-b-2 border-indigo-500 text-indigo-600' : ''}`}>Chat</button>
          <button onClick={() => setActiveTab('translator')} className={`flex-1 py-2 font-semibold text-center ${activeTab === 'translator' ? 'border-b-2 border-indigo-500 text-indigo-600' : ''}`}>Translator</button>
          <button onClick={() => setActiveTab('live')} className={`flex-1 py-2 font-semibold text-center ${activeTab === 'live' ? 'border-b-2 border-indigo-500 text-indigo-600' : ''}`}>Live Conversation</button>
        </div>
        <div className="flex-1 overflow-hidden">
            {activeTab === 'chat' && <ChatTutor topicContext={topicContext} topicName={topicName} />}
            {activeTab === 'translator' && <Translator />}
            {activeTab === 'live' && <LiveConversation topicContext={topicContext} />}
        </div>
      </div>
    </div>
  );
};
