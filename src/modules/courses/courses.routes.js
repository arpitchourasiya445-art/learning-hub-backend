import { sendError, sendJson } from "../../lib/http.js";

export function registerCourseRoutes(router, coursesService) {
  router.get("/api/courses", async ({ request }) => {
    return sendJson(request.response, 200, coursesService.getCourses());
  });

  router.get("/api/courses/:courseId", async ({ request, params }) => {
    const course = coursesService.getCourseById(params.courseId);
    if (!course) {
      return sendError(request.response, 404, "Course not found");
    }

    return sendJson(request.response, 200, course);
  });
}
