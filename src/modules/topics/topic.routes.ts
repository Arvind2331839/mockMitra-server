import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware';
import { listQuestionsQuerySchema } from '../questions/question.validation';
import { handleListQuestionsByTopic } from '../questions/question.controller';
import { handleGetTopic, handleListTopics } from './topic.controller';
import { listTopicsQuerySchema, topicSlugParamSchema } from './topic.validation';

const router = Router();

// GET /api/v1/topics
router.get('/', validate({ query: listTopicsQuerySchema }), handleListTopics);

// GET /api/v1/topics/:slug
router.get('/:slug', validate({ params: topicSlugParamSchema }), handleGetTopic);

// GET /api/v1/topics/:slug/questions  (use ?page=1&limit=1 for one-by-one Next/Prev view)
router.get(
  '/:slug/questions',
  validate({ params: topicSlugParamSchema, query: listQuestionsQuerySchema }),
  handleListQuestionsByTopic
);

export const topicRoutes = router;
