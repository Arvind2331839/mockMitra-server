import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { getSubjectBySlug, listSubjects } from './subject.service';
import { ListSubjectsQuery } from './subject.validation';

export const handleListSubjects = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await listSubjects(req.query as unknown as ListSubjectsQuery);
  sendSuccess(res, items, { meta });
});

export const handleGetSubject = asyncHandler(async (req: Request, res: Response) => {
  const subject = await getSubjectBySlug(req.params.slug);
  sendSuccess(res, subject);
});
