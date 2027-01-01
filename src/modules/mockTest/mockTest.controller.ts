import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { getMockTestQuestions, getMockTestSummary } from './mockTest.service';

export const handleGetMockTestSummary = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await getMockTestSummary();
    sendSuccess(res, data);
  }
);

export const handleGetMockTestQuestions = asyncHandler(
  async (req: Request, res: Response) => {
    const rawPerSubject = Number(req.query.perSubject ?? 25);
    const perSubject = Number.isFinite(rawPerSubject) ? rawPerSubject : 25;
    const questions = await getMockTestQuestions(perSubject);
    sendSuccess(res, questions, {
      meta: { total: questions.length, perSubject },
    });
  }
);
