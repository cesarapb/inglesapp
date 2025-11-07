import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenaiBlob } from "@google/genai";
import { MicIcon, StopCircleIcon, BotIcon, UserIcon } from './Icons';
import { TopicContext } from '../types';
import { decode, encode, decodeAudioData } from '../utils/audioUtils';

interface ConversationPracticeProps {
  topicContext: TopicContext;
}

interface Transcription {
    sender: 'user' | 'ai';
    text: string;
    isFinal: boolean;
}
interface LiveSession {
    sendRealtimeInput(input: { media: GenaiBlob }): void;
    close(): void;
}

export const ConversationPractice: React.FC<ConversationPracticeProps> = ({ topicContext }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
  const [error, setError] = useState<string | null>(null);

  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(scrollToBottom, [transcriptions]);


  const stopConversation = useCallback(() => {
    setIsRecording(false);
    
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }
    if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => session.close());
        sessionPromiseRef.current = null;
    }
  }, []);

  const startConversation = async () => {
    setIsRecording(true);
    setError(null);
    setTranscriptions([]);

    // Initialize Web Audio API for output
    const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const outputNode = outputAudioContext.createGain();
    outputNode.connect(outputAudioContext.destination);
    let nextStartTime = 0;

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

        sessionPromiseRef.current = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            config: {
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {},
                outputAudioTranscription: {},
                 systemInstruction: `You are an AI language tutor. Help a user practice English based on this topic: ${topicContext.summary}. Key vocabulary: ${topicContext.keyVocabulary.map(v => v.word).join(', ')}. Grammar points: ${topicContext.grammarPoints.join(', ')}. Start with a friendly greeting related to the topic. Keep your responses concise.`
            },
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
                        const l = inputData.length;
                        const int16 = new Int16Array(l);
                        for (let i = 0; i < l; i++) {
                            int16[i] = inputData[i] * 32768;
                        }
                        const pcmBlob: GenaiBlob = {
                            data: encode(new Uint8Array(int16.buffer)),
                            mimeType: 'audio/pcm;rate=16000',
                        };
                        sessionPromiseRef.current?.then((session) => {
                          session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(inputAudioContext.destination);
                },
                onmessage: async (message: LiveServerMessage) => {
                    if (message.serverContent?.outputTranscription) {
                        const text = message.serverContent.outputTranscription.text;
                        setTranscriptions(prev => {
                            const last = prev[prev.length - 1];
                            if (last?.sender === 'ai' && !last.isFinal) {
                                return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                            }
                            return [...prev, { sender: 'ai', text, isFinal: false }];
                        });
                    }
                    if (message.serverContent?.inputTranscription) {
                        const text = message.serverContent.inputTranscription.text;
                        setTranscriptions(prev => {
                            const last = prev[prev.length - 1];
                            if (last?.sender === 'user' && !last.isFinal) {
                                return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                            }
                            return [...prev, { sender: 'user', text, isFinal: false }];
                        });
                    }

                    if (message.serverContent?.turnComplete) {
                       setTranscriptions(prev => prev.map(t => ({...t, isFinal: true})));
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
                onerror: (e: ErrorEvent) => {
                    console.error('Live API Error:', e);
                    setError('An error occurred during the conversation.');
                    stopConversation();
                },
                onclose: (e: CloseEvent) => {
                   console.log('Live API Closed');
                   stopConversation();
                },
            },
        });

    } catch (err) {
        console.error("Error starting conversation:", err);
        setError("Failed to start the conversation. Please check your microphone permissions.");
        setIsRecording(false);
    }
  };
  
  // Cleanup on unmount
  useEffect(() => {
    return () => stopConversation();
  }, [stopConversation]);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border dark:border-gray-700 mt-6">
      <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
        <h3 className="text-xl font-bold">Live Conversation Practice</h3>
        {!isRecording ? (
          <button onClick={startConversation} className="px-4 py-2 bg-green-600 text-white rounded-md flex items-center gap-2">
            <MicIcon className="w-5 h-5"/> Start
          </button>
        ) : (
          <button onClick={stopConversation} className="px-4 py-2 bg-red-600 text-white rounded-md flex items-center gap-2">
            <StopCircleIcon className="w-5 h-5"/> Stop
          </button>
        )}
      </div>
      <div className="p-4 h-96 overflow-y-auto space-y-4">
        {error && <p className="text-red-500">{error}</p>}
        {!isRecording && transcriptions.length === 0 && <p className="text-gray-500 text-center">Click "Start" to begin your conversation.</p>}
        {transcriptions.map((t, index) => (
          <div key={index} className={`flex items-start gap-3 ${t.sender === 'user' ? 'justify-end' : ''}`}>
             {t.sender === 'ai' && <div className="p-2 bg-gray-200 dark:bg-gray-900 rounded-full"><BotIcon className="w-6 h-6" /></div>}
            <div className={`max-w-md p-3 rounded-lg ${t.sender === 'user' ? 'bg-indigo-500 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
              <p className={t.isFinal ? '' : 'opacity-70'}>{t.text}</p>
            </div>
            {t.sender === 'user' && <div className="p-2 bg-gray-200 dark:bg-gray-900 rounded-full"><UserIcon className="w-6 h-6" /></div>}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
};