function parseJsonField(value, fallback) {
  if (value == null) return fallback;
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function serializeQuestion(question) {
  return {
    id: question.id,
    assessment_id: question.assessment_id,
    q: question.q,
    options: parseJsonField(question.options, []),
    correct: question.correct,
  };
}

export function createAssessmentsService({ db }) {
  function serializeAssessment(assessment) {
    return {
      id: assessment.id,
      course_id: assessment.course_id,
      title: assessment.title,
      icon: assessment.icon,
      color: assessment.color,
      questions: db
        .prepare("SELECT * FROM questions WHERE assessment_id = ? ORDER BY id")
        .all(assessment.id)
        .map(serializeQuestion),
    };
  }

  function getAssessments() {
    return db.prepare("SELECT * FROM assessments ORDER BY title").all().map(serializeAssessment);
  }

  function getAssessmentById(assessmentId) {
    const assessment = db.prepare("SELECT * FROM assessments WHERE id = ?").get(assessmentId);
    return assessment ? serializeAssessment(assessment) : null;
  }

  return {
    getAssessmentById,
    getAssessments,
  };
}
