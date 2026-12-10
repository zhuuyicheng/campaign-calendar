import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CalendarPage } from "./CalendarPage";
import { CmsPage } from "./CmsPage";
import "./styles.css";

/** Two pages, no router: `/cms` is the staff CMS, anything else the shopper calendar. */
function App() {
  return window.location.pathname.replace(/\/+$/, "") === "/cms" ? <CmsPage /> : <CalendarPage />;
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
