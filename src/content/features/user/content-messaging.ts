import { messaging } from "../../../shared/lib/messaging";

export const registerUserContentHandlers = (): void => {
  // Handle user details update from background script
  messaging.on("USER_DETAILS_UPDATE", async (message) => {
    const { userDetails } = message.payload as { userDetails: unknown };
    console.log("[Content] USER_DETAILS_UPDATE received in content script");
    return { success: true };
  });

  // Handle logout message from background script
  messaging.on("logout", async () => {
    console.log("[Content] Logout message received - clearing local state");

    let success = true;
    let cleared = false;

    try {
      const { resetDropdownOptionsOnLogout } = await import(
        "../floating-icon/floating-icon"
      );
      await resetDropdownOptionsOnLogout();
      console.log("[Content] Floating icon dropdown options reset on logout");
    } catch (error) {
      success = false;
      console.error(
        "[Content] Error resetting dropdown options on logout:",
        error,
      );
    }

    return { success, cleared };
  });
};

