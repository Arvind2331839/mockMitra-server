export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'MockMitra & Study Question Bank API',
    version: '1.0.0',
    description:
      'REST API for bilingual (English & Hindi) Study Question Bank and CBT Mock Tests backed by MongoDB (`testify` database).',
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service & database health status' },
    { name: 'Subjects', description: 'Subject listing and topic lookup' },
    { name: 'Topics', description: 'Topic listing and topic-wise questions' },
    { name: 'Questions', description: 'Question lookup and answer verification' },
    { name: 'Mock Test', description: 'CBT Mock Test summary and random question paper' },
  ],
  components: {
    schemas: {
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 80 },
          totalPages: { type: 'integer', example: 8 },
          hasNext: { type: 'boolean', example: true },
          hasPrev: { type: 'boolean', example: false },
          nextPage: { type: 'integer', nullable: true, example: 2 },
          prevPage: { type: 'integer', nullable: true, example: null },
        },
      },
      BilingualText: {
        type: 'object',
        properties: {
          en: { type: 'string', example: 'What is 20% of 500?' },
          hi: { type: 'string', example: '500 का 20% कितना है?' },
        },
      },
      BilingualOption: {
        type: 'object',
        properties: {
          optionId: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'], example: 'B' },
          text: { type: 'string', example: '100' },
        },
      },
      Subject: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: 'basic-maths' },
          slug: { type: 'string', example: 'basic-maths' },
          name: { type: 'string', example: 'Basic Maths' },
          nameHi: { type: 'string', example: 'बेसिक गणित' },
          description: { type: 'string' },
          order: { type: 'integer', example: 1 },
          totalTopics: { type: 'integer', example: 25 },
          totalQuestions: { type: 'integer', example: 1865 },
        },
      },
      Topic: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: 'number-system' },
          slug: { type: 'string', example: 'number-system' },
          subjectSlug: { type: 'string', example: 'basic-maths' },
          name: { type: 'string', example: 'Number System' },
          nameHi: { type: 'string', example: 'Number System' },
          category: { type: 'string', example: 'Basic Maths' },
          order: { type: 'integer', example: 1 },
          questionCount: { type: 'integer', example: 80 },
          difficultyCount: {
            type: 'object',
            properties: {
              Easy: { type: 'integer', example: 30 },
              Medium: { type: 'integer', example: 40 },
              Hard: { type: 'integer', example: 10 },
            },
          },
        },
      },
      Question: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          questionId: { type: 'string', example: 'GK-001' },
          subjectSlug: { type: 'string', example: 'general-knowledge' },
          topicSlug: { type: 'string', example: 'general-studies' },
          topicName: { type: 'string', example: 'General Studies' },
          orderInTopic: { type: 'integer', example: 1 },
          difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
          question: { $ref: '#/components/schemas/BilingualText' },
          options: {
            type: 'object',
            properties: {
              en: {
                type: 'array',
                items: { $ref: '#/components/schemas/BilingualOption' },
              },
              hi: {
                type: 'array',
                items: { $ref: '#/components/schemas/BilingualOption' },
              },
            },
          },
          correctAnswer: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E'] },
          explanation: { $ref: '#/components/schemas/BilingualText' },
        },
      },
      CheckAnswerRequest: {
        type: 'object',
        required: ['selectedOption'],
        properties: {
          selectedOption: {
            type: 'string',
            enum: ['A', 'B', 'C', 'D', 'E'],
            example: 'B',
          },
        },
      },
      CheckAnswerResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: {
            type: 'object',
            properties: {
              questionId: { type: 'string', example: 'GK-001' },
              selectedOption: { type: 'string', example: 'B' },
              correctAnswer: { type: 'string', example: 'A' },
              isCorrect: { type: 'boolean', example: false },
            },
          },
        },
      },
    },
  },
  paths: {
    '/api/v1/health': {
      get: {
        tags: ['Health'],
        summary: 'API & MongoDB health check',
        responses: {
          200: {
            description: 'Server and DB status',
          },
        },
      },
    },
    '/api/v1/subjects': {
      get: {
        tags: ['Subjects'],
        summary: 'List all available subjects',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'Paginated list of subjects',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Subject' },
                    },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/subjects/{slug}': {
      get: {
        tags: ['Subjects'],
        summary: 'Get a single subject by slug',
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'basic-maths' },
          },
        ],
        responses: {
          200: { description: 'Subject details' },
          404: { description: 'Subject not found' },
        },
      },
    },
    '/api/v1/subjects/{slug}/topics': {
      get: {
        tags: ['Subjects'],
        summary: 'List all topics for a subject (used in left sidebar)',
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'basic-maths' },
          },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: 'List of topics for the subject',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Topic' },
                    },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          404: { description: 'Subject not found' },
        },
      },
    },
    '/api/v1/topics': {
      get: {
        tags: ['Topics'],
        summary: 'List topics across all subjects or filter by subject',
        parameters: [
          { name: 'subject', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Paginated list of topics' },
        },
      },
    },
    '/api/v1/topics/{slug}': {
      get: {
        tags: ['Topics'],
        summary: 'Get a single topic by slug',
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'number-system' },
          },
        ],
        responses: {
          200: { description: 'Topic details' },
          404: { description: 'Topic not found' },
        },
      },
    },
    '/api/v1/topics/{slug}/questions': {
      get: {
        tags: ['Topics'],
        summary: 'List paginated questions for a topic',
        parameters: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'number-system' },
          },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          {
            name: 'difficulty',
            in: 'query',
            schema: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
          },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'hideAnswer', in: 'query', schema: { type: 'boolean', default: false } },
        ],
        responses: {
          200: {
            description: 'Paginated questions in the topic',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Question' },
                    },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          404: { description: 'Topic not found' },
        },
      },
    },
    '/api/v1/questions': {
      get: {
        tags: ['Questions'],
        summary: 'Search and filter questions globally across subjects',
        parameters: [
          { name: 'subject', in: 'query', schema: { type: 'string' } },
          { name: 'topic', in: 'query', schema: { type: 'string' } },
          {
            name: 'difficulty',
            in: 'query',
            schema: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
          },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: { description: 'Paginated list of matching questions' },
        },
      },
    },
    '/api/v1/questions/{questionId}': {
      get: {
        tags: ['Questions'],
        summary: 'Get a single question with prev/next navigation',
        parameters: [
          {
            name: 'questionId',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'GK-001' },
          },
          { name: 'hideAnswer', in: 'query', schema: { type: 'boolean', default: false } },
        ],
        responses: {
          200: { description: 'Question with navigation metadata' },
          404: { description: 'Question not found' },
        },
      },
    },
    '/api/v1/questions/{questionId}/check': {
      post: {
        tags: ['Questions'],
        summary: 'Check user selected option against correctAnswer',
        parameters: [
          {
            name: 'questionId',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'GK-001' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CheckAnswerRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Answer verification result',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CheckAnswerResponse' },
              },
            },
          },
          404: { description: 'Question not found' },
        },
      },
    },
    '/api/v1/mock-test/summary': {
      get: {
        tags: ['Mock Test'],
        summary: 'Get live question pool counts per subject for CBT Mock Test',
        responses: {
          200: { description: 'Question counts per subject and total pool size' },
        },
      },
    },
    '/api/v1/mock-test/questions': {
      get: {
        tags: ['Mock Test'],
        summary: 'Generate a randomized bilingual CBT Mock Test paper',
        parameters: [
          {
            name: 'perSubject',
            in: 'query',
            schema: { type: 'integer', default: 25, minimum: 1, maximum: 100 },
          },
        ],
        responses: {
          200: { description: 'Randomized bilingual questions across all 4 mock test subjects' },
        },
      },
    },
  },
};
