import { sendError, sendJson } from "../../lib/http.js";

export function registerPracticeRoutes(router, practiceService) {
  router.get("/api/practice-problems", async ({ request }) => {
    return sendJson(request.response, 200, practiceService.getPracticeProblems());
  });

  router.get("/api/practice-problems/:problemId", async ({ request, params }) => {
    const problem = practiceService.getPracticeProblemById(params.problemId);
    if (!problem) {
      return sendError(request.response, 404, "Practice problem not found");
    }

    return sendJson(request.response, 200, problem);
  });

  router.post("/api/practice-problems", async ({ request, body }) => {
    return sendJson(request.response, 200, practiceService.createPracticeProblem(body));
  });
}
