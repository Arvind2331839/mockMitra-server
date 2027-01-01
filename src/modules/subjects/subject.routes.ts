import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware';
import { listTopicsQuerySchema } from '../topics/topic.validation';
import { handleListTopicsBySubject } from '../topics/topic.controller';
import { handleGetSubject, handleListSubjects } from './subject.controller';
import { listSubjectsQuerySchema, subjectSlugParamSchema } from './subject.validation';

const router = Router();

// GET /api/v1/subjects
router.get('/', validate({ query: listSubjectsQuerySchema }), handleListSubjects);

// GET /api/v1/subjects/:slug
router.get('/:slug', validate({ params: subjectSlugParamSchema }), handleGetSubject);

// GET /api/v1/subjects/:slug/topics  (for left sidebar after clicking a subject)
router.get(
  '/:slug/topics',
  validate({ params: subjectSlugParamSchema, query: listTopicsQuerySchema }),
  handleListTopicsBySubject
);

export const subjectRoutes = router;
