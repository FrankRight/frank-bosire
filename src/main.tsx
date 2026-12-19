import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/doto";
import "./index.css";

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// The published page already holds the first screen. In development it starts empty.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
