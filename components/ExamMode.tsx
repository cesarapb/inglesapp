
import React, { useState, useEffect, useCallback } from 'react';
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { SparklesIcon } from './Icons';
import { TopicContext } from '../types';

interface ExamModeProps {
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  topicContext?: TopicContext | null; // Optional context for topic-specific exams
  topicName?: string;
}

interface Question {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

type ExamState = 'generating' | 'taking' | 'finished';

export const ExamMode: React.FC<ExamModeProps> = ({ level, topicContext, topicName }) => {
  const [examState, setExamState] = useState<ExamState>('generating');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const generateExam = useCallback(async () => {
    setExamState('generating');
    setError(null);
    setQuestions([]);
    setUserAnswers([]);
    setCurrentQuestionIndex(0);
    setScore(0);
    
    try {
      const ai = new GoogleGenAI({apiKey: process.env.API_KEY as string});
      
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
            questions: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        question: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        correctAnswer: { type: Type.STRING },
                        explanation: { type: Type.STRING }
                    },
                    required: ['question', 'options', 'correctAnswer', 'explanation']
                }
            }
        },
        required: ['questions']
      };

      let prompt = '';
      if (topicContext) {
        prompt = `Generate a 5-question multiple-choice English exam for a ${level}-level learner based on the following topic: "${topicName}".
        - Summary: ${topicContext.summary}
        - Key Vocabulary: ${topicContext.keyVocabulary.map(v => v.word).join(', ')}
        - Grammar Points: ${topicContext.grammarPoints.join(', ')}
        The questions should test understanding of the vocabulary and grammar from the topic. For each question, provide 4 options, the correct answer, and a brief explanation.`;
      } else {
        prompt = `Generate a 5-question multiple-choice English language exam for a ${level}-level learner. The topics should cover general grammar, vocabulary, and reading comprehension. For each question, provide 4 options, the correct answer, and a brief explanation for why it's correct.`;
      }
      
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: responseSchema,
        }
      });

      const parsedResult = JSON.parse(response.text);

      if (parsedResult.questions && parsedResult.questions.length > 0) {
        setQuestions(parsedResult.questions);
        setExamState('taking');
      } else {
        throw new Error("Invalid exam format received.");
      }
    } catch (e) {
      console.error(e);
      setError('Failed to generate the exam. Please try again later.');
      setExamState('finished'); // Go to finished state to show error and retry button
    }
  }, [level, topicContext, topicName]);

  useEffect(() => {
    generateExam();
  }, [generateExam]);

  const handleAnswer = (answer: string) => {
    const newAnswers = [...userAnswers, answer];
    setUserAnswers(newAnswers);

    if (answer === questions[currentQuestionIndex].correctAnswer) {
      setScore(s => s + 1);
    }

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(i => i + 1);
    } else {
      setExamState('finished');
    }
  };

  if (examState === 'generating') {
    return (
        <div className="text-center p-10 bg-white dark:bg-gray-800 rounded-lg shadow-md">
            <SparklesIcon className="w-12 h-12 mx-auto text-indigo-500 animate-pulse mb-4"/>
            <p className="text-lg font-semibold dark:text-gray-200">Generating your {level} exam...</p>
        </div>
    );
  }

  if (examState === 'finished') {
    return (
      <div className="p-6 sm:p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
        <h2 className="text-3xl font-bold mb-4 text-center">Exam Complete!</h2>
        {error ? (
             <div className="text-center p-10 bg-red-100 dark:bg-red-900/50 rounded-lg text-red-700 dark:text-red-300">
                <p>{error}</p>
             </div>
        ) : (
            <>
                <p className="text-xl mb-6 text-center">Your score: <span className="font-bold text-indigo-500">{score} / {questions.length}</span></p>
                <div className="text-left space-y-6">
                    {questions.map((q, i) => (
                        <div key={i} className={`p-4 rounded-md border ${userAnswers[i] === q.correctAnswer ? 'bg-green-50 dark:bg-green-900/50 border-green-200 dark:border-green-700' : 'bg-red-50 dark:bg-red-900/50 border-red-200 dark:border-red-700'}`}>
                            <p className="font-semibold">{i + 1}. {q.question}</p>
                            <p className={`text-sm mt-2 font-medium ${userAnswers[i] === q.correctAnswer ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'}`}>Your answer: {userAnswers[i]}</p>
                            {userAnswers[i] !== q.correctAnswer && <p className="text-sm font-medium text-green-800 dark:text-green-300">Correct answer: {q.correctAnswer}</p>}
                            <p className="text-xs mt-2 text-gray-600 dark:text-gray-400"><strong>Explanation:</strong> {q.explanation}</p>
                        </div>
                    ))}
                </div>
            </>
        )}
        <div className="text-center">
            <button onClick={generateExam} className="mt-8 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors">
                Take Another Exam
            </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  if (!currentQuestion) return null; // Or a loading/error state

  return (
    <div className="p-6 sm:p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">{topicName ? `${topicName} Exam` : `${level} Exam`}</h2>
            <p className="font-semibold text-gray-500 dark:text-gray-400">{currentQuestionIndex + 1} / {questions.length}</p>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 mb-6">
            <div className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}></div>
        </div>
        <p className="text-lg font-medium mb-6 min-h-[6em]">{currentQuestion.question}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentQuestion.options.map(option => (
                <button
                    key={option}
                    onClick={() => handleAnswer(option)}
                    className="w-full p-4 text-left bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors border dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                    {option}
                </button>
            ))}
        </div>
    </div>
  );
};