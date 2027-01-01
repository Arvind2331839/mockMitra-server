import fs from 'fs';
import path from 'path';
import { connectDB, disconnectDB } from '../config/db';
import { Subject } from '../models/subject.model';
import { Topic } from '../models/topic.model';
import { Difficulty, OptionId, Question } from '../models/question.model';

interface RawTopicsFile {
  totalQuestions: number;
  totalTopics: number;
  topics: Array<{
    order: number;
    id: string;
    name: string;
    nameHi: string;
    category: string;
    icon: string;
    questionCount: number;
    difficultyCount: { Easy: number; Medium: number; Hard: number };
    needsReviewCount: number;
    pageRange: { start: number | null; end: number | null };
  }>;
}

interface RawQuestionsFile {
  questions: Array<{
    id: string;
    question: string;
    options: Array<{ id: OptionId; text: string }>;
    correctAnswer: OptionId;
    difficulty: Difficulty;
    topic: string;
    page?: number;
    needsReview?: boolean;
    reviewNote?: string;
  }>;
}

const DEFAULT_SUBJECT = {
  slug: 'quantitative-aptitude',
  name: 'Quantitative Aptitude',
  nameHi: 'संख्यात्मक अभियोग्यता (गणित)',
  description: 'Topic-wise practice MCQs extracted from X-EEED Quantitative Aptitude Practice Book.',
  order: 1,
  isActive: true
};

async function runSeed(): Promise<void> {
  const rootDir = path.resolve(__dirname, '../../');
  const topicsPath = path.join(rootDir, 'topics.json');
  const questionsPath = path.join(rootDir, 'Question.json');

  if (!fs.existsSync(topicsPath) || !fs.existsSync(questionsPath)) {
    throw new Error(`Missing JSON files at ${rootDir}. Expected topics.json and Question.json.`);
  }

  const topicsData = JSON.parse(fs.readFileSync(topicsPath, 'utf8')) as RawTopicsFile;
  const questionsData = JSON.parse(fs.readFileSync(questionsPath, 'utf8')) as RawQuestionsFile;

  await connectDB();

  // 1. Upsert default subject
  const subject = await Subject.findOneAndUpdate(
    { slug: DEFAULT_SUBJECT.slug },
    {
      ...DEFAULT_SUBJECT,
      totalTopics: topicsData.topics.length,
      totalQuestions: questionsData.questions.length
    },
    { upsert: true, new: true }
  );

  // 2. Upsert topics
  const topicByName = new Map<string, { _id: typeof subject._id; slug: string; name: string }>();

  for (const t of topicsData.topics) {
    const doc = await Topic.findOneAndUpdate(
      { slug: t.id },
      {
        subject: subject._id,
        subjectSlug: subject.slug,
        slug: t.id,
        name: t.name,
        nameHi: t.nameHi,
        category: t.category,
        icon: t.icon,
        order: t.order,
        questionCount: t.questionCount,
        difficultyCount: t.difficultyCount,
        needsReviewCount: t.needsReviewCount,
        pageRange: t.pageRange,
        isActive: true
      },
      { upsert: true, new: true }
    );
    topicByName.set(t.name, { _id: doc._id, slug: doc.slug, name: doc.name });
  }

  // 3. Upsert questions in batches with stable orderInTopic (1..N)
  const topicCounters = new Map<string, number>();
  const ops = questionsData.questions.map((q) => {
    const topicRef = topicByName.get(q.topic);
    if (!topicRef) {
      throw new Error(`Topic not found in topics.json for question ${q.id}: "${q.topic}"`);
    }

    const orderInTopic = (topicCounters.get(topicRef.slug) ?? 0) + 1;
    topicCounters.set(topicRef.slug, orderInTopic);

    return {
      updateOne: {
        filter: { questionId: q.id },
        update: {
          $set: {
            questionId: q.id,
            subject: subject._id,
            subjectSlug: subject.slug,
            topic: topicRef._id,
            topicSlug: topicRef.slug,
            topicName: topicRef.name,
            orderInTopic,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            difficulty: q.difficulty,
            page: q.page ?? null,
            needsReview: Boolean(q.needsReview),
            ...(q.reviewNote ? { reviewNote: q.reviewNote } : {})
          }
        },
        upsert: true
      }
    };
  });

  const BATCH_SIZE = 500;
  for (let i = 0; i < ops.length; i += BATCH_SIZE) {
    await Question.bulkWrite(ops.slice(i, i + BATCH_SIZE), { ordered: false });
  }

  console.log(
    `Seed complete: 1 subject, ${topicsData.topics.length} topics, ${questionsData.questions.length} questions.`
  );
  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
