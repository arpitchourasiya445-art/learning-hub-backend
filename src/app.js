import { createServer } from "node:http";
import { appConfig } from "./config/app.js";
import { initializeDatabaseConnection } from "./db/connection.js";
import { initializeSchema } from "./db/schema.js";
import { seedDatabase } from "./db/seed.js";
import { sendEmpty, sendError, parseRequestBody } from "./lib/http.js";
import { createRouter } from "./lib/router.js";
import { createAuthService } from "./modules/auth/auth.service.js";
import { registerAuthRoutes } from "./modules/auth/auth.routes.js";
import { createCoursesService } from "./modules/courses/courses.service.js";
import { registerCourseRoutes } from "./modules/courses/courses.routes.js";
import { createAssessmentsService } from "./modules/assessments/assessments.service.js";
import { registerAssessmentRoutes } from "./modules/assessments/assessments.routes.js";
import { createDatasetsService } from "./modules/datasets/datasets.service.js";
import { registerDatasetRoutes } from "./modules/datasets/datasets.routes.js";
import { createPracticeService } from "./modules/practice/practice.service.js";
import { registerPracticeRoutes } from "./modules/practice/practice.routes.js";
import { registerRootRoutes } from "./modules/root/root.routes.js";

const db = initializeDatabaseConnection(appConfig.dbPath);
initializeSchema(db);

const authService = createAuthService({ db, authConfig: appConfig.auth });
seedDatabase({
  db,
  dataDir: appConfig.dataDir,
  upsertDemoUser: authService.upsertDemoUser,
});

const coursesService = createCoursesService({ db });
const assessmentsService = createAssessmentsService({ db });
const datasetsService = createDatasetsService({ db });
const practiceService = createPracticeService({ db });

const router = createRouter();
registerRootRoutes(router);
registerAuthRoutes(router, authService);
registerCourseRoutes(router, coursesService);
registerAssessmentRoutes(router, assessmentsService);
registerDatasetRoutes(router, datasetsService);
registerPracticeRoutes(router, practiceService);

export function createAppServer() {
  return createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        sendEmpty(res, 204);
        return;
      }

      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const matchedRoute = router.match(req.method || "GET", url.pathname);

      if (!matchedRoute) {
        sendError(res, 404, "Not found");
        return;
      }

      const body = ["POST", "PUT", "PATCH"].includes(req.method || "")
        ? await parseRequestBody(req)
        : {};

      await matchedRoute.handler({
        params: matchedRoute.params,
        body,
        url,
        request: {
          raw: req,
          response: res,
          method: req.method || "GET",
          headers: req.headers,
          pathname: url.pathname,
        },
      });
    } catch (error) {
      console.error("[LearningHub] Request error:", error);
      sendError(res, 500, "Internal server error");
    }
  });
}

export function getRuntimeInfo() {
  return {
    port: appConfig.port,
    dbPath: appConfig.dbPath,
  };
}
