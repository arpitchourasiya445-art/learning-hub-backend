import { sendJson } from "../../lib/http.js";

export function registerRootRoutes(router) {
  router.get("/", async ({ request }) => {
    return sendJson(request.response, 200, {
      message: "Welcome to LearningHub Backend API",
    });
  });
}
