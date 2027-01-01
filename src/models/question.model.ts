import { Schema, model, Document, Types } from 'mongoose';

export type OptionId = 'A' | 'B' | 'C' | 'D' | 'E';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface IQuestionOption {
  id: OptionId;
  text: string;
}

export interface IQuestion extends Document {
  questionId: string;
  subject: Types.ObjectId;
  subjectSlug: string;
  topic: Types.ObjectId;
  topicSlug: string;
  topicName: string;
  orderInTopic: number;
  question: string;
  options: IQuestionOption[];
  correctAnswer: OptionId;
  difficulty: Difficulty;
  page: number | null;
  needsReview: boolean;
  reviewNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const optionSchema = new Schema<IQuestionOption>(
  {
    id: { type: String, enum: ['A', 'B', 'C', 'D', 'E'], required: true },
    text: { type: String, required: true }
  },
  { _id: false }
);

const questionSchema = new Schema<IQuestion>(
  {
    questionId: { type: String, required: true, unique: true, trim: true },
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    subjectSlug: { type: String, required: true, lowercase: true, trim: true },
    topic: { type: Schema.Types.ObjectId, ref: 'Topic', required: true },
    topicSlug: { type: String, required: true, lowercase: true, trim: true },
    topicName: { type: String, required: true, trim: true },
    orderInTopic: { type: Number, required: true },
    question: { type: String, required: true },
    options: {
      type: [optionSchema],
      required: true,
      validate: [(arr: IQuestionOption[]) => arr.length === 5, 'Question must have exactly 5 options']
    },
    correctAnswer: { type: String, enum: ['A', 'B', 'C', 'D', 'E'], required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
    page: { type: Number, default: null },
    needsReview: { type: Boolean, default: false },
    reviewNote: { type: String }
  },
  { timestamps: true, versionKey: false, collection: 'aptitude' }
);

// Fast compound indexes for topic sidebar -> one-by-one Next/Prev & filtering
questionSchema.index({ topicSlug: 1, orderInTopic: 1 }, { unique: true });
questionSchema.index({ topicSlug: 1, difficulty: 1, orderInTopic: 1 });
questionSchema.index({ subjectSlug: 1, difficulty: 1 });
questionSchema.index({ question: 'text', topicName: 'text' }, { default_language: 'none' });

export const Question = model<IQuestion>('Question', questionSchema);
