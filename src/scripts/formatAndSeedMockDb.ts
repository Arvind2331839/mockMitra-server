import dns from 'dns';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose, { Schema } from 'mongoose';

dotenv.config();

interface LocalizedValue {
  en?: string;
  hi?: string;
}

interface RawNewQuestion {
  id: string;
  subject: string;
  topic: string;
  difficulty?: string;
  question: string | LocalizedValue;
  options: Array<{
    id: 'A' | 'B' | 'C' | 'D' | 'E';
    text: string | LocalizedValue;
  }>;
  correctAnswer: 'A' | 'B' | 'C' | 'D' | 'E';
  explanation?: string | LocalizedValue;
}

interface SourceFileConfig {
  fileName: string;
  subjectSlug: string;
  subjectName: string;
  subjectNameHi: string;
  subjectDescription: string;
  subjectOrder: number;
  topicSlug: string;
  topicName: string;
  topicNameHi: string;
  category: string;
  icon: string;
}

const SOURCE_FILES: SourceFileConfig[] = [
  {
    fileName: 'general-knowledge-questions.json',
    subjectSlug: 'general-knowledge',
    subjectName: 'General Knowledge',
    subjectNameHi: 'सामान्य ज्ञान',
    subjectDescription: 'General Studies & Indian Polity/History/Geography MCQs.',
    subjectOrder: 1,
    topicSlug: 'general-studies',
    topicName: 'General Studies',
    topicNameHi: 'सामान्य अध्ययन',
    category: 'General Knowledge',
    icon: 'globe',
  },
  {
    fileName: 'general-english-questions.json',
    subjectSlug: 'general-english',
    subjectName: 'General English',
    subjectNameHi: 'सामान्य अंग्रेजी',
    subjectDescription: 'Grammar, Vocabulary, and Comprehension MCQs.',
    subjectOrder: 2,
    topicSlug: 'english-language',
    topicName: 'English Language',
    topicNameHi: 'अंग्रेजी भाषा',
    category: 'Language',
    icon: 'book',
  },
  {
    fileName: 'aptitude-questions.json',
    subjectSlug: 'quantitative-aptitude',
    subjectName: 'Quantitative Aptitude',
    subjectNameHi: 'संख्यात्मक अभियोग्यता',
    subjectDescription: 'Exam-level Quantitative Aptitude & Percentage MCQs.',
    subjectOrder: 3,
    topicSlug: 'percentage',
    topicName: 'Percentage',
    topicNameHi: 'प्रतिशत',
    category: 'Arithmetic',
    icon: 'percent',
  },
  {
    fileName: 'agriculture-questions.json',
    subjectSlug: 'general-agriculture',
    subjectName: 'General Agriculture',
    subjectNameHi: 'सामान्य कृषि विज्ञान',
    subjectDescription: 'Soil Science, Agronomy, and Crop Production MCQs.',
    subjectOrder: 4,
    topicSlug: 'agriculture',
    topicName: 'Agriculture',
    topicNameHi: 'कृषि विज्ञान',
    category: 'Agriculture',
    icon: 'sprout',
  },
];

function extractText(val?: string | LocalizedValue): { en: string; hi: string } {
  if (!val) return { en: '', hi: '' };
  if (typeof val === 'string') return { en: val.trim(), hi: '' };
  return {
    en: (val.en ?? val.hi ?? '').trim(),
    hi: (val.hi ?? '').trim(),
  };
}

function normalizeDifficulty(raw?: string): 'Easy' | 'Medium' | 'Hard' {
  if (raw === 'Easy' || raw === 'Medium' || raw === 'Hard') return raw;
  return 'Medium';
}

async function connectSeparateDB(uri: string): Promise<mongoose.Connection> {
  try {
    return await mongoose.createConnection(uri).asPromise();
  } catch (err) {
    const dnsErr = err as NodeJS.ErrnoException;
    if (dnsErr?.syscall === 'querySrv' && dnsErr?.code === 'ECONNREFUSED') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      return await mongoose.createConnection(uri).asPromise();
    }
    throw err;
  }
}

async function run(): Promise<void> {
  const rootDir = path.resolve(__dirname, '../../');
  const formattedDir = path.join(rootDir, 'formatted');
  fs.mkdirSync(formattedDir, { recursive: true });

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI must be set in .env');
  }

  const conn = await connectSeparateDB(mongoUri);
  console.log(`Connected to DB: ${conn.host}/${conn.name}`);

  const subjectSchema = new Schema(
    {
      slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
      name: { type: String, required: true, trim: true },
      nameHi: { type: String, required: true, trim: true },
      description: { type: String, default: '', trim: true },
      order: { type: Number, required: true, default: 1 },
      totalTopics: { type: Number, default: 0 },
      totalQuestions: { type: Number, default: 0 },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true, versionKey: false, collection: 'mock_subjects' }
  );

  const topicSchema = new Schema(
    {
      subject: { type: Schema.Types.ObjectId, ref: 'MockSubject', required: true },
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
        Hard: { type: Number, default: 0 },
      },
      needsReviewCount: { type: Number, default: 0 },
      pageRange: {
        start: { type: Number, default: null },
        end: { type: Number, default: null },
      },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true, versionKey: false, collection: 'mock_topics' }
  );

  const optionSchema = new Schema(
    {
      id: { type: String, enum: ['A', 'B', 'C', 'D', 'E'], required: true },
      text: { type: String, required: true },
      textHi: { type: String, default: '' },
    },
    { _id: false }
  );

  const questionSchema = new Schema(
    {
      questionId: { type: String, required: true, unique: true, trim: true },
      subject: { type: Schema.Types.ObjectId, ref: 'MockSubject', required: true },
      subjectSlug: { type: String, required: true, lowercase: true, trim: true },
      topic: { type: Schema.Types.ObjectId, ref: 'MockTopic', required: true },
      topicSlug: { type: String, required: true, lowercase: true, trim: true },
      topicName: { type: String, required: true, trim: true },
      orderInTopic: { type: Number, required: true },
      question: { type: String, required: true },
      questionHi: { type: String, default: '' },
      options: {
        type: [optionSchema],
        required: true,
        validate: [
          (arr: unknown[]) => arr.length >= 4 && arr.length <= 5,
          'Question must have 4 or 5 options',
        ],
      },
      correctAnswer: { type: String, enum: ['A', 'B', 'C', 'D', 'E'], required: true },
      difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
      explanation: { type: String, default: '' },
      explanationHi: { type: String, default: '' },
      page: { type: Number, default: null },
      needsReview: { type: Boolean, default: false },
    },
    { timestamps: true, versionKey: false, collection: 'mock_questions' }
  );

  const SubjectModel = conn.model('MockSubject', subjectSchema);
  const TopicModel = conn.model('MockTopic', topicSchema);
  const QuestionModel = conn.model('MockQuestion', questionSchema);

  let totalQuestionsPushed = 0;

  for (const cfg of SOURCE_FILES) {
    const filePath = path.join(rootDir, cfg.fileName);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing source file: ${filePath}`);
    }

    const rawQuestions = JSON.parse(fs.readFileSync(filePath, 'utf8')) as RawNewQuestion[];
    const difficultyCount = { Easy: 0, Medium: 0, Hard: 0 };

    const formattedQuestions = rawQuestions.map((q, idx) => {
      const qText = extractText(q.question);
      const expText = extractText(q.explanation);
      const diff = normalizeDifficulty(q.difficulty);
      difficultyCount[diff] += 1;

      return {
        questionId: q.id.trim().toUpperCase(),
        subjectSlug: cfg.subjectSlug,
        topicSlug: cfg.topicSlug,
        topicName: cfg.topicName,
        orderInTopic: idx + 1,
        question: qText.en,
        questionHi: qText.hi,
        options: q.options.map((opt) => {
          const optText = extractText(opt.text);
          return {
            id: opt.id,
            text: optText.en,
            textHi: optText.hi,
          };
        }),
        correctAnswer: q.correctAnswer,
        difficulty: diff,
        explanation: expText.en,
        explanationHi: expText.hi,
        page: null,
        needsReview: false,
      };
    });

    // Save formatted JSON in backend/formatted/
    const outFilePath = path.join(
      formattedDir,
      cfg.fileName.replace('.json', '.formatted.json')
    );
    fs.writeFileSync(
      outFilePath,
      JSON.stringify({ questions: formattedQuestions }, null, 2),
      'utf8'
    );

    // Upsert Subject in separate DB
    const subjectDoc = await SubjectModel.findOneAndUpdate(
      { slug: cfg.subjectSlug },
      {
        slug: cfg.subjectSlug,
        name: cfg.subjectName,
        nameHi: cfg.subjectNameHi,
        description: cfg.subjectDescription,
        order: cfg.subjectOrder,
        totalTopics: 1,
        totalQuestions: formattedQuestions.length,
        isActive: true,
      },
      { upsert: true, new: true }
    );

    // Upsert Topic in separate DB
    const topicDoc = await TopicModel.findOneAndUpdate(
      { slug: cfg.topicSlug },
      {
        subject: subjectDoc._id,
        subjectSlug: cfg.subjectSlug,
        slug: cfg.topicSlug,
        name: cfg.topicName,
        nameHi: cfg.topicNameHi,
        category: cfg.category,
        icon: cfg.icon,
        order: 1,
        questionCount: formattedQuestions.length,
        difficultyCount,
        needsReviewCount: 0,
        pageRange: { start: null, end: null },
        isActive: true,
      },
      { upsert: true, new: true }
    );

    // Bulk upsert Questions in separate DB
    const ops = formattedQuestions.map((fq) => ({
      updateOne: {
        filter: { questionId: fq.questionId },
        update: {
          $set: {
            ...fq,
            subject: subjectDoc._id,
            topic: topicDoc._id,
          },
        },
        upsert: true,
      },
    }));

    await QuestionModel.bulkWrite(
      ops as Parameters<typeof QuestionModel.bulkWrite>[0],
      { ordered: false }
    );
    totalQuestionsPushed += formattedQuestions.length;
    console.log(
      `Pushed ${formattedQuestions.length} questions for ${cfg.subjectName} (${cfg.topicName}) -> ${outFilePath}`
    );
  }

  const dbSubjects = await SubjectModel.countDocuments();
  const dbTopics = await TopicModel.countDocuments();
  const dbQuestions = await QuestionModel.countDocuments();

  console.log(
    `DB (${conn.name}) collections [mock_subjects, mock_topics, mock_questions] summary: ${dbSubjects} subjects, ${dbTopics} topics, ${dbQuestions} questions (processed ${totalQuestionsPushed}).`
  );

  await conn.close();
}

run().catch((err) => {
  console.error('Failed to format & seed separate DB:', err);
  process.exit(1);
});
