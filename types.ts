export type LearningMode = 'Study Topics' | 'Image Explorer' | 'Exams' | 'Learning Path' | 'AI Tutor';

export interface AnalyzedImageResult {
  objectNameEnglish: string;
  objectNameSpanish: string;
  pronunciationFeedback: string;
}

export interface StudyTopicImage {
  url: string;
  name: string;
  type: string;
}

export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export interface StudyTopic {
  id: string;
  createdAt: number;
  name: string;
  level: Level;
  images: StudyTopicImage[];
}

export interface TopicContext {
  summary: string;
  keyVocabulary: {
    word: string;
    phonetic: string;
  }[];
  grammarPoints: string[];
}

export interface PronunciationAnalysis {
    score: number;
    feedback: string;
}

export interface WordOfTheDay {
    word: string;
    phonetic: string;
    definition: string;
    example: string;
}

export interface LearningPathData {
    wordOfTheDay: WordOfTheDay;
    readingChallenge: string;
    grammarTip: string;
    speakingPrompt: string;
}