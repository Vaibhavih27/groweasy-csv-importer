import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { connectDb } from "./config/db";
import { importRouter } from "./routes/importRoutes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", importRouter);

app.use(errorHandler);

async function start(): Promise<void> {
  await connectDb();
  app.listen(env.port, () => {
    console.log(`GrowEasy CSV Importer backend listening on port ${env.port}`);
  });
}

start();