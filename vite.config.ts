import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode, isPreview }) => ({
  appType: isPreview ? "mpa" : "spa",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    {
      name: "public-page-data",
      configureServer(server) {
        server.middlewares.use("/data", async (req, res, next) => {
          const path = req.url?.split("?")[0];
          if (!path?.endsWith(".json")) return next();
          try {
            const { createContent } = await server.ssrLoadModule("/scripts/content.js");
            const load = createContent(loadEnv(mode, process.cwd(), "VITE_"));
            const { pages } = await load(path === "/home.json" ? "articoli" : path.split("/")[1].replace(/\.json$/, ""));
            const data = pages.get(path === "/home.json" ? "/" : path.slice(0, -5));
            if (!data) res.statusCode = 404;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(data || null));
          } catch (error) {
            next(error);
          }
        });
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
