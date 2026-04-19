import { sendError, sendJson } from "../../lib/http.js";

export function registerAuthRoutes(router, authService) {
  router.post("/api/auth/register", async ({ request, body }) => {
    const result = authService.registerUser(body);
    if (result.error) {
      return sendError(request.response, result.error.status, result.error.detail, result.error.headers);
    }

    return sendJson(request.response, 200, result.user);
  });

  router.post("/api/auth/token", async ({ request, body }) => {
    const result = authService.loginUser(body);
    if (result.error) {
      return sendError(request.response, result.error.status, result.error.detail, result.error.headers);
    }

    return sendJson(request.response, 200, result.token);
  });

  router.get("/api/auth/me", async ({ request }) => {
    const auth = authService.authenticateRequest(request.raw);
    if (auth.error) {
      return sendError(request.response, auth.error.status, auth.error.detail, auth.error.headers);
    }

    return sendJson(request.response, 200, authService.serializeUser(auth.user));
  });

  router.post("/api/auth/forgot-password", async ({ request, body }) => {
    const result = authService.requestPasswordReset(body.email);
    if (result.error) {
      return sendError(request.response, result.error.status, result.error.detail);
    }

    console.log(`[LearningHub] Reset code for ${body.email}: ${result.resetCode}`);
    return sendJson(request.response, 200, result.payload);
  });

  router.post("/api/auth/verify-reset-code", async ({ request, body }) => {
    if (!authService.verifyResetCode(body.email, body.resetCode)) {
      return sendError(request.response, 400, "Invalid or expired reset code");
    }

    return sendJson(request.response, 200, { message: "Reset code is valid" });
  });

  router.post("/api/auth/reset-password", async ({ request, body }) => {
    const result = authService.resetPassword(body);
    if (result.error) {
      return sendError(request.response, result.error.status, result.error.detail);
    }

    return sendJson(request.response, 200, result.payload);
  });

  router.put("/api/auth/profile/update", async ({ request, body }) => {
    const auth = authService.authenticateRequest(request.raw);
    if (auth.error) {
      return sendError(request.response, auth.error.status, auth.error.detail, auth.error.headers);
    }

    const result = authService.updateProfile(auth.user, body);
    if (result.error) {
      return sendError(request.response, result.error.status, result.error.detail);
    }

    return sendJson(request.response, 200, result.payload);
  });
}
