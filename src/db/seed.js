import { readJsonFile } from "../lib/files.js";

export function seedDatabase({ db, dataDir, upsertDemoUser }) {
  seedCourses(db, dataDir);
  seedAssessments(db, dataDir);
  seedDatasets(db, dataDir);
  seedPracticeProblems(db, dataDir);
  seedUsers(upsertDemoUser);
}

function seedCourses(db, dataDir) {
  const courses = readJsonFile(dataDir, "courses.json");
  const upsertCourse = db.prepare(`
    INSERT INTO courses (id, title, icon, color, level, duration, description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      icon = excluded.icon,
      color = excluded.color,
      level = excluded.level,
      duration = excluded.duration,
      description = excluded.description
  `);
  const upsertLesson = db.prepare(`
    INSERT INTO lessons (id, course_id, title, editorId, editorLang, editorCode, editorHint, content)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      course_id = excluded.course_id,
      title = excluded.title,
      editorId = excluded.editorId,
      editorLang = excluded.editorLang,
      editorCode = excluded.editorCode,
      editorHint = excluded.editorHint,
      content = excluded.content
  `);

  for (const course of courses) {
    upsertCourse.run(
      course.id,
      course.title,
      course.icon,
      course.color,
      course.level,
      course.duration,
      course.description,
    );

    for (const lesson of course.lessons || []) {
      upsertLesson.run(
        lesson.id,
        course.id,
        lesson.title,
        lesson.editorId ?? null,
        lesson.editorLang ?? null,
        lesson.editorCode ?? null,
        lesson.editorHint ?? null,
        JSON.stringify(lesson.content ?? null),
      );
    }
  }
}

function seedAssessments(db, dataDir) {
  const assessments = readJsonFile(dataDir, "assessments.json");
  const upsertAssessment = db.prepare(`
    INSERT INTO assessments (id, course_id, title, icon, color)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      course_id = excluded.course_id,
      title = excluded.title,
      icon = excluded.icon,
      color = excluded.color
  `);
  const deleteQuestions = db.prepare("DELETE FROM questions WHERE assessment_id = ?");
  const insertQuestion = db.prepare("INSERT INTO questions (assessment_id, q, options, correct) VALUES (?, ?, ?, ?)");

  for (const assessment of assessments) {
    upsertAssessment.run(
      assessment.id,
      assessment.courseId ?? null,
      assessment.title,
      assessment.icon,
      assessment.color,
    );
    deleteQuestions.run(assessment.id);

    for (const question of assessment.questions || []) {
      insertQuestion.run(
        assessment.id,
        question.q,
        JSON.stringify(question.options ?? []),
        question.correct,
      );
    }
  }
}

function seedDatasets(db, dataDir) {
  const datasets = readJsonFile(dataDir, "datasets.json");
  const upsertDataset = db.prepare(`
    INSERT INTO datasets (
      id, name, description, format, size, rows_count, columns_count, tags, uploadDate, uploadedBy
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      format = excluded.format,
      size = excluded.size,
      rows_count = excluded.rows_count,
      columns_count = excluded.columns_count,
      tags = excluded.tags,
      uploadDate = excluded.uploadDate,
      uploadedBy = excluded.uploadedBy
  `);

  for (const dataset of datasets) {
    upsertDataset.run(
      dataset.id,
      dataset.name,
      dataset.description,
      dataset.format,
      dataset.size,
      String(dataset.rows ?? "N/A"),
      String(dataset.columns ?? "N/A"),
      JSON.stringify(dataset.tags ?? []),
      dataset.uploadDate,
      dataset.uploadedBy ?? "Admin",
    );
  }
}

function seedPracticeProblems(db, dataDir) {
  const problems = readJsonFile(dataDir, "practice_problems.json");
  const existingIds = new Set(
    db.prepare("SELECT id FROM practice_problems").all().map((row) => row.id),
  );
  const insertProblem = db.prepare(`
    INSERT INTO practice_problems (
      id, title, difficulty, description, instructions, sample_input,
      expected_output, hints, points, test_cases, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const problem of problems) {
    if (existingIds.has(problem.id)) continue;

    insertProblem.run(
      problem.id,
      problem.title,
      problem.difficulty,
      problem.description,
      problem.instructions ?? null,
      problem.sample_input ?? null,
      problem.expected_output ?? null,
      JSON.stringify(problem.hints ?? []),
      problem.points ?? 10,
      JSON.stringify(problem.test_cases ?? []),
      new Date().toISOString(),
    );
  }
}

function seedUsers(upsertDemoUser) {
  upsertDemoUser({
    username: "admin",
    email: "admin@learninghub.com",
    password: "admin123",
    role: "admin",
    avatar: "AD",
  });

  upsertDemoUser({
    username: "learner",
    email: "learner@learninghub.com",
    password: "learner123",
    role: "learner",
    avatar: "LN",
  });
}
