import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/status", (req, res) => {
    res.json({ status: "VITAL_SYSTEMS_ONLINE", timestamp: new Date().toISOString() });
  });

  // Health Data Endpoint (Mock)
  app.get("/api/health-metrics", (req, res) => {
    res.json({
      heartRate: 72,
      bloodPressure: "120/80",
      kidneyGfr: 95,
      cancerMarkers: "STABLE",
      lastUpdate: new Date().toISOString()
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[NEURO-VITAL] CORE_STABILIZED at http://localhost:${PORT}`);
  });
}

startServer();
