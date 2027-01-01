import { Schema, model, Document } from 'mongoose';

export interface ISubject extends Document {
  slug: string;
  name: string;
  nameHi: string;
  description: string;
  order: number;
  totalTopics: number;
  totalQuestions: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const subjectSchema = new Schema<ISubject>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    nameHi: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    order: { type: Number, required: true, default: 1 },
    totalTopics: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, versionKey: false }
);

subjectSchema.index({ isActive: 1, order: 1 });
subjectSchema.index({ name: 'text', nameHi: 'text' }, { default_language: 'none' });

export const Subject = model<ISubject>('Subject', subjectSchema);
