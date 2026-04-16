import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@pw-tech/omni-ui";
import "../../web/globals.css";
import SidepanelProvider from "./SidePanelContext";
import "./messageListeners";
import { initializeAnalytics } from "@/shared/services/analytics";
import { UnleashProvider } from "@/shared/services/unleash";
import SidepanelRoute from "./Sidepanelroute";
const queryClient = new QueryClient();

// Initialize Google Analytics for sidepanel
initializeAnalytics();

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <HashRouter>
          <UnleashProvider>
            <SidepanelProvider>
              <SidepanelRoute />
            </SidepanelProvider>
          </UnleashProvider>
        </HashRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}
