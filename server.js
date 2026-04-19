import { createAppServer, getRuntimeInfo } from "./src/app.js";

const { port, dbPath } = getRuntimeInfo();
const server = createAppServer();

server.listen(port, "0.0.0.0", () => {
  console.log(`[LearningHub] Node backend running on http://127.0.0.1:${port}`);
  console.log(`[LearningHub] SQLite database: ${dbPath}`);
});
