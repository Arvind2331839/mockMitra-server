import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { checkAnswer, getQuestionWithNavigation, listQuestions } from './question.service';
import {
  CheckAnswerBody,
  GetQuestionQuery,
  ListQuestionsQuery
} from './question.validation';

export const handleListQuestions = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await listQuestions(req.query as unknown as ListQuestionsQuery);
  sendSuccess(res, items, { meta });
});

export const handleListQuestionsByTopic = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await listQuestions(
    req.query as unknown as ListQuestionsQuery,
    req.params.slug
  );
  sendSuccess(res, items, { meta });
});

export const handleGetQuestion = asyncHandler(async (req: Request, res: Response) => {
  const { hideAnswer } = req.query as unknown as GetQuestionQuery;
  const question = await getQuestionWithNavigation(req.params.questionId, hideAnswer);
  sendSuccess(res, question);
});

export const handleCheckAnswer = asyncHandler(async (req: Request, res: Response) => {
  const { selectedOption } = req.body as CheckAnswerBody;
  const result = await checkAnswer(req.params.questionId, selectedOption);
  sendSuccess(res, result);
});
