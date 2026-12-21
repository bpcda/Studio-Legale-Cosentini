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
