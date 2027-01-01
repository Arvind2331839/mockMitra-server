import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware';
import {
  handleCheckAnswer,
  handleGetQuestion,
  handleListQuestions
} from './question.controller';
import {
  checkAnswerBodySchema,
  getQuestionQuerySchema,
  listQuestionsQuerySchema,
  questionIdParamSchema
} from './question.validation';

const router = Router();

// GET /api/v1/questions  (global search, filter, paginate)
router.get('/', validate({ query: listQuestionsQuerySchema }), handleListQuestions);

// GET /api/v1/questions/:questionId  (single question + prev/next navigation)
router.get(
  '/:questionId',
  validate({ params: questionIdParamSchema, query: getQuestionQuerySchema }),
  handleGetQuestion
);

// POST /api/v1/questions/:questionId/check  (verify user's selected option)
router.post(
  '/:questionId/check',
  validate({ params: questionIdParamSchema, body: checkAnswerBodySchema }),
  handleCheckAnswer
);

export const questionRoutes = router;
