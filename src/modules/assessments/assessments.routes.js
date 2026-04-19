import { sendError, sendJson } from "../../lib/http.js";

export function registerAssessmentRoutes(router, assessmentsService) {
  router.get("/api/assessments", async ({ request }) => {
    return sendJson(request.response, 200, assessmentsService.getAssessments());
  });

  router.get("/api/assessments/:assessmentId", async ({ request, params }) => {
    const assessment = assessmentsService.getAssessmentById(params.assessmentId);
    if (!assessment) {
      return sendError(request.response, 404, "Assessment not found");
    }

    return sendJson(request.response, 200, assessment);
  });
}
