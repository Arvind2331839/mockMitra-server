import mongoose from 'mongoose';
import { findSubjectConfig, SUBJECT_COLLECTIONS } from '../../config/collections';
import { OptionId } from '../../models/question.model';
import { ApiError } from '../../utils/apiError';
import { buildPaginationMeta, escapeRegex } from '../../utils/pagination';
import { ListQuestionsQuery } from './question.validation';

type RawDoc = Record<string, unknown> & {
  questionId: string;
  subjectSlug: string;
  topicSlug: string;
  topic?: string;
  topicName?: string;
  orderInTopic: number;
  correctAnswer: OptionId;
};

async function resolveCollectionForTopic(topicSlug: string): Promise<string | null> {
  const db = mongoose.connection.db;
  if (!db) throw new ApiError(503, 'Database not ready');

  for (const cfg of SUBJECT_COLLECTIONS) {
    const exists = await db.collection(cfg.collection).findOne(
      { topicSlug },
      { projection: { _id: 1 } }
    );
    if (exists) return cfg.collection;
  }
  return null;
}

function buildFilter(query: ListQuestionsQuery, fixedTopicSlug?: string): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  const topicSlug = fixedTopicSlug ?? query.topic;
  if (topicSlug) filter.topicSlug = topicSlug;
  if (query.subject) filter.subjectSlug = query.subject;
  if (query.difficulty) filter.difficulty = query.difficulty;

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { 'question.en': regex },
      { 'question.hi': regex },
      { question: regex },
      { topic: regex },
      { 'options.en.text': regex },
      { 'options.hi.text': regex },
    ];
  }

  return filter;
}

function formatQuestionItem(doc: RawDoc, hideAnswer?: boolean) {
  const item: Record<string, unknown> = {
    _id: doc._id,
    questionId: doc.questionId,
    subjectSlug: doc.subjectSlug,
    topicSlug: doc.topicSlug,
    topicName: doc.topicName ?? doc.topic ?? doc.topicSlug,
    orderInTopic: doc.orderInTopic,
    question: doc.question,
    options: doc.options,
    difficulty: doc.difficulty,
    explanation: doc.explanation,
    page: doc.page ?? null,
    needsReview: Boolean(doc.needsReview),
  };
  if (!hideAnswer) {
    item.correctAnswer = doc.correctAnswer;
  }
  return item;
}

export async function listQuestions(query: ListQuestionsQuery, fixedTopicSlug?: string) {
  const db = mongoose.connection.db;
  if (!db) throw new ApiError(503, 'Database not ready');

  let collectionName: string | null = null;
  if (fixedTopicSlug) {
    collectionName = await resolveCollectionForTopic(fixedTopicSlug);
    if (!collectionName) {
      throw new ApiError(404, `Topic not found: ${fixedTopicSlug}`);
    }
  } else if (query.subject) {
    const cfg = findSubjectConfig(query.subject);
    if (!cfg) throw new ApiError(404, `Subject not found: ${query.subject}`);
    collectionName = cfg.collection;
  } else if (query.topic) {
    collectionName = await resolveCollectionForTopic(query.topic);
  }

  const targetCollections = collectionName
    ? [collectionName]
    : SUBJECT_COLLECTIONS.map((c) => c.collection);

  const filter = buildFilter(query, fixedTopicSlug);
  const skip = (query.page - 1) * query.limit;

  if (targetCollections.length === 1) {
    const col = db.collection<RawDoc>(targetCollections[0]);
    const [docs, total] = await Promise.all([
      col
        .find(filter)
        .sort({ orderInTopic: 1 })
        .skip(skip)
        .limit(query.limit)
        .toArray(),
      col.countDocuments(filter),
    ]);

    return {
      items: docs.map((d) => formatQuestionItem(d, query.hideAnswer)),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  const allMatches = (
    await Promise.all(
      targetCollections.map((name) =>
        db.collection<RawDoc>(name).find(filter).sort({ orderInTopic: 1 }).toArray()
      )
    )
  ).flat();

  const sliced = allMatches.slice(skip, skip + query.limit);
  return {
    items: sliced.map((d) => formatQuestionItem(d, query.hideAnswer)),
    meta: buildPaginationMeta(query.page, query.limit, allMatches.length),
  };
}

async function findQuestionInCollections(identifier: string): Promise<RawDoc> {
  const db = mongoose.connection.db;
  if (!db) throw new ApiError(503, 'Database not ready');

  const upper = identifier.toUpperCase();
  const isObjectId = mongoose.isValidObjectId(identifier);
  const filter: Record<string, unknown> = isObjectId
    ? { $or: [{ questionId: upper }, { _id: new mongoose.Types.ObjectId(identifier) }] }
    : { questionId: upper };

  for (const cfg of SUBJECT_COLLECTIONS) {
    const doc = await db.collection<RawDoc>(cfg.collection).findOne(filter);
    if (doc) return doc;
  }

  throw new ApiError(404, `Question not found: ${identifier}`);
}

export async function getQuestionWithNavigation(identifier: string, hideAnswer?: boolean) {
  const item = await findQuestionInCollections(identifier);
  const collectionName = await resolveCollectionForTopic(item.topicSlug);
  const db = mongoose.connection.db!;
  const col = db.collection<RawDoc>(collectionName ?? 'basic-maths');

  const [prevDoc, nextDoc, totalInTopic] = await Promise.all([
    col.findOne(
      { topicSlug: item.topicSlug, orderInTopic: item.orderInTopic - 1 },
      { projection: { questionId: 1 } }
    ),
    col.findOne(
      { topicSlug: item.topicSlug, orderInTopic: item.orderInTopic + 1 },
      { projection: { questionId: 1 } }
    ),
    col.countDocuments({ topicSlug: item.topicSlug }),
  ]);

  return {
    ...formatQuestionItem(item, hideAnswer),
    navigation: {
      currentIndex: item.orderInTopic,
      totalInTopic,
      hasPrev: Boolean(prevDoc),
      hasNext: Boolean(nextDoc),
      prevQuestionId: prevDoc?.questionId ?? null,
      nextQuestionId: nextDoc?.questionId ?? null,
    },
  };
}

export async function checkAnswer(identifier: string, selectedOption: OptionId) {
  const doc = await findQuestionInCollections(identifier);
  const isCorrect = doc.correctAnswer === selectedOption;

  return {
    questionId: doc.questionId,
    selectedOption,
    correctAnswer: doc.correctAnswer,
    isCorrect,
  };
}
