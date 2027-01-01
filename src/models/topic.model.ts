import { Schema, model, Document, Types } from 'mongoose';

export interface ITopic extends Document {
  subject: Types.ObjectId;
  subjectSlug: string;
  slug: string;
  name: string;
  nameHi: string;
  category: string;
  icon: string;
  order: number;
  questionCount: number;
  difficultyCount: {
    Easy: number;
    Medium: number;
    Hard: number;
  };
  needsReviewCount: number;
  pageRange: {
    start: number | null;
    end: number | null;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const topicSchema = new Schema<ITopic>(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    subjectSlug: { type: String, required: true, lowercase: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    nameHi: { type: String, required: true, trim: true },
    category: { type: String, default: 'General', trim: true },
    icon: { type: String, default: 'book', trim: true },
    order: { type: Number, required: true, default: 1 },
    questionCount: { type: Number, default: 0 },
    difficultyCount: {
      Easy: { type: Number, default: 0 },
      Medium: { type: Number, default: 0 },
      Hard: { type: Number, default: 0 }
    },
    needsReviewCount: { type: Number, default: 0 },
    pageRange: {
      start: { type: Number, default: null },
      end: { type: Number, default: null }
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, versionKey: false }
);

topicSchema.index({ subjectSlug: 1, isActive: 1, order: 1 });
topicSchema.index({ subject: 1, order: 1 });
topicSchema.index({ name: 'text', nameHi: 'text', category: 'text' }, { default_language: 'none' });

export const Topic = model<ITopic>('Topic', topicSchema);
