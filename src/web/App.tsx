import { BrowserRouter, HashRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, ToastProvider } from "@pw-tech/omni-ui";
import { AppRoutes } from "./routes";
import { ErrorBoundary } from "@/web/components";
import { AnalyticsProvider } from "./providers/AnalyticsProvider";
import { isExtensionContext } from "@/shared/utils/platform.utils";
import SidepanelProvider from "@/extension/sidepanel/SidePanelContext";
import AuthExtensionBridge from "@/web/components/AuthExtensionBridge";
import { UnleashProvider } from "@/shared/services/unleash/UnleashProvider";

const queryClient = new QueryClient();

const App = () => {
  const Router = isExtensionContext() ? HashRouter : BrowserRouter;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <Router>
            <AuthExtensionBridge />
            <ErrorBoundary>
              <AnalyticsProvider>
                <UnleashProvider>
                  <SidepanelProvider>
                    <AppRoutes />
                  </SidepanelProvider>
                </UnleashProvider>
              </AnalyticsProvider>
            </ErrorBoundary>
          </Router>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
