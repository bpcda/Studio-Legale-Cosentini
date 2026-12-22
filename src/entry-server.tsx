import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import App from "./App";

export function render(path: string, data: unknown) {
  const context = {} as { helmet: HelmetServerState };
  const markup = renderToString(
    <HelmetProvider context={context}>
      <StaticRouter location={path}>
        <App path={path} data={data} />
      </StaticRouter>
    </HelmetProvider>
  );
  const { title, meta, link, script } = context.helmet;
  return { markup, head: [title, meta, link, script].join("\n") };
}

// Same public project used by the browser bundle. No API key or user session.
export const publicConfig = {
  VITE_APPWRITE_ENDPOINT: import.meta.env.VITE_APPWRITE_ENDPOINT,
  VITE_APPWRITE_PROJECT_ID: import.meta.env.VITE_APPWRITE_PROJECT_ID,
};

export { staticPaths, professionalPaths, review, profile, compliance, procurement } from "./lib/pages";
