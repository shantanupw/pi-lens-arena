import { createRoot } from "react-dom/client";
import Popup from "./Popup";
import { initializeAnalytics } from "@/shared/services/analytics";

// Initialize Google Analytics for popup
initializeAnalytics();

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(<Popup />);
}
