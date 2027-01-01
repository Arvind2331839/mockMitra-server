import mongoose from 'mongoose';

type OptionId = 'A' | 'B' | 'C' | 'D' | 'E';

interface BilingualQuestionDoc {
  questionId: string;
  subject: string;
  topic: string;
  difficulty: string;
  question: { en: string; hi: string };
  options: {
    en: Array<{ optionId: OptionId; text: string }>;
    hi: Array<{ optionId: OptionId; text: string }>;
  };
  correctAnswer: OptionId;
  explanation?: { en: string; hi: string };
}

const SUBJECT_COLLECTIONS = [
  { subject: 'General Knowledge', collection: 'general_knowledge' },
  { subject: 'General English', collection: 'general_english' },
  { subject: 'Quantitative Aptitude', collection: 'quantitative_aptitude' },
  { subject: 'General Agriculture', collection: 'general_agriculture' },
] as const;

const OPTION_IDS: OptionId[] = ['A', 'B', 'C', 'D', 'E'];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function getMockTestSummary() {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('Database connection is not ready');
  }

  const counts = await Promise.all(
    SUBJECT_COLLECTIONS.map(async ({ subject, collection }) => {
      const count = await db.collection(collection).countDocuments();
      return [subject, count] as const;
    })
  );

  const summary = Object.fromEntries(counts) as Record<string, number>;
  const totalQuestions = counts.reduce((acc, [, count]) => acc + count, 0);

  return { summary, totalQuestions };
}

export async function getMockTestQuestions(perSubject = 25) {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('Database connection is not ready');
  }

  const safeLimit = Math.min(Math.max(perSubject, 1), 100);
  const allQuestions: Array<Record<string, unknown>> = [];
  let globalIndex = 0;

  for (const { subject, collection } of SUBJECT_COLLECTIONS) {
    const docs = (await db
      .collection<BilingualQuestionDoc>(collection)
      .aggregate([{ $sample: { size: safeLimit } }])
      .toArray()) as BilingualQuestionDoc[];

    for (const doc of docs) {
      globalIndex += 1;
      const enOpts = doc.options?.en ?? [];
      const hiOpts = doc.options?.hi ?? [];
      const hiById = new Map(hiOpts.map((o) => [o.optionId, o.text]));

      const pairedOptions = enOpts.map((opt) => ({
        originalId: opt.optionId,
        text: {
          en: opt.text,
          hi: hiById.get(opt.optionId) || opt.text,
        },
      }));

      const shuffled = shuffleArray(pairedOptions);
      let newCorrectAnswer: OptionId = doc.correctAnswer;

      const finalOptions = shuffled.map((opt, idx) => {
        const assignedId = OPTION_IDS[idx] ?? opt.originalId;
        if (opt.originalId === doc.correctAnswer) {
          newCorrectAnswer = assignedId;
        }
        return {
          id: assignedId,
          text: opt.text,
        };
      });

      allQuestions.push({
        id: doc.questionId,
        subject,
        topic: doc.topic,
        difficulty: doc.difficulty,
        question: doc.question,
        options: finalOptions,
        correctAnswer: newCorrectAnswer,
        explanation: doc.explanation ?? { en: '', hi: '' },
        questionNumber: globalIndex,
      });
    }
  }

  return allQuestions;
}
