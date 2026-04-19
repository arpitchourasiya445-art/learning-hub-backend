function parseJsonField(value, fallback) {
  if (value == null) return fallback;
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function serializeLesson(lesson) {
  return {
    id: lesson.id,
    course_id: lesson.course_id,
    title: lesson.title,
    editorId: lesson.editorId,
    editorLang: lesson.editorLang,
    editorCode: lesson.editorCode,
    editorHint: lesson.editorHint,
    content: parseJsonField(lesson.content, null),
  };
}

export function createCoursesService({ db }) {
  function getCourses() {
    return db.prepare("SELECT * FROM courses ORDER BY title").all().map((course) => ({
      ...course,
      lessons: db
        .prepare("SELECT * FROM lessons WHERE course_id = ? ORDER BY id")
        .all(course.id)
        .map(serializeLesson),
    }));
  }

  function getCourseById(courseId) {
    const course = db.prepare("SELECT * FROM courses WHERE id = ?").get(courseId);
    if (!course) return null;

    return {
      ...course,
      lessons: db
        .prepare("SELECT * FROM lessons WHERE course_id = ? ORDER BY id")
        .all(course.id)
        .map(serializeLesson),
    };
  }

  return {
    getCourseById,
    getCourses,
  };
}
