import mongoose from 'mongoose';
import { findSubjectConfig, SUBJECT_COLLECTIONS } from '../../config/collections';
import { ApiError } from '../../utils/apiError';
import { buildPaginationMeta } from '../../utils/pagination';
import { ListSubjectsQuery } from './subject.validation';

export async function listSubjects(query: ListSubjectsQuery) {
  const db = mongoose.connection.db;
  if (!db) {
    throw new ApiError(503, 'Database not ready');
  }

  const allItems = await Promise.all(
    SUBJECT_COLLECTIONS.map(async (cfg) => {
      const col = db.collection(cfg.collection);
      const [totalQuestions, topicSlugs] = await Promise.all([
        col.countDocuments(),
        col.distinct('topicSlug'),
      ]);
      return {
        _id: cfg.slug,
        slug: cfg.slug,
        name: cfg.name,
        nameHi: cfg.nameHi,
        description: cfg.description,
        order: cfg.order,
        totalTopics: topicSlugs.length,
        totalQuestions,
      };
    })
  );

  const nonEmpty = allItems.filter((item) => item.totalQuestions > 0);
  const searchTerm = query.search?.trim().toLowerCase();
  const filtered = searchTerm
    ? nonEmpty.filter(
        (s) =>
          s.name.toLowerCase().includes(searchTerm) ||
          s.nameHi.toLowerCase().includes(searchTerm) ||
          s.description.toLowerCase().includes(searchTerm)
      )
    : nonEmpty;

  return {
    items: filtered,
    meta: buildPaginationMeta(1, Math.max(filtered.length, 1), filtered.length),
  };
}

export async function getSubjectBySlug(slug: string) {
  const cfg = findSubjectConfig(slug);
  if (!cfg) {
    throw new ApiError(404, `Subject not found: ${slug}`);
  }

  const db = mongoose.connection.db;
  if (!db) {
    throw new ApiError(503, 'Database not ready');
  }

  const col = db.collection(cfg.collection);
  const [totalQuestions, topicSlugs] = await Promise.all([
    col.countDocuments(),
    col.distinct('topicSlug'),
  ]);

  return {
    _id: cfg.slug,
    slug: cfg.slug,
    name: cfg.name,
    nameHi: cfg.nameHi,
    description: cfg.description,
    order: cfg.order,
    totalTopics: topicSlugs.length,
    totalQuestions,
  };
}
