import React, { useState, useCallback, useRef, useEffect } from 'react';
import { GoogleGenAI, GenerateContentResponse, Type, Modality } from "@google/genai";
import { UploadIcon, SparklesIcon, Volume2Icon, CameraIcon, PowerIcon } from './Icons';
import { AnalyzedImageResult } from '../types';
import { decode, decodeAudioData } from '../utils/audioUtils';

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

export const ImageExplorer: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzedImageResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [mode, setMode] = useState<'upload' | 'camera'>('upload');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Could not access the camera. Please check permissions.");
      setMode('upload');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };
  
  useEffect(() => {
    if (mode === 'camera' && !cameraActive) {
      startCamera();
    } else if (mode === 'upload' && cameraActive) {
      stopCamera();
    }
    // Cleanup on component unmount
    return () => stopCamera();
  }, [mode, cameraActive]);


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setResult(null);
      setError(null);
    }
  };
  
  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        context?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        
        canvas.toBlob(blob => {
            if (blob) {
                const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
                setImageFile(file);
                setPreviewUrl(URL.createObjectURL(file));
                stopCamera();
            }
        }, 'image/jpeg');
    }
  };

  const handleAnalyze = useCallback(async () => {
    if (!imageFile) {
      setError('Please upload or capture an image first.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const ai = new GoogleGenAI({apiKey: process.env.API_KEY as string});
      
      const imagePart = await fileToGenerativePart(imageFile);
      const prompt = `Identify the main object in this image. Provide its name in English and Spanish. Also provide a simple pronunciation tip for an English speaker learning Spanish. The response must be a valid JSON object with keys: "objectNameEnglish", "objectNameSpanish", "pronunciationFeedback".`;
      
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
            objectNameEnglish: { type: Type.STRING },
            objectNameSpanish: { type: Type.STRING },
            pronunciationFeedback: { type: Type.STRING }
        },
        required: ['objectNameEnglish', 'objectNameSpanish', 'pronunciationFeedback']
      };

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, {text: prompt}] },
        config: { responseMimeType: 'application/json', responseSchema }
      });
      
      const parsedResult = JSON.parse(response.text);
      setResult(parsedResult);

    } catch (e: any) {
      console.error(e);
      setError('Failed to analyze the image. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [imageFile]);

  const playPronunciation = async () => {
    if (!result?.objectNameSpanish) return;
    setAudioLoading(true);
    try {
        const ai = new GoogleGenAI({apiKey: process.env.API_KEY as string});
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: result.objectNameSpanish }] }],
            config: {
              responseModalities: [Modality.AUDIO],
            },
          });
        
        const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
        const outputNode = outputAudioContext.createGain();
        outputNode.connect(outputAudioContext.destination);

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if(base64Audio){
            const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                outputAudioContext,
                24000,
                1,
              );
              const source = outputAudioContext.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputNode);
              source.start();
        }
    } catch (e) {
        console.error("Error generating audio:", e);
        setError("Could not generate audio pronunciation.");
    } finally {
        setAudioLoading(false);
    }
  };

  const reset = () => {
    setImageFile(null);
    if(previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    if(mode === 'camera') startCamera();
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="text-center mb-6">
            <h3 className="text-3xl font-bold text-gray-800 dark:text-white mt-4 mb-2">Object Identifier</h3>
            <p className="text-gray-500 dark:text-gray-400">
              Identify objects using your camera or by uploading an image.
            </p>
        </div>

        <div className="flex justify-center mb-6">
            <div className="flex p-1 bg-gray-200 dark:bg-gray-700 rounded-lg">
                <button onClick={() => { setMode('upload'); reset(); }} className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${mode === 'upload' ? 'bg-white dark:bg-gray-800 shadow' : ''}`}>Upload Image</button>
                <button onClick={() => { setMode('camera'); reset(); }} className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${mode === 'camera' ? 'bg-white dark:bg-gray-800 shadow' : ''}`}>Use Camera</button>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="w-full h-80 flex flex-col items-center justify-center">
                {mode === 'upload' && (
                    <label htmlFor="image-upload" className="w-full h-full cursor-pointer">
                        <div className="w-full h-full border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                           {previewUrl ? (
                                <img src={previewUrl} alt="Preview" className="max-w-full max-h-full object-contain rounded-md" />
                           ) : (
                               <>
                                   <UploadIcon className="w-16 h-16 text-gray-400 dark:text-gray-500 mb-4" />
                                   <span className="text-gray-500 dark:text-gray-400 font-semibold">Click to upload an image</span>
                                   <span className="text-sm text-gray-400 dark:text-gray-500 mt-1">PNG, JPG, WEBP</span>
                               </>
                           )}
                        </div>
                    </label>
                )}
                {mode === 'camera' && (
                    <div className="w-full h-full relative">
                        {previewUrl ? (
                             <img src={previewUrl} alt="Capture preview" className="w-full h-full object-contain rounded-xl" />
                        ) : (
                            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover rounded-xl bg-black"></video>
                        )}
                        <canvas ref={canvasRef} className="hidden"></canvas>
                    </div>
                )}
                <input id="image-upload" type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </div>
            <div className="h-80 flex flex-col justify-center">
                {error && <p className="text-red-500 text-center">{error}</p>}
                
                {!result && !loading && <p className="text-gray-500 dark:text-gray-400 text-center">Your analysis results will appear here.</p>}
                
                {loading && <div className="text-center">Analyzing...</div>}

                {result && (
                    <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-lg space-y-4 animate-fade-in">
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">English</p>
                            <p className="text-2xl font-bold dark:text-white">{result.objectNameEnglish}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Spanish</p>
                            <div className="flex items-center gap-4">
                               <p className="text-2xl font-bold text-indigo-500 dark:text-indigo-400">{result.objectNameSpanish}</p>
                               <button onClick={playPronunciation} disabled={audioLoading} className="text-indigo-500 hover:text-indigo-700 disabled:text-gray-400">
                                   <Volume2Icon className="w-6 h-6" />
                               </button>
                            </div>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Pronunciation Tip</p>
                            <p className="dark:text-gray-300">{result.pronunciationFeedback}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
        <div className="mt-6 flex flex-col items-center">
          {mode === 'camera' && !previewUrl && (
            <button onClick={handleCapture} disabled={!cameraActive || loading} className="px-8 py-4 bg-red-600 text-white rounded-full font-semibold hover:bg-red-700 disabled:bg-red-400 flex items-center gap-2">
                <CameraIcon className="w-6 h-6"/>
                Capture
            </button>
          )}

          {(imageFile || previewUrl) && !result && (
             <button onClick={handleAnalyze} disabled={loading} className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-4 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-indigo-400 transition-colors">
                <SparklesIcon className="w-6 h-6" />
                {loading ? 'Analyzing...' : 'Analyze Image'}
            </button>
          )}

           {result && (
             <button onClick={reset} className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-4 bg-gray-500 text-white rounded-lg font-semibold hover:bg-gray-600 transition-colors">
                <PowerIcon className="w-6 h-6" />
                Start Over
            </button>
          )}
        </div>
      </div>
    </div>
  );
};