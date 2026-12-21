import { defineConfig } from "vite";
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
            const { content } = await server.ssrLoadModule("/scripts/content.js");
            const { pages } = await content("development");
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
