import { sendError, sendJson } from "../../lib/http.js";

export function registerDatasetRoutes(router, datasetsService) {
  router.get("/api/datasets", async ({ request }) => {
    return sendJson(request.response, 200, datasetsService.getDatasets());
  });

  router.post("/api/datasets", async ({ request, body }) => {
    return sendJson(request.response, 200, datasetsService.upsertDataset(body));
  });

  router.delete("/api/datasets/:datasetId", async ({ request, params }) => {
    const result = datasetsService.deleteDataset(params.datasetId);
    if (result.error) {
      return sendError(request.response, result.error.status, result.error.detail);
    }

    return sendJson(request.response, 200, result.payload);
  });
}
