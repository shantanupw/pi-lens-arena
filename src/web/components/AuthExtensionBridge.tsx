import { useAuthExtensionBridge } from "@/web/hooks/useAuthExtensionBridge";

/** Mount once inside the web Router; no UI. */
const AuthExtensionBridge = () => {
  useAuthExtensionBridge();
  return null;
};

export default AuthExtensionBridge;
