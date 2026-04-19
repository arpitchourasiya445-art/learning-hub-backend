# LearningHub Backend

This backend now runs on Node.js instead of FastAPI.

## Scripts

- `npm run dev` starts the server with watch mode on `http://127.0.0.1:3001`
- `npm start` starts the production server

## Notes

- The server keeps using `backend/learninghub.db`
- Seed data still comes from `backend/data`
- The previous FastAPI implementation was archived to `legacy/fastapi-backend`
- Demo accounts are recreated on startup:
  - `admin / admin123`
  - `learner / learner123`

## Structure

- `server.js`: thin startup file
- `src/app.js`: app assembly and route wiring
- `src/config/`: environment and runtime config
- `src/db/`: database connection, schema, and seed setup
- `src/lib/`: shared HTTP/router/file helpers
- `src/modules/`: feature folders for auth, courses, assessments, datasets, and practice
