import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import App from "./App";
import "./index.css";
import "./studio.css";

const root = document.getElementById("root")!;
const state = document.getElementById("page-data");
const data = state ? JSON.parse(state.textContent!) : undefined;
const app = (
  <HelmetProvider>
    <BrowserRouter>
      <App path={window.location.pathname} data={data} />
    </BrowserRouter>
  </HelmetProvider>
);
if (state) hydrateRoot(root, app);
else createRoot(root).render(app);
