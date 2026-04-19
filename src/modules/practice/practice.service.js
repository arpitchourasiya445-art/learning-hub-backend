function parseJsonField(value, fallback) {
  if (value == null) return fallback;
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function serializePracticeProblem(problem) {
  return {
    id: problem.id,
    title: problem.title,
    difficulty: problem.difficulty,
    description: problem.description,
    instructions: problem.instructions,
    sample_input: problem.sample_input,
    expected_output: problem.expected_output,
    hints: parseJsonField(problem.hints, []),
    points: problem.points ?? 10,
    test_cases: parseJsonField(problem.test_cases, []),
    created_at: problem.created_at,
  };
}

function normalizePracticeProblem(body) {
  return {
    id: body.id,
    title: body.title,
    difficulty: body.difficulty,
    description: body.description,
    instructions: body.instructions ?? null,
    sample_input: body.sample_input ?? null,
    expected_output: body.expected_output ?? null,
    hints: Array.isArray(body.hints) ? body.hints : [],
    points: Number(body.points ?? 10),
    test_cases: Array.isArray(body.test_cases) ? body.test_cases : [],
  };
}

export function createPracticeService({ db }) {
  function getPracticeProblems() {
    return db
      .prepare("SELECT * FROM practice_problems ORDER BY difficulty, title")
      .all()
      .map(serializePracticeProblem);
  }

  function getPracticeProblemById(problemId) {
    const problem = db.prepare("SELECT * FROM practice_problems WHERE id = ?").get(problemId);
    return problem ? serializePracticeProblem(problem) : null;
  }

  function createPracticeProblem(body) {
    const problem = normalizePracticeProblem(body);

    db.prepare(
      `INSERT INTO practice_problems (
        id, title, difficulty, description, instructions, sample_input,
        expected_output, hints, points, test_cases, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      problem.id,
      problem.title,
      problem.difficulty,
      problem.description,
      problem.instructions,
      problem.sample_input,
      problem.expected_output,
      JSON.stringify(problem.hints),
      problem.points,
      JSON.stringify(problem.test_cases),
      new Date().toISOString(),
    );

    return problem;
  }

  return {
    createPracticeProblem,
    getPracticeProblemById,
    getPracticeProblems,
  };
}
