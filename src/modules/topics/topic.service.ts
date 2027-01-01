import mongoose from 'mongoose';
import { findSubjectConfig, SUBJECT_COLLECTIONS } from '../../config/collections';
import { ApiError } from '../../utils/apiError';
import { buildPaginationMeta } from '../../utils/pagination';
import { ListTopicsQuery } from './topic.validation';

interface AggregatedTopic {
  _id: string;
  slug: string;
  subjectSlug: string;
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
  pageRange: { start: number | null; end: number | null };
}

async function aggregateTopicsFromCollection(
  collectionName: string,
  subjectSlug: string,
  subjectName: string
): Promise<AggregatedTopic[]> {
  const db = mongoose.connection.db;
  if (!db) throw new ApiError(503, 'Database not ready');

  const rows = await db
    .collection(collectionName)
    .aggregate([
      {
        $group: {
          _id: '$topicSlug',
          name: { $first: '$topic' },
          questionCount: { $sum: 1 },
          easyCount: {
            $sum: { $cond: [{ $eq: ['$difficulty', 'Easy'] }, 1, 0] },
          },
          mediumCount: {
            $sum: { $cond: [{ $eq: ['$difficulty', 'Medium'] }, 1, 0] },
          },
          hardCount: {
            $sum: { $cond: [{ $eq: ['$difficulty', 'Hard'] }, 1, 0] },
          },
          firstId: { $min: '$_id' },
        },
      },
      { $sort: { firstId: 1 } },
    ])
    .toArray();

  return rows.map((row, idx) => ({
    _id: String(row._id),
    slug: String(row._id),
    subjectSlug,
    name: String(row.name || row._id),
    nameHi: String(row.name || row._id),
    category: subjectName,
    icon: 'book',
    order: idx + 1,
    questionCount: Number(row.questionCount ?? 0),
    difficultyCount: {
      Easy: Number(row.easyCount ?? 0),
      Medium: Number(row.mediumCount ?? 0),
      Hard: Number(row.hardCount ?? 0),
    },
    needsReviewCount: 0,
    pageRange: { start: null, end: null },
  }));
}

export async function listTopics(query: ListTopicsQuery, fixedSubjectSlug?: string) {
  const subjectSlug = fixedSubjectSlug ?? query.subject;
  let allTopics: AggregatedTopic[] = [];

  if (subjectSlug) {
    const cfg = findSubjectConfig(subjectSlug);
    if (!cfg) {
      throw new ApiError(404, `Subject not found: ${subjectSlug}`);
    }
    allTopics = await aggregateTopicsFromCollection(cfg.collection, cfg.slug, cfg.name);
  } else {
    const perSubject = await Promise.all(
      SUBJECT_COLLECTIONS.map((cfg) =>
        aggregateTopicsFromCollection(cfg.collection, cfg.slug, cfg.name)
      )
    );
    allTopics = perSubject.flat();
  }

  const searchTerm = query.search?.trim().toLowerCase();
  const filtered = searchTerm
    ? allTopics.filter(
        (t) =>
          t.name.toLowerCase().includes(searchTerm) ||
          t.category.toLowerCase().includes(searchTerm)
      )
    : allTopics;

  return {
    items: filtered,
    meta: buildPaginationMeta(1, Math.max(filtered.length, 1), filtered.length),
  };
}

export async function getTopicBySlug(slug: string) {
  for (const cfg of SUBJECT_COLLECTIONS) {
    const topics = await aggregateTopicsFromCollection(cfg.collection, cfg.slug, cfg.name);
    const match = topics.find((t) => t.slug === slug.toLowerCase());
    if (match) return match;
  }
  throw new ApiError(404, `Topic not found: ${slug}`);
}
