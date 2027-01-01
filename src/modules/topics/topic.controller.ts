import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { getTopicBySlug, listTopics } from './topic.service';
import { ListTopicsQuery } from './topic.validation';

export const handleListTopics = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await listTopics(req.query as unknown as ListTopicsQuery);
  sendSuccess(res, items, { meta });
});

export const handleListTopicsBySubject = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await listTopics(
    req.query as unknown as ListTopicsQuery,
    req.params.slug
  );
  sendSuccess(res, items, { meta });
});

export const handleGetTopic = asyncHandler(async (req: Request, res: Response) => {
  const topic = await getTopicBySlug(req.params.slug);
  sendSuccess(res, topic);
});
