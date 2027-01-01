import { Router } from 'express';
import {
  handleGetMockTestQuestions,
  handleGetMockTestSummary,
} from './mockTest.controller';

const router = Router();

// GET /api/v1/mock-test/summary
router.get('/summary', handleGetMockTestSummary);

// GET /api/v1/mock-test/questions?perSubject=25
router.get('/questions', handleGetMockTestQuestions);

export const mockTestRoutes = router;
