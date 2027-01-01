# Aptitude Quiz API

Modular REST API built with **TypeScript**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)** for:
1. Showing **subjects** below the header
2. Showing **topics** in the left sidebar when a subject is selected
3. Showing **questions one by one** with **Previous** and **Next** navigation
4. Fast **pagination**, **search**, and **difficulty filtering**

## Folder Structure

```text
api/
├── src/
│   ├── config/          # env validation (zod) & MongoDB connection
│   ├── middlewares/     # rate limit, zod validator, 404 & error handler
│   ├── models/          # Subject, Topic, Question Mongoose models + indexes
│   ├── modules/
│   │   ├── health/      # GET /api/v1/health
│   │   ├── subjects/    # GET /api/v1/subjects, /:slug, /:slug/topics
│   │   ├── topics/      # GET /api/v1/topics, /:slug, /:slug/questions
│   │   └── questions/   # GET /api/v1/questions, /:questionId, POST /:questionId/check
│   ├── scripts/
│   │   └── seed.ts      # Imports ../topics.json & ../Question.json idempotently
│   ├── utils/           # ApiError, sendSuccess, asyncHandler, pagination
│   ├── app.ts           # Express app setup
│   └── server.ts        # Entry point + graceful shutdown
├── .env.example
├── package.json
└── tsconfig.json
```

## Setup

```bash
cd api
npm install
copy .env.example .env    # update MONGO_URI if using Atlas
npm run seed              # loads ../topics.json & ../Question.json into MongoDB
npm run dev               # development server on http://localhost:5000
```

Production build:

```bash
npm run build
npm start
```

## API Endpoints

### Health
- `GET /api/v1/health`

### Subjects (Header Bar)
- `GET /api/v1/subjects?page=1&limit=20&search=aptitude`
- `GET /api/v1/subjects/:slug`

### Topics (Left Sidebar)
- `GET /api/v1/subjects/:slug/topics?page=1&limit=50&category=Arithmetic&search=percent`
- `GET /api/v1/topics?subject=quantitative-aptitude&category=&search=&page=1&limit=50`
- `GET /api/v1/topics/:slug`

### Questions (One-by-One Viewer + Search)
- **Topic questions (use `limit=1` for Next/Previous UI):**
  `GET /api/v1/topics/:slug/questions?page=1&limit=1&difficulty=Easy&search=&hideAnswer=true&includeReview=true`
  Returns:
  ```json
  {
    "success": true,
    "data": [ { "questionId": "Q001", "orderInTopic": 1, "question": "...", "options": [...] } ],
    "meta": {
      "page": 1,
      "limit": 1,
      "total": 80,
      "totalPages": 80,
      "hasNext": true,
      "hasPrev": false,
      "nextPage": 2,
      "prevPage": null
    }
  }
  ```
- **Global search across all questions:**
  `GET /api/v1/questions?search=प्रतिशत&subject=&topic=&difficulty=&page=1&limit=10`
- **Single question with direct `prevQuestionId` / `nextQuestionId`:**
  `GET /api/v1/questions/:questionId?hideAnswer=true`
- **Check selected answer server-side:**
  `POST /api/v1/questions/:questionId/check`
  Body: `{ "selectedOption": "B" }`
  Returns: `{ "success": true, "data": { "questionId": "Q001", "selectedOption": "B", "correctAnswer": "B", "isCorrect": true } }`

## Production Features Included
- `helmet`, `cors`, `compression`, `express-rate-limit`, `morgan`
- Strict Zod validation for env vars, params, query strings, and request bodies
- Compound & text indexes (with `default_language: 'none'` for Hindi search accuracy)
- `.lean()` queries & `Promise.all` parallel count/find for fast pagination
- Centralized error handler (CastError, ValidationError, ApiError, 404)
- Graceful shutdown on `SIGINT`/`SIGTERM`
- Idempotent upsert-based seed script (safe to run multiple times)
