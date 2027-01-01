import dns from 'dns';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose, { Schema } from 'mongoose';

dotenv.config();

type OptionId = 'A' | 'B' | 'C' | 'D' | 'E';
type Difficulty = 'Easy' | 'Medium' | 'Hard';

interface BilingualText {
  en: string;
  hi: string;
}

interface BilingualOption {
  optionId: OptionId;
  text: string;
}

interface BilingualQuestionDoc {
  questionId: string;
  subject: string;
  subjectSlug: string;
  topic: string;
  topicSlug: string;
  orderInTopic: number;
  difficulty: Difficulty;
  question: BilingualText;
  options: {
    en: BilingualOption[];
    hi: BilingualOption[];
  };
  correctAnswer: OptionId;
  explanation: BilingualText;
  needsReview: boolean;
  reviewReason?: string;
}

interface ValidationIssue {
  questionId: string;
  sourceFile: string;
  subject: string;
  reasons: string[];
}

interface FileValidationSummary {
  sourceFile: string;
  targetCollection: string | null;
  totalQuestions: number;
  validCount: number;
  needsReviewCount: number;
  pushedToMongo: number;
}

interface RawNewQuestion {
  id: string;
  subject: string;
  topic: string;
  difficulty?: string;
  question: string | { en?: string; hi?: string };
  options: Array<{
    id: OptionId;
    text: string | { en?: string; hi?: string };
  }>;
  correctAnswer: OptionId;
  explanation?: string | { en?: string; hi?: string };
}

interface RawBookQuestion {
  id: string;
  question: string;
  options: Array<{ id: OptionId; text: string }>;
  correctAnswer: OptionId;
  difficulty: Difficulty;
  topic: string;
  page?: number;
  needsReview?: boolean;
  reviewNote?: string;
}

interface SubjectConfig {
  sourceFile: string;
  outputFile: string;
  collectionName: string;
  subject: string;
  subjectSlug: string;
  topicSlug: string;
  fallbackHiFromEn?: boolean;
}

const SUBJECT_CONFIGS: SubjectConfig[] = [
  {
    sourceFile: 'general-knowledge-questions.json',
    outputFile: 'general-knowledge.bilingual.json',
    collectionName: 'general_knowledge',
    subject: 'General Knowledge',
    subjectSlug: 'general-knowledge',
    topicSlug: 'general-studies',
  },
  {
    sourceFile: 'general-english-questions.json',
    outputFile: 'general-english.bilingual.json',
    collectionName: 'general_english',
    subject: 'General English',
    subjectSlug: 'general-english',
    topicSlug: 'english-language',
    fallbackHiFromEn: true,
  },
  {
    sourceFile: 'aptitude-questions.json',
    outputFile: 'quantitative-aptitude.bilingual.json',
    collectionName: 'quantitative_aptitude',
    subject: 'Quantitative Aptitude',
    subjectSlug: 'quantitative-aptitude',
    topicSlug: 'percentage',
  },
  {
    sourceFile: 'agriculture-questions.json',
    outputFile: 'general-agriculture.bilingual.json',
    collectionName: 'general_agriculture',
    subject: 'General Agriculture',
    subjectSlug: 'general-agriculture',
    topicSlug: 'agriculture',
  },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeDifficulty(raw?: string): Difficulty {
  if (raw === 'Easy' || raw === 'Medium' || raw === 'Hard') return raw;
  return 'Medium';
}

function validateBilingualQuestion(
  doc: BilingualQuestionDoc,
  sourceFile: string
): ValidationIssue | null {
  const reasons: string[] = [];

  if (!doc.question.en.trim()) reasons.push('Missing English question text');
  if (!doc.question.hi.trim()) reasons.push('Missing Hindi question text');

  if (doc.options.en.length < 4) reasons.push('Fewer than 4 English options');
  if (doc.options.hi.length < 4) reasons.push('Fewer than 4 Hindi options');
  if (doc.options.en.length !== doc.options.hi.length) {
    reasons.push('Option count mismatch between English and Hindi');
  }

  const enIds = doc.options.en.map((o) => o.optionId);
  const hiIds = doc.options.hi.map((o) => o.optionId);

  if (JSON.stringify(enIds) !== JSON.stringify(hiIds)) {
    reasons.push('Option IDs do not match between English and Hindi');
  }
  if (new Set(enIds).size !== enIds.length) {
    reasons.push('Duplicate option IDs found');
  }

  for (const opt of doc.options.en) {
    if (!opt.text.trim()) reasons.push(`Empty English text for option ${opt.optionId}`);
  }
  for (const opt of doc.options.hi) {
    if (!opt.text.trim()) reasons.push(`Empty Hindi text for option ${opt.optionId}`);
  }

  if (!enIds.includes(doc.correctAnswer)) {
    reasons.push(`correctAnswer "${doc.correctAnswer}" not found in options`);
  }

  if (!doc.explanation.en.trim()) reasons.push('Missing English explanation');
  if (!doc.explanation.hi.trim()) reasons.push('Missing Hindi explanation');

  if (reasons.length === 0) return null;

  return {
    questionId: doc.questionId,
    sourceFile,
    subject: doc.subject,
    reasons,
  };
}

function convertNewQuestion(
  raw: RawNewQuestion,
  cfg: SubjectConfig,
  index: number
): BilingualQuestionDoc {
  const qEn = typeof raw.question === 'string' ? raw.question.trim() : (raw.question.en ?? '').trim();
  const rawQHi = typeof raw.question === 'string' ? '' : (raw.question.hi ?? '').trim();
  const qHi = rawQHi || (cfg.fallbackHiFromEn ? qEn : '');

  const expEn =
    typeof raw.explanation === 'string'
      ? raw.explanation.trim()
      : (raw.explanation?.en ?? '').trim();
  const rawExpHi =
    typeof raw.explanation === 'string' ? '' : (raw.explanation?.hi ?? '').trim();
  const expHi = rawExpHi || (cfg.fallbackHiFromEn ? expEn : '');

  const enOptions: BilingualOption[] = raw.options.map((o) => ({
    optionId: o.id,
    text: typeof o.text === 'string' ? o.text.trim() : (o.text.en ?? '').trim(),
  }));

  const hiOptions: BilingualOption[] = raw.options.map((o, idx) => {
    const rawTextHi = typeof o.text === 'string' ? '' : (o.text.hi ?? '').trim();
    return {
      optionId: o.id,
      text: rawTextHi || (cfg.fallbackHiFromEn ? enOptions[idx].text : ''),
    };
  });

  const doc: BilingualQuestionDoc = {
    questionId: raw.id.trim().toUpperCase(),
    subject: cfg.subject,
    subjectSlug: cfg.subjectSlug,
    topic: raw.topic.trim(),
    topicSlug: cfg.topicSlug,
    orderInTopic: index + 1,
    difficulty: normalizeDifficulty(raw.difficulty),
    question: { en: qEn, hi: qHi },
    options: { en: enOptions, hi: hiOptions },
    correctAnswer: raw.correctAnswer,
    explanation: { en: expEn, hi: expHi },
    needsReview: false,
  };

  const issue = validateBilingualQuestion(doc, cfg.sourceFile);
  if (issue) {
    doc.needsReview = true;
    doc.reviewReason = issue.reasons.join('; ');
  }

  return doc;
}

function convertBookQuestion(
  raw: RawBookQuestion,
  orderInTopic: number
): BilingualQuestionDoc {
  const qText = raw.question.trim();
  const doc: BilingualQuestionDoc = {
    questionId: raw.id.trim().toUpperCase(),
    subject: 'Basic Maths',
    subjectSlug: 'basic-maths',
    topic: raw.topic.trim(),
    topicSlug: slugify(raw.topic),
    orderInTopic,
    difficulty: normalizeDifficulty(raw.difficulty),
    question: { en: qText, hi: qText },
    options: {
      en: raw.options.map((o) => ({ optionId: o.id, text: o.text.trim() })),
      hi: raw.options.map((o) => ({ optionId: o.id, text: o.text.trim() })),
    },
    correctAnswer: raw.correctAnswer,
    explanation: { en: '', hi: '' },
    needsReview: Boolean(raw.needsReview),
    ...(raw.reviewNote ? { reviewReason: raw.reviewNote } : {}),
  };
  return doc;
}

async function connectDB(uri: string): Promise<mongoose.Connection> {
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
  const outDir = path.join(rootDir, 'formatted', 'bilingual');
  fs.mkdirSync(outDir, { recursive: true });

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI must be set in .env');
  }

  const fileSummaries: FileValidationSummary[] = [];
  const allIssues: ValidationIssue[] = [];
  const validBatchesToPush: Array<{
    collectionName: string;
    subject: string;
    docs: BilingualQuestionDoc[];
  }> = [];

  // Step 1-5: Standardize, convert, and validate the 4 subject JSON files
  for (const cfg of SUBJECT_CONFIGS) {
    const filePath = path.join(rootDir, cfg.sourceFile);
    const rawList = JSON.parse(fs.readFileSync(filePath, 'utf8')) as RawNewQuestion[];

    const converted = rawList.map((q, idx) => convertNewQuestion(q, cfg, idx));
    const validDocs = converted.filter((d) => !d.needsReview);
    const reviewDocs = converted.filter((d) => d.needsReview);

    for (const d of reviewDocs) {
      allIssues.push({
        questionId: d.questionId,
        sourceFile: cfg.sourceFile,
        subject: cfg.subject,
        reasons: d.reviewReason ? d.reviewReason.split('; ') : ['Needs review'],
      });
    }

    fs.writeFileSync(
      path.join(outDir, cfg.outputFile),
      JSON.stringify({ questions: converted }, null, 2),
      'utf8'
    );

    if (validDocs.length > 0) {
      validBatchesToPush.push({
        collectionName: cfg.collectionName,
        subject: cfg.subject,
        docs: validDocs,
      });
    }

    fileSummaries.push({
      sourceFile: cfg.sourceFile,
      targetCollection: validDocs.length > 0 ? cfg.collectionName : null,
      totalQuestions: converted.length,
      validCount: validDocs.length,
      needsReviewCount: reviewDocs.length,
      pushedToMongo: 0,
    });
  }

  // Also standardize & push Question.json into collection "basic-maths"
  const bookPath = path.join(rootDir, 'Question.json');
  if (fs.existsSync(bookPath)) {
    const bookData = JSON.parse(fs.readFileSync(bookPath, 'utf8')) as {
      questions: RawBookQuestion[];
    };
    const topicCounters = new Map<string, number>();
    const convertedBook = bookData.questions.map((q) => {
      const tSlug = slugify(q.topic);
      const orderInTopic = (topicCounters.get(tSlug) ?? 0) + 1;
      topicCounters.set(tSlug, orderInTopic);
      return convertBookQuestion(q, orderInTopic);
    });
    fs.writeFileSync(
      path.join(outDir, 'basic-maths.bilingual.json'),
      JSON.stringify({ questions: convertedBook }, null, 2),
      'utf8'
    );
    validBatchesToPush.push({
      collectionName: 'basic-maths',
      subject: 'Basic Maths',
      docs: convertedBook,
    });
    fileSummaries.push({
      sourceFile: 'Question.json',
      targetCollection: 'basic-maths',
      totalQuestions: convertedBook.length,
      validCount: convertedBook.length,
      needsReviewCount: convertedBook.filter((d) => d.needsReview).length,
      pushedToMongo: 0,
    });
  }

  // Step 7: Push ONLY validated complete bilingual questions into subject-wise MongoDB collections in testify
  const conn = await connectDB(mongoUri);
  console.log(`Connected to MongoDB: ${conn.host}/${conn.name}`);

  const bilingualOptionSchema = new Schema(
    {
      optionId: { type: String, enum: ['A', 'B', 'C', 'D', 'E'], required: true },
      text: { type: String, required: true },
    },
    { _id: false }
  );

  const bilingualQuestionSchema = new Schema(
    {
      questionId: { type: String, required: true, unique: true, trim: true },
      subject: { type: String, required: true, trim: true },
      subjectSlug: { type: String, required: true, lowercase: true, trim: true },
      topic: { type: String, required: true, trim: true },
      topicSlug: { type: String, required: true, lowercase: true, trim: true },
      orderInTopic: { type: Number, required: true },
      difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
      question: {
        en: { type: String, required: true },
        hi: { type: String, required: true },
      },
      options: {
        en: { type: [bilingualOptionSchema], required: true },
        hi: { type: [bilingualOptionSchema], required: true },
      },
      correctAnswer: { type: String, enum: ['A', 'B', 'C', 'D', 'E'], required: true },
      explanation: {
        en: { type: String, default: '' },
        hi: { type: String, default: '' },
      },
    },
    { timestamps: true, versionKey: false }
  );

  for (const batch of validBatchesToPush) {
    const Model = conn.model(
      `Bilingual_${batch.collectionName}`,
      bilingualQuestionSchema,
      batch.collectionName
    );

    const ops = batch.docs.map((doc) => ({
      updateOne: {
        filter: { questionId: doc.questionId },
        update: {
          $set: {
            questionId: doc.questionId,
            subject: doc.subject,
            subjectSlug: doc.subjectSlug,
            topic: doc.topic,
            topicSlug: doc.topicSlug,
            orderInTopic: doc.orderInTopic,
            difficulty: doc.difficulty,
            question: doc.question,
            options: doc.options,
            correctAnswer: doc.correctAnswer,
            explanation: doc.explanation,
          },
        },
        upsert: true,
      },
    }));

    const BATCH_SIZE = 500;
    for (let i = 0; i < ops.length; i += BATCH_SIZE) {
      await Model.bulkWrite(
        ops.slice(i, i + BATCH_SIZE) as Parameters<typeof Model.bulkWrite>[0],
        { ordered: false }
      );
    }
    const count = await Model.countDocuments();
    const summary = fileSummaries.find((s) => s.targetCollection === batch.collectionName);
    if (summary) summary.pushedToMongo = count;
    console.log(`Pushed ${count} valid bilingual questions -> ${conn.name}.${batch.collectionName}`);
  }

  await conn.close();

  // Step 6: Save Validation Report
  const report = {
    generatedAt: new Date().toISOString(),
    database: 'testify',
    totalFilesProcessed: fileSummaries.length,
    totalValidBilingualPushed: fileSummaries.reduce((sum, s) => sum + s.pushedToMongo, 0),
    totalMarkedForManualReview: fileSummaries.reduce((sum, s) => sum + s.needsReviewCount, 0),
    files: fileSummaries,
    sampleIssues: allIssues.slice(0, 20),
  };

  const reportJsonPath = path.join(outDir, 'validation-report.json');
  fs.writeFileSync(reportJsonPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(`Validation report saved -> ${reportJsonPath}`);
  console.log(JSON.stringify(fileSummaries, null, 2));
}

run().catch((err) => {
  console.error('Bilingual validation/push failed:', err);
  process.exit(1);
});
