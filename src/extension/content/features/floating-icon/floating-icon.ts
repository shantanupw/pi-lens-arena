/**
 * Floating icon component for YouTube pages
 */

import {
  waitForBody,
  isWatchPage,
  isHomeOrResultsPage,
  retryWithDelays,
} from "@/extension/content/lib/utils";
import {
  getFloatingIconPosition,
  saveFloatingIconPosition,
} from "@/extension/content/lib/storage";
import { injectStyles, removeStyles } from "./styles";
import {
  createDragState,
  setupDragHandlers,
  constrainToViewport,
  getSnappedEdge,
  setSnappedEdge,
  type SnappedEdge,
} from "./drag-handler";
import {
  createDropdown,
  closeDropdown,
  openDropdown,
  setupOutsideClickHandler,
  removeOutsideClickHandler,
  tryShowFloatingIconAskAiCoachmark,
  removeDropdownCoachmark,
  isAskAiVisibleInVideoEntity,
  type DropdownOption,
  DropdownUiState,
  setOptionState,
  setOptionVisibility,
  reorderFloatingDropdownList,
  setDropdownCloseCallback,
} from "./dropdown";
import {
  injectSeekbarDropdown,
  resetSeekbarDropdownOnLogout,
  removeSeekbarDropdown,
  syncSeekbarDropdownState,
  toggleSeekbarDropdown,
  closeSeekbarDropdown,
} from "./seekbar-dropdown";
import { openSidePanelFromContentScript } from "./open-side-panel-content";

// Re-export for external use
export {
  setOptionState,
  setOptionVisibility,
  closeDropdown,
  DropdownUiState,
} from "./dropdown";
import { messaging } from "@/shared/lib/messaging";
import { detectAndConnectSocket } from "../socket-detector";
import { SocketNotification } from "./constants";
import { SidepanelOptionId, MessageAction, StorageKey } from "@/shared/lib/constants";
import { getExtensionUrl } from "@/shared/utils/platform.utils";
import {
  RejectionReason,
  RejectionReasonMessages,
  normalizeRejectionReason,
} from "@/shared/constants/video-rejection.constants";
import { getVideoIdFromUrl } from "@/shared/utils/video.utils";
import { GAEventName } from "@/shared/services/ga-tracking";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import {
  getVideoState,
  getVideoType,
  getOverlayPosition,
  getOverlayMode,
  getScreenOrientation,
  getCurrentVideoId,
  getOverlayDisappearReason,
} from "@/shared/utils/overlay-tracking.utils";
import { isExtensionStorageLoggedIn } from "@/shared/lib/extension-auth-status.lib";
import { isAskAiFeatureEnabled } from "@/shared/lib/ask-ai-kill-switch";
import { getSidepanelState } from "@/extension/background/storage";

// ============================================================================
// CONSTANTS
// ============================================================================
// Reduced from 30s to 15s for faster socket recovery
const SOCKET_HEALTH_CHECK_INTERVAL_MS = 15000;

// Store the current animation instance
let currentAnimation: any = null;
let isLoadingAnimation = false;
// Singleton interval guard for socket health-check
let socketHealthCheckIntervalId: number | null = null;
// Track initialization state to prevent race conditions
let isInitializingAnimationManager = false;
let askAiCoachmarkStorageListener: Parameters<
  typeof chrome.storage.onChanged.addListener
>[0] | null = null;
const ASK_AI_DROPDOWN_ICON = `
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="25"
    height="27"
    viewBox="0 0 25 27"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M1.9248 13.9951C2.47521 13.6877 3.1741 13.648 3.80371 13.9023C4.59309 13.908 5.29198 14.1231 5.79883 14.5449C6.31615 14.9755 6.61816 15.6074 6.61816 16.3994C6.61808 17.1745 6.39448 17.9565 5.96094 18.5488C5.52454 19.145 4.87347 19.5497 4.03809 19.5498C3.18421 19.5498 2.41277 18.9529 1.86621 18.2041C1.31703 17.4517 0.959961 16.5004 0.959961 15.7109C0.960016 14.9031 1.35886 14.3113 1.9248 13.9951Z"
      fill="#E7C1A8"
      stroke="#3E3D51"
      stroke-width="0.345836"
    />
    <path
      d="M21.083 13.9951C20.5326 13.6877 19.8337 13.648 19.2041 13.9023C18.4147 13.908 17.7158 14.1231 17.209 14.5449C16.6917 14.9755 16.3896 15.6074 16.3896 16.3994C16.3897 17.1745 16.6133 17.9565 17.0469 18.5488C17.4833 19.145 18.1343 19.5497 18.9697 19.5498C19.8236 19.5498 20.595 18.9529 21.1416 18.2041C21.6908 17.4517 22.0479 16.5004 22.0479 15.7109C22.0478 14.9031 21.649 14.3113 21.083 13.9951Z"
      fill="#E7C1A8"
      stroke="#3E3D51"
      stroke-width="0.345836"
    />
    <path
      d="M21.1009 15.3754C20.5584 15.3528 19.7326 16.3804 19.4218 16.8796L19.2643 19.3029C19.1889 19.3876 19.2643 19.4724 20.1685 19.1333C21.0726 18.7943 21.7508 16.7693 21.9768 15.7992C21.9109 15.6673 21.6434 15.398 21.1009 15.3754Z"
      fill="#D4A484"
    />
    <path
      d="M19.5089 17.794C20.0844 17.6146 20.4355 16.268 20.5391 15.6172C20.0813 15.6172 19.6615 16.1801 19.5089 16.4615V17.794Z"
      fill="#A57554"
    />
    <path
      d="M9.38867 0.275391C12.1641 0.017281 14.2738 0.275482 15.9746 0.628906C16.8227 0.805145 17.5703 1.00528 18.2412 1.1748C18.9152 1.34511 19.5104 1.48372 20.0654 1.54297C21.8691 1.73545 23.4754 1.62305 24.0459 1.54395L24.2148 1.52051L24.2412 1.68848C24.2858 1.97085 24.1849 2.2195 24.0156 2.4248C23.8488 2.62693 23.6094 2.79581 23.3516 2.93457C23.2156 3.00772 23.0713 3.07408 22.9248 3.13379H23.4844L23.5107 3.27441C23.5952 3.71724 23.3973 4.06955 23.1426 4.31641C22.9513 4.50178 22.7191 4.63674 22.5215 4.72363C23.3029 6.51341 23.2239 8.40811 22.8047 10.0527C22.3725 11.7483 21.5776 13.1933 20.9727 14.0098L20.9209 14.0791H1.9502L1.90234 13.9834C1.47727 13.1327 0.553024 10.7949 0.223633 8.18359C0.0567648 6.86045 0.301891 6.00065 0.708008 5.46777C1.05191 5.01657 1.49948 4.81609 1.86816 4.76562C1.82368 3.8565 2.34247 2.88573 3.47656 2.08008C4.68694 1.22036 6.6154 0.533298 9.38867 0.275391Z"
      fill="url(#paint0_linear_14255_12000)"
      stroke="url(#paint1_linear_14255_12000)"
      stroke-width="0.345836"
    />
    <path
      d="M18.78 2.60348C21.7819 3.47163 23.2149 2.71905 24.1217 2.4749L23.639 2.91628C23.6308 2.92446 23.622 2.93253 23.6125 2.94048C23.0736 3.39374 20.4945 3.47965 19.7241 3.24291C14.3668 1.59665 9.59529 1.76641 7.82812 1.90594C10.0255 0.615442 16.4394 1.92657 18.78 2.60348Z"
      fill="#1C1B32"
    />
    <path
      d="M4.56793 10.8892C3.65337 12.6138 1.4105 9.57182 0.289062 7.85156C0.602629 10.2556 1.47582 13.0015 1.98755 14.0576L3.49005 14.1882V13.8289L4.20864 13.6656L4.56793 13.143V10.8892Z"
      fill="#1C1B32"
    />
    <path
      d="M18.452 10.7912C19.4713 12.5159 20.9017 12.0017 22.9922 7.85156C22.9922 10.5953 21.4721 12.8708 20.9017 13.9269L19.6533 14.0902V13.7309L18.8524 13.5676L18.452 13.045V10.7912Z"
      fill="#1C1B32"
    />
    <path
      d="M5.99609 7.52344C6.96419 7.00276 8.64665 6.66664 11.5381 7.28809C14.4051 7.9043 16.0387 8.24434 16.9551 8.43066C17.4131 8.5238 17.6916 8.5791 17.8555 8.61035C17.9374 8.62597 17.991 8.63578 18.0234 8.6416C18.0391 8.64442 18.0499 8.6463 18.0566 8.64746C18.06 8.64804 18.063 8.6482 18.0645 8.64844H18.0654L18.1973 8.66992L18.21 8.80273L18.6406 13.2041C18.6641 13.4438 18.8317 13.6444 19.0635 13.71L19.4648 13.8242L19.5986 13.8613L19.5908 14L19.2588 19.709C19.2154 20.4542 18.9291 21.1648 18.4443 21.7324L15.4209 25.2725C15.2176 25.5105 14.9596 25.6954 14.6689 25.8115L14.5801 25.8477C12.602 26.6378 10.3933 26.6227 8.42578 25.8066C8.15181 25.693 7.90846 25.5165 7.71582 25.291L4.67773 21.7334C4.19252 21.1653 3.90632 20.4539 3.86328 19.708L3.53027 13.9434L3.52246 13.7969L3.66504 13.7646L4.00195 13.6895C4.25344 13.6332 4.43881 13.4191 4.45801 13.1621L4.7832 8.80664L4.78516 8.78711L4.79102 8.76758V8.76562C4.79125 8.76489 4.79167 8.76368 4.79199 8.7627C4.79269 8.7606 4.79382 8.75804 4.79492 8.75488C4.79731 8.74808 4.8012 8.7389 4.80566 8.72754C4.81459 8.70482 4.82789 8.67334 4.84668 8.63477C4.88427 8.55759 4.94353 8.45133 5.0332 8.33008C5.21302 8.08703 5.51251 7.78353 5.99609 7.52344Z"
      fill="url(#paint2_linear_14255_12000)"
      stroke="url(#paint3_linear_14255_12000)"
      stroke-width="0.345836"
    />
    <path
      d="M18.5033 19.5707C18.8944 18.5859 18.7754 13.3113 18.9785 13.7176L19.0763 13.7951C19.1996 13.8463 19.3818 13.8582 19.3818 14.0374C19.3929 15.545 19.0226 18.983 18.9785 20.1643C18.7569 21.3279 17.2882 22.7899 15.2339 25.1397C14.3913 25.9149 12.5376 26.2183 11.695 26.1846C11.021 26.1576 10.2091 26.1577 9.98438 26.0004L11.5735 26.0543C15.8348 25.3744 17.9874 20.8699 18.5033 19.5707Z"
      fill="#FCE3D3"
    />
    <path
      d="M5.58905 11.9287C5.58117 11.4032 5.95415 10.949 6.47113 10.8544L6.71897 10.8091C7.2975 10.7033 7.88959 10.6945 8.47103 10.7828L9.23218 10.8985C9.45622 10.9326 9.62285 11.1236 9.62625 11.3501C9.6304 11.6265 9.39352 11.8451 9.11842 11.8188L8.1915 11.7304C7.8038 11.6934 7.41321 11.6992 7.02679 11.7479L5.58905 11.9287Z"
      fill="#1C1B32"
    />
    <path
      d="M13.3385 11.4053C13.3351 11.1772 13.4996 10.9811 13.7249 10.9447L14.5958 10.8044C15.1061 10.7222 15.6256 10.7149 16.138 10.7829L16.4749 10.8276C16.9935 10.8963 17.3834 11.3347 17.3912 11.8578L15.9487 11.7201C15.561 11.6831 15.1704 11.689 14.784 11.7376L13.8554 11.8544C13.5837 11.8886 13.3426 11.6791 13.3385 11.4053Z"
      fill="#1C1B32"
    />
    <rect x="14.5" y="13.2812" width="1.09204" height="2.3194" rx="0.54602" fill="#3E3D51" />
    <rect x="7.23438" y="13.3125" width="1.09204" height="2.3194" rx="0.54602" fill="#3E3D51" />
    <path
      d="M11.0929 13.4531C11.0929 13.4531 11.0217 15.3407 10.7695 16.5613C10.5899 17.4309 10.2024 18.6155 10.0203 19.1524C9.96559 19.3136 10.0425 19.4907 10.1983 19.5591L11.0929 19.9519M12.0128 19.9519L12.4768 19.6638"
      stroke="#3E3D51"
      stroke-width="0.345836"
      stroke-linecap="round"
    />
    <path
      d="M9.35938 21.6484C9.8745 22.0322 12.1984 22.5627 13.7684 21.6484"
      stroke="#3E3D51"
      stroke-width="0.345836"
      stroke-linecap="round"
    />
    <path
      d="M11.5655 24.111C12.3993 24.111 13.2326 23.0938 13.2326 23.0938C13.2326 23.0938 12.2241 23.3481 11.5655 23.3481C10.907 23.3481 9.89844 23.0938 9.89844 23.0938C9.89844 23.0938 10.7318 24.111 11.5655 24.111Z"
      fill="#D4A484"
    />
    <path
      d="M2.0241 15.3754C2.56661 15.3528 3.32387 16.3455 3.63468 16.8447L3.86072 19.3029C3.93607 19.3876 3.86072 19.4724 2.95654 19.1333C2.05236 18.7943 1.11993 16.9106 0.893885 15.9404C0.959815 15.8086 1.48159 15.398 2.0241 15.3754Z"
      fill="#D4A484"
    />
    <path
      d="M3.68641 17.8956C3.11089 17.7162 2.75984 16.3696 2.65625 15.7188C3.11406 15.7188 3.53378 16.2816 3.68641 16.563V17.8956Z"
      fill="#A57554"
    />
    <path
      d="M11.4025 19.6704C10.9504 19.58 10.5172 19.3502 10.1875 19.4726C10.3947 19.6422 10.9278 20.0038 11.4025 20.0943C11.8772 20.1847 12.3255 19.8023 12.561 19.5574C12.4291 19.5103 11.8546 19.7608 11.4025 19.6704Z"
      fill="#D4A484"
    />
    <circle cx="7.4034" cy="14.8331" r="3.17007" stroke="#3E3D51" stroke-width="0.345836" />
    <circle cx="15.3956" cy="14.8331" r="3.17007" stroke="#3E3D51" stroke-width="0.345836" />
    <path
      d="M10.625 14.722C10.625 14.722 11.084 14.2389 11.4575 14.2502C11.8124 14.2609 12.2346 14.722 12.2346 14.722"
      stroke="#3E3D51"
      stroke-width="0.345836"
    />
    <circle cx="15.2502" cy="13.6955" r="0.187685" fill="#F9F0EA" />
    <circle cx="8.01581" cy="13.6955" r="0.187685" fill="#F9F0EA" />
    <path
      d="M21.5425 17.2217C22.3471 15.4039 21.53 14.4154 21.0209 14.1484L20.4062 14.2323C21.8292 14.426 21.7566 16.3059 21.5425 17.2217Z"
      fill="#FCE3D3"
    />
    <path
      d="M10.1566 19.2398C10.5829 18.0554 11.0332 15.5467 11.1911 14.4609C11.2569 15.2505 11.1335 17.0981 10.895 18.3694C10.6884 19.4707 11.7274 19.7941 12.0958 19.6426C11.8432 19.8006 11.1152 19.7084 10.8388 19.6426C10.2025 19.4449 10.1171 19.345 10.1566 19.2398Z"
      fill="#FCE3D3"
    />
    <path
      d="M20.2266 4.35156C21.8598 4.72196 22.9712 4.64404 23.1661 4.43295C23.1027 4.5528 22.7857 4.70238 22.6922 4.80288C22.7752 4.90098 22.9481 5.55209 23.0511 6.05441C23.0883 6.15243 23.1083 6.25531 23.1083 6.3635C23.094 6.27341 23.0744 6.16769 23.0511 6.05441C22.7403 5.23443 21.2311 4.75469 20.2266 4.35156Z"
      fill="#1C1B32"
    />
    <path
      d="M3.05025 5.63139C2.5538 4.70062 1.99534 4.38514 1.77817 4.34375C1.76192 4.39062 1.74267 4.57589 1.73508 4.66266C1.53913 4.70186 1.40296 4.78703 1.35938 4.82471C1.8682 4.78748 2.69863 5.34699 3.05025 5.63139Z"
      fill="#1C1B32"
    />
    <path
      d="M3.68088 16.8136C3.51669 16.3836 2.98657 15.4954 2.17969 15.3828"
      stroke="#3E3D51"
      stroke-width="0.345836"
      stroke-linecap="round"
    />
    <path
      d="M21.0464 15.0241C21.141 15.0109 21.2284 15.0768 21.2416 15.1714C21.2548 15.266 21.1888 15.3534 21.0942 15.3666L21.0703 15.1953L21.0464 15.0241ZM19.4172 16.7857L19.2557 16.724C19.3461 16.4872 19.5694 16.1002 19.8733 15.7569C20.1743 15.4168 20.5814 15.089 21.0464 15.0241L21.0703 15.1953L21.0942 15.3666C20.7524 15.4143 20.415 15.6666 20.1323 15.9861C19.8524 16.3023 19.6526 16.6541 19.5788 16.8474L19.4172 16.7857Z"
      fill="#3E3D51"
    />
    <path
      d="M17.4531 2.64844C21.0988 3.77351 23.0574 3.37002 23.581 3.02764V3.6085C21.8304 4.37654 18.7663 3.28848 17.4531 2.64844Z"
      fill="#616085"
    />
    <path
      d="M16.5547 0.632812C19.9262 1.80141 23.1309 1.64583 24.3118 1.42196V1.87531C21.9209 2.64095 18.1442 1.36599 16.5547 0.632812Z"
      fill="#616085"
    />
    <path
      d="M17.8594 3.71094C20.0409 3.95975 22.1332 5.20194 22.9066 5.79194L23.1458 7.03582C22.5908 5.6006 19.3903 4.22122 17.8594 3.71094Z"
      fill="#616085"
    />
    <path
      d="M4.83062 8.52379C4.77015 8.10066 4.58351 7.23344 4.27074 6.65516C4.18433 6.54382 4.11692 6.43856 4.07031 6.35156C4.14206 6.43767 4.20887 6.54076 4.27074 6.65516C4.58706 7.06275 5.15797 7.55181 5.89503 7.52451L4.83062 8.52379Z"
      fill="#1E1D34"
    />
    <path d="M19.676 8.54687C19.0583 8.54687 18.4527 8.57699 18.3047 8.57699L18.4418 10.4381L19.676 8.54687Z" fill="#1C1B32" />
    <defs>
      <linearGradient
        id="paint0_linear_14255_12000"
        x1="12.2112"
        y1="0.34375"
        x2="12.3781"
        y2="17.0938"
        gradientUnits="userSpaceOnUse"
      >
        <stop stop-color="#47465E" />
        <stop offset="1" stop-color="#19182F" />
      </linearGradient>
      <linearGradient
        id="paint1_linear_14255_12000"
        x1="12.2112"
        y1="0.34375"
        x2="12.2112"
        y2="13.9065"
        gradientUnits="userSpaceOnUse"
      >
        <stop stop-color="#3E3D51" />
        <stop offset="1" stop-color="#1D1B33" />
      </linearGradient>
      <linearGradient
        id="paint2_linear_14255_12000"
        x1="1.1027"
        y1="4.98902"
        x2="17.7524"
        y2="17.8302"
        gradientUnits="userSpaceOnUse"
      >
        <stop stop-color="#D4A484" />
        <stop offset="1" stop-color="#E7C1A8" />
      </linearGradient>
      <linearGradient
        id="paint3_linear_14255_12000"
        x1="11.5605"
        y1="6.67601"
        x2="11.5605"
        y2="26.8932"
        gradientUnits="userSpaceOnUse"
      >
        <stop stop-color="#1C1B32" />
        <stop offset="1" stop-color="#3E3D51" />
      </linearGradient>
    </defs>
  </svg>
`;

// ============================================================================
// DORMANT STATE MANAGEMENT
// ============================================================================
// Dormant state: icon moves half off-screen after 5s of inactivity at an edge
const DORMANT_INACTIVITY_TIMEOUT_MS = 5000;
let dormantTimerId: number | null = null;
/** Incremented on schedule/cancel so async getSidepanelState() callbacks ignore stale timers */
let dormantTimerGeneration = 0;
let isDormant = false;

/**
 * Enter dormant state - move icon half off the current snapped edge
 */
const enterDormantState = (): void => {
  const wrapper = document.getElementById("pi-lens-wrapper");
  const dropdown = document.getElementById("pi-lens-dropdown");
  const snappedEdge = getSnappedEdge();

  // Don't enter dormant if dropdown is open or no edge is set
  if (!wrapper || !snappedEdge) {
    return;
  }

  if (dropdown?.classList.contains("open")) {
    console.log("[FloatingIcon] Skipping dormant state - dropdown is open");
    return;
  }

  console.log("[FloatingIcon] Entering dormant state at edge:", snappedEdge);
  isDormant = true;

  // Remove any previous dormant edge classes
  wrapper.classList.remove(
    "dormant-top",
    "dormant-bottom",
    "dormant-left",
    "dormant-right",
    "dormant-waking",
  );

  // Add dormant class with the appropriate edge direction
  wrapper.classList.add("dormant", `dormant-${snappedEdge}`);
};

/**
 * Exit dormant state - return icon to its fully visible position
 */
const exitDormantState = (): void => {
  const wrapper = document.getElementById("pi-lens-wrapper");

  if (!wrapper || !isDormant) {
    return;
  }

  console.log("[FloatingIcon] Exiting dormant state");
  isDormant = false;

  // Add waking class for smooth return animation
  wrapper.classList.add("dormant-waking");

  // Remove dormant classes
  wrapper.classList.remove(
    "dormant",
    "dormant-top",
    "dormant-bottom",
    "dormant-left",
    "dormant-right",
  );

  // Remove waking class after animation completes
  setTimeout(() => {
    wrapper.classList.remove("dormant-waking");
  }, 300);
};

/**
 * Start or restart the dormant state timer
 * Exported for use by dropdown module when closing
 */
export const startDormantTimer = (): void => {
  // Clear any existing timer and invalidate any in-flight callback
  if (dormantTimerId !== null) {
    clearTimeout(dormantTimerId);
    dormantTimerId = null;
    dormantTimerGeneration += 1;
  }

  const snappedEdge = getSnappedEdge();

  // Only start timer if we're snapped to an edge
  if (!snappedEdge) {
    return;
  }

  const token = ++dormantTimerGeneration;

  dormantTimerId = window.setTimeout(() => {
    dormantTimerId = null;
    const capturedToken = token;
    getSidepanelState()
      .then((state) => {
        if (capturedToken !== dormantTimerGeneration) {
          return;
        }
        if (state.isOpen) {
          return;
        }
        enterDormantState();
      })
      .catch((error) => {
        console.error(
          "[FloatingIcon] Error checking sidepanel state for dormant timer:",
          error,
        );
        enterDormantState();
      });
  }, DORMANT_INACTIVITY_TIMEOUT_MS);
};

/**
 * Cancel the dormant timer (called on interaction)
 */
const cancelDormantTimer = (): void => {
  if (dormantTimerId !== null) {
    clearTimeout(dormantTimerId);
    dormantTimerId = null;
    dormantTimerGeneration += 1;
  }
};

/**
 * Handle activity on the floating icon (hover, click, etc.)
 * Wakes from dormant state and restarts the inactivity timer
 * Exported for use by dropdown module when opening
 */
export const handleFloatingIconActivity = (): void => {
  // Ensure internal dormant flag matches DOM classes before waking
  const wrapper = document.getElementById("pi-lens-wrapper");
  if (wrapper && wrapper.classList.contains("dormant")) {
    isDormant = true;
  }

  // Wake up from dormant state if needed
  if (isDormant) {
    exitDormantState();
  }

  // Cancel any pending dormant timer
  cancelDormantTimer();
};

/**
 * Handle end of activity (mouse leave, etc.)
 * Restarts the dormant timer if appropriate
 */
const handleFloatingIconInactivity = (): void => {
  const dropdown = document.getElementById("pi-lens-dropdown");

  // Don't start dormant timer if dropdown is open
  if (dropdown?.classList.contains("open")) {
    return;
  }

  // Start the dormant timer
  startDormantTimer();
};

/**
 * Setup dormant state event listeners on the floating icon
 */
const setupDormantStateListeners = (_floatingIcon: HTMLElement): void => {
  const wrapper = document.getElementById("pi-lens-wrapper");

  if (!wrapper) {
    return;
  }

  // Wake up on mouse enter (hover)
  wrapper.addEventListener("mouseenter", () => {
    handleFloatingIconActivity();
  });

  // Start dormant timer on mouse leave
  wrapper.addEventListener("mouseleave", () => {
    handleFloatingIconInactivity();
  });

  // Also handle touch events for mobile
  wrapper.addEventListener(
    "touchstart",
    () => {
      handleFloatingIconActivity();
    },
    { passive: true },
  );

  wrapper.addEventListener(
    "touchend",
    () => {
      // Small delay to allow for touch interactions
      setTimeout(() => {
        handleFloatingIconInactivity();
      }, 100);
    },
    { passive: true },
  );
};

/**
 * Animation Manager for handling Lottie animations with caching and smooth switching
 */
class LottieAnimationManager {
  private animationDataCache: Map<string, any> = new Map();
  private animationInstances: Map<string, any> = new Map();
  private containers: Map<string, HTMLElement> = new Map();
  private currentState: "circle-1" | "circle-2" = "circle-2";
  private switchQueue: Array<() => Promise<void>> = [];
  private isProcessingQueue = false;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private parentContainer: HTMLElement | null = null;

  /**
   * Initialize the animation manager with dual containers
   */
  async initialize(parentContainer: HTMLElement): Promise<void> {
    this.parentContainer = parentContainer;

    // Create two containers for each animation state
    const container1 = document.createElement("div");
    container1.className = "pi-lens-lottie-container pi-lens-lottie-circle-1";
    container1.style.cssText =
      "position: absolute; top: 0; left: 0; width: 100%; height: 100%;";

    const container2 = document.createElement("div");
    container2.className =
      "pi-lens-lottie-container pi-lens-lottie-circle-2 visible";
    container2.style.cssText =
      "position: absolute; top: 0; left: 0; width: 100%; height: 100%;";

    this.containers.set("circle-1", container1);
    this.containers.set("circle-2", container2);

    parentContainer.appendChild(container1);
    parentContainer.appendChild(container2);

    // Preload both animations
    await Promise.all([
      this.loadAnimationData("circle-1.json"),
      this.loadAnimationData("circle-2.json"),
    ]);

    // Initialize both animations
    await Promise.all([
      this.createAnimationInstance("circle-1", container1),
      this.createAnimationInstance("circle-2", container2),
    ]);
  }

  /**
   * Load and cache animation data
   */
  private async loadAnimationData(iconFileName: string): Promise<any> {
    if (this.animationDataCache.has(iconFileName)) {
      return this.animationDataCache.get(iconFileName);
    }

    const lottieUrl = getExtensionUrl(`assets/${iconFileName}`);
    const response = await fetch(lottieUrl);
    if (!response.ok) {
      throw new Error(
        `Failed to fetch Lottie JSON: ${response.status} ${response.statusText}`,
      );
    }
    const animationData = await response.json();
    this.animationDataCache.set(iconFileName, animationData);
    return animationData;
  }

  /**
   * Create animation instance
   */
  private async createAnimationInstance(
    state: "circle-1" | "circle-2",
    container: HTMLElement,
  ): Promise<void> {
    if (this.animationInstances.has(state)) {
      return;
    }

    if (typeof (window as any).lottie === "undefined") {
      throw new Error("Lottie library not found on window");
    }

    const iconFileName =
      state === "circle-1" ? "circle-1.json" : "circle-2.json";
    const animationData = await this.loadAnimationData(iconFileName);

    const anim = (window as any).lottie.loadAnimation({
      container: container,
      renderer: "svg",
      loop: true,
      autoplay: true,
      animationData: animationData,
    });

    this.animationInstances.set(state, anim);

    return new Promise<void>((resolve) => {
      anim.addEventListener("DOMLoaded", () => {
        console.log(`Lottie animation ${state} loaded successfully`);
        resolve();
      });

      anim.addEventListener("data_failed", () => {
        console.error(`Failed to load Lottie animation ${state}`);
        resolve();
      });

      anim.addEventListener("error", (error: any) => {
        console.error(`Lottie animation ${state} error:`, error);
        resolve();
      });
    });
  }

  /**
   * Switch to a specific animation state with opacity/transform animation
   * Uses same timing as notification: 0.3s ease
   */
  async switchTo(state: "circle-1" | "circle-2"): Promise<void> {
    if (this.currentState === state) {
      return;
    }

    const currentContainer = this.containers.get(this.currentState);
    const newContainer = this.containers.get(state);

    if (!currentContainer || !newContainer) {
      console.error("Container not found for state:", state);
      return;
    }

    // Start fade out of current container and fade in of new container simultaneously
    // This creates a smooth cross-fade effect
    currentContainer.classList.remove("visible");
    newContainer.classList.add("visible");

    // Update state immediately (animation is handled by CSS)
    this.currentState = state;
  }

  /**
   * Get current state
   */
  getCurrentState(): "circle-1" | "circle-2" {
    return this.currentState;
  }

  /**
   * Get container for arrow overlay
   */
  getActiveContainer(): HTMLElement | null {
    return this.containers.get(this.currentState) || null;
  }

  /**
   * Add task to switch queue
   */
  enqueueSwitch(task: () => Promise<void>): void {
    this.switchQueue.push(task);
  }

  /**
   * Process switch queue
   */
  async processQueue(): Promise<void> {
    if (this.isProcessingQueue) {
      return;
    }

    this.isProcessingQueue = true;

    while (this.switchQueue.length > 0) {
      const task = this.switchQueue.shift();
      if (task) {
        try {
          await task();
        } catch (error) {
          console.error("Error processing animation queue task:", error);
        }
      }
    }

    this.isProcessingQueue = false;
  }

  /**
   * Get debounce timer for external management
   */
  getDebounceTimer(): ReturnType<typeof setTimeout> | null {
    return this.debounceTimer;
  }

  /**
   * Set debounce timer
   */
  setDebounceTimer(timer: ReturnType<typeof setTimeout> | null): void {
    this.debounceTimer = timer;
  }

  /**
   * Cleanup all animations
   */
  destroy(): void {
    // Clear debounce timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    // Destroy all animation instances
    this.animationInstances.forEach((anim) => {
      try {
        anim.destroy();
      } catch (error) {
        console.error("Error destroying animation:", error);
      }
    });

    // Clear containers
    this.containers.forEach((container) => {
      try {
        container.remove();
      } catch (error) {
        console.error("Error removing container:", error);
      }
    });

    // Clear all data
    this.animationDataCache.clear();
    this.animationInstances.clear();
    this.containers.clear();
    this.switchQueue = [];
    this.parentContainer = null;
  }
}

// Global animation manager instance
let animationManager: LottieAnimationManager | null = null;

export enum VideoEntityState {
  PENDING = "PENDING",
  IN_PROCESS = "IN_PROCESS",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  REJECTED = "REJECTED",
  SKIPPED = "SKIPPED",
  RETRY = "RETRY",
}

const mapEntityStateToDropdownState = (state?: string): DropdownUiState => {
  // Normalize state to uppercase for case-insensitive comparison
  const normalizedState = state?.toUpperCase()?.trim();

  console.log("[FloatingIcon] mapEntityStateToDropdownState", {
    originalState: state,
    normalizedState,
  });

  // Use explicit string comparisons to ensure they work correctly
  if (normalizedState === "PENDING") {
    return DropdownUiState.LOADING; // Shows loader, NOT clickable
  }
  if (normalizedState === "IN_PROCESS") {
    return DropdownUiState.DEFAULT; // Clickable, no loader in dropdown
  }
  if (normalizedState === "COMPLETED") {
    return DropdownUiState.DEFAULT; // Clickable, no loader
  }
  if (normalizedState === "FAILED" || normalizedState === "RETRY") {
    return DropdownUiState.DISABLED; // Shows retry button logic
  }
  if (normalizedState === "SKIPPED") {
    return DropdownUiState.DISABLED; // Not clickable
  }
  if (normalizedState === "REJECTED") {
    return DropdownUiState.DISABLED; // Not clickable
  }

  console.warn("[FloatingIcon] Unknown entity state, defaulting to loading", {
    state,
    normalizedState,
  });
  return DropdownUiState.LOADING; // Default to loading for unknown states
};

interface VideoEntityItem {
  type?: string;
  state?: string;
}

const normalizeEntityTypeKey = (type: string | undefined): string =>
  (type ?? "").toUpperCase().trim();

/**
 * Read entities from API payloads whether `videoEntity` is the full response
 * (`{ data: { entities } }`) or the inner `data` object (`{ entities }`).
 */
const extractEntitiesFromVideoPayload = (
  videoEntity: unknown,
): VideoEntityItem[] => {
  if (!videoEntity || typeof videoEntity !== "object") {
    return [];
  }
  const ve = videoEntity as Record<string, unknown>;
  const data = ve.data as Record<string, unknown> | undefined;
  if (Array.isArray(data?.entities)) {
    return data.entities as VideoEntityItem[];
  }
  if (Array.isArray(ve.entities)) {
    return ve.entities as VideoEntityItem[];
  }
  return [];
};

/**
 * Resolve overall video row state with casing normalization and `isRejected` fallback.
 */
const extractOverallEntityState = (
  videoEntity: unknown,
): string | undefined => {
  if (!videoEntity || typeof videoEntity !== "object") {
    return undefined;
  }
  const ve = videoEntity as Record<string, unknown>;
  const data = ve.data as Record<string, unknown> | undefined;
  const rawState =
    (typeof data?.state === "string" ? data.state : null) ??
    (typeof ve.state === "string" ? ve.state : null);
  if (typeof rawState === "string" && rawState.trim()) {
    return rawState.trim().toUpperCase();
  }
  if (data?.isRejected === true) {
    return "REJECTED";
  }
  return undefined;
};

const FLOATING_DROPDOWN_MOUNT_MAX_FRAMES = 120;

/**
 * VIDEO_ENTITY_UPDATE can run before `injectFloatingIcon` appends `#pi-lens-dropdown`;
 * `getElementById` only finds attached nodes, so defer until the menu exists.
 */
const whenFloatingDropdownReady = (fn: () => void): void => {
  if (typeof document === "undefined") {
    return;
  }
  if (document.getElementById("pi-lens-dropdown")) {
    fn();
    return;
  }
  let frames = 0;
  const tick = (): void => {
    if (document.getElementById("pi-lens-dropdown")) {
      fn();
      return;
    }
    frames += 1;
    if (frames >= FLOATING_DROPDOWN_MOUNT_MAX_FRAMES) {
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

/**
 * Ask AI: omit from dropdown when entity is missing or would render as disabled
 * (logged-in, non-live path only; live and logged-out flows set visibility elsewhere).
 */
const applyAskAiFloatingDropdownFromEntity = (
  askAiEntity: VideoEntityItem | undefined,
): void => {
  whenFloatingDropdownReady(() => {
    // Kill switch: force-hide Ask AI regardless of entity state
    if (!isAskAiFeatureEnabled()) {
      setOptionVisibility(SidepanelOptionId.ASK_AI, false);
      setOptionState(SidepanelOptionId.ASK_AI, DropdownUiState.DEFAULT);
      return;
    }
    if (!askAiEntity) {
      setOptionVisibility(SidepanelOptionId.ASK_AI, false);
      setOptionState(SidepanelOptionId.ASK_AI, DropdownUiState.DEFAULT);
      return;
    }
    const dropdownState = mapEntityStateToDropdownState(askAiEntity.state);
    if (dropdownState === DropdownUiState.DISABLED) {
      setOptionVisibility(SidepanelOptionId.ASK_AI, false);
      setOptionState(SidepanelOptionId.ASK_AI, DropdownUiState.DEFAULT);
      return;
    }
    setOptionVisibility(SidepanelOptionId.ASK_AI, true);
    setOptionState(SidepanelOptionId.ASK_AI, dropdownState);
  });
};

interface VideoEntityUpdatePayload {
  videoId?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  videoEntity?: { data?: { entities?: VideoEntityItem[] } | any };
}

const getIsLiveFromVideoEntityPayload = (
  payload: VideoEntityUpdatePayload,
): boolean =>
  Boolean(
    payload.videoEntity?.data?.isLive ??
      (payload.videoEntity as any)?.isLive ??
      false,
  );

/** Default floating dropdown order: Ask AI → Polls → PYQs → Quiz → Resources */
const DEFAULT_DROPDOWN_OPTION_IDS: SidepanelOptionId[] = [
  SidepanelOptionId.ASK_AI,
  SidepanelOptionId.POLLS,
  SidepanelOptionId.PYQS,
  SidepanelOptionId.QUIZ,
  SidepanelOptionId.RESOURCES,
];

const ENTITY_TYPE_TO_OPTION_ID: Record<string, SidepanelOptionId> = {
  ASK_AI: SidepanelOptionId.ASK_AI,
  SCHEDULE: SidepanelOptionId.POLLS,
  RESOURCE: SidepanelOptionId.RESOURCES,
  PYQ: SidepanelOptionId.PYQS,
  QUIZ: SidepanelOptionId.QUIZ,
};

const getOptionIdsFromEntities = (
  entities: VideoEntityItem[],
): SidepanelOptionId[] => {
  if (!Array.isArray(entities) || entities.length === 0) {
    return [...DEFAULT_DROPDOWN_OPTION_IDS];
  }

  const seen = new Set<string>();
  const result: SidepanelOptionId[] = [];

  for (const entity of entities) {
    const entityType = entity?.type;
    if (!entityType) {
      continue;
    }
    const optionId =
      ENTITY_TYPE_TO_OPTION_ID[normalizeEntityTypeKey(entityType)];
    if (optionId && !seen.has(optionId)) {
      seen.add(optionId);
      result.push(optionId);
    }
  }

  for (const id of DEFAULT_DROPDOWN_OPTION_IDS) {
    if (!seen.has(id)) {
      result.push(id);
    }
  }

  return result;
};

const dropdownOrdersEqual = (
  a: SidepanelOptionId[],
  b: SidepanelOptionId[],
): boolean => {
  if (a.length !== b.length) {
    return false;
  }
  return a.every((id, index) => id === b[index]);
};

const applyDropdownReorderFromPayload = async (
  payload: VideoEntityUpdatePayload,
): Promise<void> => {
  try {
    const currentVideoId = getVideoIdFromUrl(window.location.href);
    if (!currentVideoId) {
      return;
    }

    const stored = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
    const storedVideoId = stored?.CURRENT_VIDEO_ENTITY?.videoId as
      | string
      | undefined;

    if (
      !storedVideoId ||
      storedVideoId !== currentVideoId ||
      payload.videoId !== currentVideoId
    ) {
      return;
    }

    const entities = extractEntitiesFromVideoPayload(payload.videoEntity);

    if (!Array.isArray(entities) || entities.length === 0) {
      return;
    }

    const apiOrder = getOptionIdsFromEntities(entities);

    if (dropdownOrdersEqual(apiOrder, DEFAULT_DROPDOWN_OPTION_IDS)) {
      return;
    }

    reorderFloatingDropdownList(apiOrder);
  } catch (error) {
    console.error("[FloatingIcon] applyDropdownReorderFromPayload failed", {
      error,
    });
  }
};

const ARROW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13 7" fill="none" style="width: 10px; height: 6px; display: block;">
<path fill-rule="evenodd" clip-rule="evenodd" d="M6.51873 6.51873C6.30128 6.73618 5.94872 6.73618 5.73127 6.51873L0.163088 0.950549C-0.0543627 0.733098 -0.0543627 0.38054 0.163088 0.163089C0.38054 -0.0543625 0.733097 -0.0543625 0.950549 0.163089L6.125 5.33754L11.2995 0.163089C11.5169 -0.0543628 11.8695 -0.0543629 12.0869 0.163089C12.3044 0.380539 12.3044 0.733097 12.0869 0.950548L6.51873 6.51873Z" fill="#02F9FF"/>
</svg>`;

/**
 * Attempt to initialize animation manager if it's null
 * Uses retry logic to handle cases where initialization failed previously
 */
const ensureAnimationManagerInitialized = async (): Promise<boolean> => {
  // If already initialized, return success
  if (animationManager) {
    return true;
  }

  // If initialization is already in progress, wait for it
  if (isInitializingAnimationManager) {
    // Wait up to 2 seconds for initialization to complete
    const maxWaitTime = 2000;
    const checkInterval = 100;
    const maxChecks = maxWaitTime / checkInterval;

    for (let i = 0; i < maxChecks; i++) {
      await new Promise((resolve) => setTimeout(resolve, checkInterval));
      if (animationManager) {
        return true;
      }
    }
    return false;
  }

  // Find the icon container
  const iconContainer = document.querySelector(
    ".pi-lens-icon-container",
  ) as HTMLElement;

  if (!iconContainer) {
    console.error(
      "[FloatingIcon] Cannot initialize animation manager: icon container not found",
    );
    return false;
  }

  // Attempt initialization with retry logic
  isInitializingAnimationManager = true;
  try {
    animationManager = new LottieAnimationManager();
    await retryWithDelays(
      () => animationManager!.initialize(iconContainer),
      [200, 400],
    );
    console.log("[FloatingIcon] Animation manager initialized successfully");
    return true;
  } catch (error) {
    console.error(
      "[FloatingIcon] Error initializing animation manager after retries:",
      error,
    );
    animationManager = null;
    return false;
  } finally {
    isInitializingAnimationManager = false;
  }
};

export const switchLottieAnimation = async (
  isDropdownOpen: boolean,
  shouldRotate: boolean = false,
  isLoading: boolean = false,
): Promise<void> => {
  // Attempt to initialize if not already initialized
  if (!animationManager) {
    const initialized = await ensureAnimationManagerInitialized();
    if (!initialized) {
      console.error(
        "[FloatingIcon] Animation manager not initialized and initialization failed",
      );
      return;
    }
  }

  const iconContainer = document.querySelector(
    ".pi-lens-icon-container",
  ) as HTMLElement;
  const floatingIcon = document.getElementById("pi-lens-floating-icon");

  if (!iconContainer) {
    console.error("Icon container not found");
    return;
  }

  // Determine effective loading state (explicit flag or loading class)
  const effectiveLoading =
    isLoading || floatingIcon?.classList.contains("loading-state");

  // Determine target state
  const targetState: "circle-1" | "circle-2" = effectiveLoading
    ? "circle-1"
    : "circle-2";

  // Create switch task
  const switchTask = async (): Promise<void> => {
    if (!animationManager) {
      return;
    }

    // Remove existing arrow from both containers
    const containers = document.querySelectorAll(
      ".pi-lens-lottie-container .pi-lens-arrow-svg",
    );
    containers.forEach((arrow) => arrow.remove());

    // Switch animation state
    await animationManager.switchTo(targetState);

    // Apply rotation when dropdown opens above
    if (isDropdownOpen && shouldRotate) {
      iconContainer.style.transform = "rotate(180deg)";
    } else {
      iconContainer.style.transform = "rotate(0deg)";
    }

    // Add arrow SVG overlay when dropdown is open (centered in circle-2)
    if (isDropdownOpen && !effectiveLoading && animationManager) {
      const activeContainer = animationManager.getActiveContainer();
      if (activeContainer) {
        const arrowWrapper = document.createElement("div");
        arrowWrapper.className = "pi-lens-arrow-svg";
        arrowWrapper.innerHTML = ARROW_SVG;
        activeContainer.appendChild(arrowWrapper);
      }
    }
  };

  // Add to queue
  if (!animationManager) {
    return;
  }

  animationManager.enqueueSwitch(switchTask);

  // Process queue with debouncing
  const existingTimer = animationManager.getDebounceTimer();
  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  const newTimer = setTimeout(() => {
    if (animationManager) {
      animationManager.processQueue();
      animationManager.setDebounceTimer(null);
    }
  }, 50); // Small debounce to batch rapid changes

  animationManager.setDebounceTimer(newTimer);
};

/**
 * Reset dropdown options to default state (used on logout)
 */
export const resetDropdownOptionsOnLogout = async (): Promise<void> => {
  setOptionState(SidepanelOptionId.POLLS, DropdownUiState.DEFAULT);
  setOptionState(SidepanelOptionId.PYQS, DropdownUiState.DEFAULT);
  setOptionState(SidepanelOptionId.QUIZ, DropdownUiState.DEFAULT);
  setOptionState(SidepanelOptionId.RESOURCES, DropdownUiState.DEFAULT);
  setOptionState(SidepanelOptionId.ASK_AI, DropdownUiState.DEFAULT);
  resetSeekbarDropdownOnLogout();
  // Ensure options are visible
  setOptionVisibility(SidepanelOptionId.ASK_AI, isAskAiFeatureEnabled());
  setOptionVisibility(SidepanelOptionId.PYQS, true);
  setOptionVisibility(SidepanelOptionId.QUIZ, true);
  setOptionVisibility(SidepanelOptionId.RESOURCES, true);
  // Stop loading animation
  setLoadingState(false).catch((error) => {
    console.error("Error stopping loading state:", error);
  });

  try {
    const currentVideoId = getVideoIdFromUrl(window.location.href);
    if (!currentVideoId) {
      return;
    }
    const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
    const stored = result?.CURRENT_VIDEO_ENTITY as
      | { videoId?: string; videoEntity?: VideoEntityUpdatePayload["videoEntity"] }
      | undefined;
    if (
      stored?.videoId === currentVideoId &&
      getIsLiveFromVideoEntityPayload({
        videoId: stored.videoId,
        videoEntity: stored.videoEntity,
      })
    ) {
      setOptionVisibility(SidepanelOptionId.ASK_AI, false);
    }
  } catch (error) {
    console.error(
      "[FloatingIcon] resetDropdownOptionsOnLogout live Ask AI visibility",
      { error },
    );
  }
};

/**
 * Check stored video entity state and apply it to floating icon dropdown options
 * This ensures that even if VIDEO_ENTITY_UPDATE message arrived before initialization,
 * the state will be properly set after initialization
 */
const checkAndApplyStoredVideoEntityState = async (): Promise<void> => {
  try {
    // Only process on watch pages
    if (!isWatchPage()) {
      return;
    }

    const isLoggedIn = await isExtensionStorageLoggedIn();

    // If user is not logged in, enable all options and return early
    if (!isLoggedIn) {
      console.log(
        "[FloatingIcon] User not logged in, enabling all dropdown options (stored entity check skipped)",
      );
      await resetDropdownOptionsOnLogout();
      return;
    }

    // Get current video ID from URL
    const currentUrl = window.location.href;
    const currentVideoId = getVideoIdFromUrl(currentUrl);

    if (!currentVideoId) {
      console.log(
        "[FloatingIcon] No video ID found in URL, skipping stored entity check",
      );
      return;
    }

    // Get stored video entity
    const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
    const storedEntity = result?.CURRENT_VIDEO_ENTITY;

    if (!storedEntity || storedEntity.videoId !== currentVideoId) {
      console.log(
        "[FloatingIcon] No stored video entity or videoId mismatch, requesting fresh fetch",
        {
          hasStoredEntity: !!storedEntity,
          storedVideoId: storedEntity?.videoId,
          currentVideoId,
        },
      );

      // Request background script to fetch entity for current video
      try {
        await messaging.sendToBackground(MessageAction.REQUEST_VIDEO_ENTITY, {
          videoId: currentVideoId,
          url: currentUrl,
        });
        console.log(
          "[FloatingIcon] Requested video entity fetch for current video",
          { currentVideoId },
        );
      } catch (error) {
        console.error(
          "[FloatingIcon] Failed to request video entity fetch:",
          error,
        );
      }
      return;
    }

    console.log(
      "[FloatingIcon] Applying stored video entity state on initialization",
      {
        videoId: storedEntity.videoId,
        state: storedEntity.videoEntity?.data?.state,
        entitiesCount: storedEntity.videoEntity?.data?.entities?.length,
      },
    );

    // Use the same handler that processes VIDEO_ENTITY_UPDATE messages
    // This ensures consistent state processing
    await handleVideoEntityUpdateForFloatingIcon({
      videoId: storedEntity.videoId,
      videoEntity: storedEntity.videoEntity,
    });
  } catch (error) {
    console.error(
      "[FloatingIcon] Error checking and applying stored video entity state:",
      error,
    );
  }
};

/**
 * Map backend rejection reason (string or array) to user-facing message.
 * Normalizes the reason to a valid enum value (defaults to NO_TRANSCRIPT if not in enum).
 */
const getRejectionNotificationMessage = (
  rejectionReason: string | string[] | null | undefined,
): string | null => {
  if (!rejectionReason) return null;

  // Normalize to a valid RejectionReason enum value (defaults to NO_TRANSCRIPT if not in enum)
  const normalizedReason = normalizeRejectionReason(rejectionReason);

  // Return the mapped message for the normalized reason
  return RejectionReasonMessages[normalizedReason];
};

/**
 * Show rejection notification with a small delay and click-to-close behavior
 */
const showRejectionNotification = (rejectionReasons: unknown): void => {
  const rejectionMessage = getRejectionNotificationMessage(
    rejectionReasons as string | string[] | null | undefined,
  );

  if (!rejectionMessage) {
    return;
  }

  // Clear any existing pending rejection notification timeout
  if (rejectionNotificationTimeoutId !== null) {
    clearTimeout(rejectionNotificationTimeoutId);
    rejectionNotificationTimeoutId = null;
  }

  // Wait for 2 seconds before showing the notification
  rejectionNotificationTimeoutId = window.setTimeout(() => {
    // Clear stored timeout ID when executed
    rejectionNotificationTimeoutId = null;

    showNotification(
      rejectionMessage,
      5000,
      async () => {
        try {
          await hideNotification();
        } catch (error) {
          console.error(
            "[FloatingIcon] Error hiding rejection notification on click:",
            error,
          );
        }
      },
      "global",
      NotificationCategory.WATCH_PAGE,
    ).catch((error) => {
      console.error(
        "[FloatingIcon] Error showing rejection notification:",
        error,
      );
    });
  }, 2000);
};

/**
 * Handle video entity update for floating icon dropdown options.
 * Maps backend entity states to dropdown option states.
 */
export const handleVideoEntityUpdateForFloatingIcon = async (
  payload: VideoEntityUpdatePayload,
): Promise<void> => {
  try {
  console.log("[FloatingIcon] handleVideoEntityUpdateForFloatingIcon called", {
    payload,
    videoEntity: payload.videoEntity,
    videoEntityData: payload.videoEntity?.data,
  });

  syncSeekbarDropdownState().catch((error: unknown) => {
    console.error(
      "[FloatingIcon] Failed to sync seekbar dropdown state:",
      error,
    );
  });

  const isLoggedIn = await isExtensionStorageLoggedIn();

  const entities = extractEntitiesFromVideoPayload(payload.videoEntity);

  // Handle POLLS visibility based on SCHEDULE entity state
  // Only show POLLS if it's IN_PROCESS or COMPLETED
  const scheduleEntity = Array.isArray(entities)
    ? entities.find(
        (e: VideoEntityItem) =>
          normalizeEntityTypeKey(e?.type) === "SCHEDULE",
      )
    : null;
  const normalizedPollState = scheduleEntity?.state?.toUpperCase()?.trim();
  const isPollVisible =
    normalizedPollState === "IN_PROCESS" || normalizedPollState === "COMPLETED";

  const overallEntityState = extractOverallEntityState(payload.videoEntity);

  const isLive = getIsLiveFromVideoEntityPayload(payload);

  // Final visibility calculation (hide if video is REJECTED or FAILED)
  const finalPollVisibility =
    overallEntityState !== "REJECTED" &&
    overallEntityState !== "FAILED" &&
    isPollVisible;

  console.log("[FloatingIcon] Updating POLLS visibility", {
    finalPollVisibility,
    normalizedPollState,
    overallEntityState,
  });
  setOptionVisibility(SidepanelOptionId.POLLS, finalPollVisibility);

  // If user is not logged in, enable all options regardless of videoEntity state
  // This ensures logged-out users can click options to login
  if (!isLoggedIn) {
    console.log(
      "[FloatingIcon] User not logged in, enabling all dropdown options for login",
      { isLoggedIn },
    );
    setOptionState(SidepanelOptionId.POLLS, DropdownUiState.DEFAULT);
    setOptionState(SidepanelOptionId.PYQS, DropdownUiState.DEFAULT);
    setOptionState(SidepanelOptionId.QUIZ, DropdownUiState.DEFAULT);
    setOptionState(SidepanelOptionId.RESOURCES, DropdownUiState.DEFAULT);
    // Ensure options are visible
    setOptionVisibility(SidepanelOptionId.PYQS, true);
    setOptionVisibility(SidepanelOptionId.QUIZ, true);
    setOptionVisibility(SidepanelOptionId.RESOURCES, true);
    setOptionVisibility(SidepanelOptionId.ASK_AI, isAskAiFeatureEnabled() && !isLive);
    setOptionState(SidepanelOptionId.ASK_AI, DropdownUiState.DEFAULT);
    // Stop loading animation
    setLoadingState(false).catch((error) => {
      console.error("Error stopping loading state:", error);
    });
    return;
  }

  console.log("handleVideoEntityUpdateForFloatingIcon - isLive check", {
    isLive,
  });

  // Stop loading animation when state reaches terminal states (COMPLETED, REJECTED, or FAILED)
  if (
    overallEntityState === "COMPLETED" ||
    overallEntityState === "REJECTED" ||
    overallEntityState === "FAILED"
  ) {
    // Stop loading animation on floating icon for terminal states
    setLoadingState(false).catch((error) => {
      console.error("Error stopping loading state:", error);
    });
  }

  if (overallEntityState === "REJECTED" || overallEntityState === "FAILED") {
    console.log(
      `handleVideoEntityUpdateForFloatingIcon - Overall entity state is ${overallEntityState}, disabling all options`,
      { overallEntityState },
    );

    // For REJECTED state, use rejectionReasons from API
    // For FAILED state, default to NO_TRANSCRIPT (handled by normalizeRejectionReason)
    const rejectionReasons =
      overallEntityState === "REJECTED"
        ? ((payload.videoEntity as any)?.data?.rejectionReasons ??
          (payload.videoEntity as any)?.rejectionReasons)
        : RejectionReason.NO_TRANSCRIPT;

    // Notification will only show on watch pages (handled by NotificationCategory)
    showRejectionNotification(rejectionReasons);

    // Omit Ask AI row; disable remaining dropdown options (defer if menu not mounted yet)
    whenFloatingDropdownReady(() => {
      setOptionVisibility(SidepanelOptionId.ASK_AI, false);
      setOptionState(SidepanelOptionId.ASK_AI, DropdownUiState.DEFAULT);
      setOptionState(SidepanelOptionId.POLLS, DropdownUiState.DISABLED);
      setOptionState(SidepanelOptionId.RESOURCES, DropdownUiState.DISABLED);
      setOptionState(SidepanelOptionId.QUIZ, DropdownUiState.DISABLED);
      setOptionState(SidepanelOptionId.PYQS, DropdownUiState.DISABLED);
    });
    return;
  }

  const typeToOptionIdMap: Record<string, SidepanelOptionId> = {
    ASK_AI: SidepanelOptionId.ASK_AI,
    PYQ: SidepanelOptionId.PYQS,
    RESOURCE: SidepanelOptionId.RESOURCES,
    QUIZ: SidepanelOptionId.QUIZ,
    // SCHEDULE entity controls Polls option
    SCHEDULE: SidepanelOptionId.POLLS,
  };

  console.log("handleVideoEntityUpdateForFloatingIcon entities", {
    entities,
    payloadVideoEntity: payload.videoEntity,
  });

  // Index entities by type for easier lookup
  const entitiesByType = new Map<string, VideoEntityItem>();
  if (Array.isArray(entities)) {
    entities.forEach((entity) => {
      if (entity?.type) {
        const typeKey = normalizeEntityTypeKey(entity.type);
        console.log("[FloatingIcon] Adding entity to map", {
          entityType: entity.type,
          typeKey,
          entityState: entity.state,
          entity: entity,
        });
        entitiesByType.set(typeKey, entity);
      }
    });
  }

  console.log(
    "[FloatingIcon] handleVideoEntityUpdateForFloatingIcon entitiesByType",
    {
      entitiesByType: Array.from(entitiesByType.entries()),
      isLive,
      entitiesCount: entities.length,
      scheduleEntity: entitiesByType.get("SCHEDULE"),
    },
  );

  // If video is live, only handle POLLS (SCHEDULE entity) and RESOURCES (RESOURCE entity), disable others
  if (isLive) {
    console.log(
      "handleVideoEntityUpdateForFloatingIcon - Video is live, disabling PYQ and QUIZ",
    );
    // Hide Ask Ai option for live videos
    setOptionVisibility(SidepanelOptionId.ASK_AI, false);
    setOptionVisibility(SidepanelOptionId.PYQS, true);
    setOptionVisibility(SidepanelOptionId.QUIZ, true);
    setOptionVisibility(SidepanelOptionId.RESOURCES, true);
    setOptionState(SidepanelOptionId.PYQS, DropdownUiState.DISABLED);
    setOptionState(SidepanelOptionId.QUIZ, DropdownUiState.DISABLED);

    // Explicitly handle POLLS (SCHEDULE entity) state when live
    const scheduleEntity = entitiesByType.get("SCHEDULE");
    console.log(
      "handleVideoEntityUpdateForFloatingIcon - Looking for SCHEDULE entity for live video",
      {
        scheduleEntity,
        entitiesByTypeKeys: Array.from(entitiesByType.keys()),
        allEntities: Array.from(entitiesByType.entries()),
      },
    );

    if (scheduleEntity) {
      console.log(
        "handleVideoEntityUpdateForFloatingIcon - Found SCHEDULE entity",
        {
          scheduleEntityState: scheduleEntity.state,
          scheduleEntityType: scheduleEntity.type,
          fullEntity: scheduleEntity,
        },
      );
      const pollsDropdownState = mapEntityStateToDropdownState(
        scheduleEntity.state,
      );
      console.log(
        "handleVideoEntityUpdateForFloatingIcon - Setting POLLS state for live video",
        {
          scheduleEntityState: scheduleEntity.state,
          pollsDropdownState,
          scheduleEntity: scheduleEntity,
        },
      );
      setOptionState(SidepanelOptionId.POLLS, pollsDropdownState);
    } else {
      // If SCHEDULE entity not found and user is logged in, show loading
      if (isLoggedIn) {
        console.log(
          "handleVideoEntityUpdateForFloatingIcon - SCHEDULE entity not found for live video, showing loading",
        );
        setOptionState(SidepanelOptionId.POLLS, DropdownUiState.LOADING);
      } else {
        console.log(
          "handleVideoEntityUpdateForFloatingIcon - SCHEDULE entity not found for live video, user not logged in, showing default",
        );
        setOptionState(SidepanelOptionId.POLLS, DropdownUiState.DEFAULT);
      }
    }

    // Explicitly handle RESOURCES (RESOURCE entity) state when live
    const resourceEntity = entitiesByType.get("RESOURCE");
    console.log(
      "handleVideoEntityUpdateForFloatingIcon - Looking for RESOURCE entity for live video",
      {
        resourceEntity,
        entitiesByTypeKeys: Array.from(entitiesByType.keys()),
      },
    );

    if (resourceEntity) {
      const normalizedResourceState =
        resourceEntity.state?.toUpperCase()?.trim() || "";

      // For live videos, if RESOURCE entity is in PENDING state,
      // disable the Resources option instead of showing loading.
      const resourceDropdownState =
        normalizedResourceState === "PENDING"
          ? DropdownUiState.DISABLED
          : mapEntityStateToDropdownState(resourceEntity.state);
      console.log(
        "handleVideoEntityUpdateForFloatingIcon - Setting RESOURCES state for live video",
        {
          resourceEntityState: resourceEntity.state,
          resourceDropdownState,
        },
      );
      setOptionState(SidepanelOptionId.RESOURCES, resourceDropdownState);
    } else {
      // If RESOURCE entity not found and user is logged in, show loading
      if (isLoggedIn) {
        console.log(
          "handleVideoEntityUpdateForFloatingIcon - RESOURCE entity not found for live video, showing loading",
        );
        setOptionState(SidepanelOptionId.RESOURCES, DropdownUiState.LOADING);
      } else {
        console.log(
          "handleVideoEntityUpdateForFloatingIcon - RESOURCE entity not found for live video, user not logged in, showing default",
        );
        setOptionState(SidepanelOptionId.RESOURCES, DropdownUiState.DEFAULT);
      }
    }
  } else {
    // For non-live videos, process all entities
    console.log("[FloatingIcon] Processing entities for non-live video", {
      entitiesByTypeKeys: Array.from(entitiesByType.keys()),
      allEntities: Array.from(entitiesByType.entries()),
      typeToOptionIdMap,
    });

    Object.entries(typeToOptionIdMap).forEach(([entityType, optionId]) => {
      const entity = entitiesByType.get(entityType);

      console.log("[FloatingIcon] Processing entity for non-live video", {
        entityType,
        optionId,
        entityFound: !!entity,
        entity: entity,
      });

      if (entityType === "ASK_AI") {
        if (!isLoggedIn) {
          setOptionVisibility(SidepanelOptionId.ASK_AI, isAskAiFeatureEnabled());
          setOptionState(SidepanelOptionId.ASK_AI, DropdownUiState.DEFAULT);
          return;
        }
        applyAskAiFloatingDropdownFromEntity(entity);
        return;
      }

      if (!entity) {
        // If user is NOT logged in, enable the option so they can click to login
        if (!isLoggedIn) {
          console.log(
            "handleVideoEntityUpdateForFloatingIcon enabling option for non-logged in user",
            { entityType, optionId },
          );
          setOptionState(optionId, DropdownUiState.DEFAULT);
          return;
        }

        // If no entity exists for this type and user is logged in, keep the option in loading state
        console.log(
          "handleVideoEntityUpdateForFloatingIcon keeping loading state for missing entity (logged in)",
          { entityType, optionId },
        );
        setOptionState(optionId, DropdownUiState.LOADING);
        return;
      }

      const dropdownState = mapEntityStateToDropdownState(entity.state);
      console.log(
        "[FloatingIcon] handleVideoEntityUpdateForFloatingIcon setting state from entity",
        {
          entityType,
          optionId,
          entityState: entity.state,
          dropdownState,
          entity: entity,
        },
      );
      setOptionState(optionId, dropdownState);

      // Show quiz CTA nudge badge when quiz becomes available
      if (
        optionId === SidepanelOptionId.QUIZ &&
        dropdownState === DropdownUiState.DEFAULT
      ) {
        // Small delay so the icon animation settles first
        setTimeout(() => {
          showQuizCTABadge();
        }, 2000);
      }
    });

    // Ensure options are visible when not live (in case they were hidden before)
    setOptionVisibility(SidepanelOptionId.PYQS, false);
    setOptionVisibility(SidepanelOptionId.QUIZ, false);
    setOptionVisibility(SidepanelOptionId.RESOURCES, false);
  }
  } finally {
    await applyDropdownReorderFromPayload(payload);
  }
};

let pendingVideoEntityUpdatePayload: VideoEntityUpdatePayload | null = null;

/**
 * If the floating dropdown is open, defer applying video-entity UI until close.
 * @returns true if deferred (caller should skip immediate handle)
 */
export const queueDeferredVideoEntityUpdateIfDropdownOpen = (
  payload: VideoEntityUpdatePayload,
): boolean => {
  const dropdown = document.getElementById("pi-lens-dropdown");
  if (dropdown?.classList.contains("open")) {
    pendingVideoEntityUpdatePayload = payload;
    return true;
  }
  return false;
};

export const applyPendingFloatingDropdownVideoEntityUpdate =
  async (): Promise<void> => {
    if (!pendingVideoEntityUpdatePayload) {
      return;
    }
    const pending = pendingVideoEntityUpdatePayload;
    pendingVideoEntityUpdatePayload = null;
    await handleVideoEntityUpdateForFloatingIcon(pending);
  };

/**
 * Set the floating icon to loading state
 */
export const setLoadingState = async (isLoading: boolean): Promise<void> => {
  console.log("setLoadingState", { isLoading });

  const floatingIcon = document.getElementById("pi-lens-floating-icon");
  if (floatingIcon) {
    if (isLoading) {
      floatingIcon.classList.add("loading-state");
    } else {
      floatingIcon.classList.remove("loading-state");
    }
  }

  await switchLottieAnimation(false, false, isLoading);
};

// ============================================================================
// NOTIFICATION SYSTEM
// ============================================================================
//
// Notification Categories:
// - HOME_OR_RESULTS: Only show on home (/) or results (/results) pages
// - WATCH_PAGE: Only show on watch (/watch) pages
//
// Usage Examples:
//
// 1. Show notification with auto-hide after 5 seconds (watch page only):
//    showNotification("This video has polls. They expire when you scroll past them.", 5000, undefined, undefined, NotificationCategory.WATCH_PAGE);
//
// 2. Show notification on home/results pages:
//    showNotification("Watch study videos to use Pi Lens", 5000, undefined, undefined, NotificationCategory.HOME_OR_RESULTS);
//
// 3. When notification is active:
//    - Floating icon shows loading state (circle-1.json)
//    - Notification appears next to the floating icon
//
// ============================================================================

/**
 * Notification categories to control which pages can show specific notifications
 */
export enum NotificationCategory {
  /** Only show on home (/) or results (/results) pages */
  HOME_OR_RESULTS = "HOME_OR_RESULTS",
  /** Only show on watch (/watch) pages */
  WATCH_PAGE = "WATCH_PAGE",
}

type FloatingNotificationType = SidepanelOptionId | "global" | undefined;

/**
 * Create notification popup element
 */
const createNotification = (): HTMLElement => {
  const notification = document.createElement("div");
  notification.id = "pi-lens-notification";
  notification.setAttribute("role", "alert");
  notification.setAttribute("aria-live", "polite");

  const content = document.createElement("div");
  content.className = "pi-lens-notification-content";

  const text = document.createElement("div");
  text.className = "pi-lens-notification-text";

  content.appendChild(text);
  notification.appendChild(content);

  return notification;
};

// Notification position update throttling
let notificationUpdateRafId: number | null = null;

// Timeout ID for delayed rejection notifications (so we can cancel on tab switch)
let rejectionNotificationTimeoutId: number | null = null;

/**
 * Update notification position relative to floating icon
 * Now simplified - uses CSS relative positioning within wrapper
 * @param forceUpdate - If true, bypasses RAF throttling for immediate update (used during snap)
 */
const updateNotificationPositionInternal = (): void => {
  const wrapper = document.getElementById("pi-lens-wrapper");
  const notification = document.getElementById("pi-lens-notification");
  const floatingIcon = document.getElementById("pi-lens-floating-icon");

  if (!notification || !floatingIcon || !wrapper) {
    return;
  }

  // Check if notification is visible
  if (!notification.classList.contains("show")) {
    return;
  }

  // With the wrapper structure, we just need to determine which side to place notification
  // and set CSS classes. The CSS will handle the positioning automatically.
  const iconRect = floatingIcon.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const iconCenterX = iconRect.left + iconRect.width / 2;

  // Determine which side to place notification based on icon position
  const isIconOnRightSide = iconCenterX > viewportWidth / 2;

  // Update CSS class to control notification position
  if (isIconOnRightSide) {
    notification.classList.remove("pi-lens-notification-right");
    notification.classList.add("pi-lens-notification-left");
  } else {
    notification.classList.remove("pi-lens-notification-left");
    notification.classList.add("pi-lens-notification-right");
  }
};

/**
 * Update notification position with requestAnimationFrame throttling
 * This ensures smooth updates during drag without layout thrashing
 * @param forceUpdate - If true, bypasses RAF throttling for immediate update
 */
export const updateNotificationPosition = (
  forceUpdate: boolean = false,
): void => {
  if (forceUpdate) {
    // Force immediate update (bypass RAF throttling)
    // Cancel any pending update first
    if (notificationUpdateRafId !== null) {
      cancelAnimationFrame(notificationUpdateRafId);
      notificationUpdateRafId = null;
    }
    updateNotificationPositionInternal();
    return;
  }

  // Cancel any pending update
  if (notificationUpdateRafId !== null) {
    cancelAnimationFrame(notificationUpdateRafId);
  }

  // Schedule update for next frame
  notificationUpdateRafId = requestAnimationFrame(() => {
    updateNotificationPositionInternal();
    notificationUpdateRafId = null;
  });
};

// Store click handler to clean up between notifications
let notificationClickHandler: ((event: MouseEvent) => void) | null = null;

/**
 * Show notification with custom text
 * Activates loading state (circle-1.json) on the floating icon
 * Optionally wires a click handler (e.g., to open sidepanel)
 *
 * @param message - Notification message text
 * @param duration - Auto-hide duration in milliseconds (optional)
 * @param onClick - Click handler function (optional)
 * @param type - Notification type for sidepanel option filtering (optional)
 * @param category - Page category where notification should appear (optional, defaults to WATCH_PAGE for backward compatibility)
 */
export const showNotification = async (
  message: string,
  duration?: number,
  onClick?: () => Promise<void> | void,
  type?: FloatingNotificationType,
  category?: NotificationCategory,
): Promise<void> => {
  console.log("showNotification", { message, duration, type, category });

  // Check if notification should be shown based on page category
  // Default to WATCH_PAGE for backward compatibility
  const notificationCategory = category ?? NotificationCategory.WATCH_PAGE;

  if (notificationCategory === NotificationCategory.HOME_OR_RESULTS) {
    if (!isHomeOrResultsPage()) {
      console.log(
        "[FloatingIcon] 🔕 Skipping notification - not on home or results page",
        {
          category: notificationCategory,
          pathname: window.location.pathname,
        },
      );
      return;
    }
  } else if (notificationCategory === NotificationCategory.WATCH_PAGE) {
    if (!isWatchPage()) {
      console.log(
        "[FloatingIcon] 🔕 Skipping notification - not on watch page",
        {
          category: notificationCategory,
          pathname: window.location.pathname,
        },
      );
      return;
    }
  }

  const canShow = await shouldShowNotification(type);
  if (!canShow) {
    console.log(
      "[FloatingIcon] 🔕 Skipping notification due to active option",
      {
        type,
      },
    );
    return;
  }

  // Wake from dormant state when showing notification
  // This ensures the icon is fully visible when notification appears
  handleFloatingIconActivity();

  // Get notification from wrapper (it's already created in the wrapper)
  const wrapper = document.getElementById("pi-lens-wrapper");
  let notification = document.getElementById("pi-lens-notification");

  // If wrapper doesn't exist, something went wrong
  if (!wrapper) {
    console.error("Pi Lens wrapper not found");
    return;
  }

  // Notification should already exist in wrapper, but create if missing
  if (!notification) {
    notification = createNotification();
    wrapper.appendChild(notification);
  }

  // Remove previous click handler if present
  if (notificationClickHandler) {
    notification.removeEventListener("click", notificationClickHandler, true);
    notificationClickHandler = null;
  }

  // Update text
  const textElement = notification.querySelector(
    ".pi-lens-notification-text",
  ) as HTMLElement;
  if (textElement) {
    textElement.textContent = message;
  }

  // Attach click handler if provided
  if (onClick) {
    notificationClickHandler = async (event: MouseEvent) => {
      event.preventDefault();
      try {
        await onClick();
      } catch (error) {
        console.error("Error handling notification click:", error);
      }
    };
    notification.addEventListener("click", notificationClickHandler, true);
    notification.classList.add("clickable");
  } else {
    notification.classList.remove("clickable");
  }

  // Position notification near the floating icon
  updateNotificationPosition();

  // Show notification
  notification.classList.add("show");

  // Activate loading state on icon
  await setLoadingState(true);

  // Auto-hide after duration if specified
  if (duration && duration > 0) {
    setTimeout(() => {
      hideNotification();
    }, duration);
  }
};

/**
 * Hide notification
 * Deactivates loading state on the floating icon
 */
export const hideNotification = async (): Promise<void> => {
  console.log("hideNotification");

  // Cancel any pending delayed rejection notification when hiding
  if (rejectionNotificationTimeoutId !== null) {
    clearTimeout(rejectionNotificationTimeoutId);
    rejectionNotificationTimeoutId = null;
  }

  const notification = document.getElementById("pi-lens-notification");
  if (notification) {
    notification.classList.remove("show");
    notification.classList.remove("clickable");
    if (notificationClickHandler) {
      notification.removeEventListener("click", notificationClickHandler, true);
      notificationClickHandler = null;
    }
  }

  // Deactivate loading state on icon
  await setLoadingState(false);

  // Restart dormant timer after notification is hidden
  // This ensures the icon will go dormant after inactivity
  startDormantTimer();
};

/**
 * Remove notification from DOM
 */
export const removeNotification = (): void => {
  const notification = document.getElementById("pi-lens-notification");
  if (notification) {
    notification.remove();
  }
};

// ============================================================================
// QUIZ CTA NUDGE BADGE
// ============================================================================
// A persistent badge above the floating icon that drives quiz conversion.
// Shows when quiz entities become available (COMPLETED / IN_PROCESS).
// Uses gaming/gambling-inspired urgency copy to boost click-through.
// Auto-hides after 12s. Permanently dismissed on click (per session).
// ============================================================================

/** Rotating quiz CTA messages — gaming/gambling inspired urgency */
const QUIZ_CTA_MESSAGES = [
  { emoji: "🎯", text: "Test yourself now" },
  { emoji: "🔥", text: "Quiz ready — go!" },
  { emoji: "⚡", text: "Check your prep" },
  { emoji: "🏆", text: "Can you ace this?" },
  { emoji: "🎰", text: "Try the quiz" },
];

let quizCtaAutoHideTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Repeating interval that re-shows the quiz CTA badge every 5 minutes.
 * Cleared when the user clicks through to the quiz (hard dismiss).
 */
let quizCtaRepeatInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Create the quiz CTA badge element
 */
const createQuizCTABadge = (): HTMLElement => {
  const cta = document.createElement("div");
  cta.id = "pi-lens-quiz-cta";

  const badge = document.createElement("div");
  badge.className = "pi-lens-quiz-cta-badge";

  const emojiSpan = document.createElement("span");
  emojiSpan.className = "pi-lens-quiz-cta-emoji";

  const textSpan = document.createElement("span");
  textSpan.className = "pi-lens-quiz-cta-text";

  badge.appendChild(emojiSpan);
  badge.appendChild(textSpan);
  cta.appendChild(badge);

  return cta;
};

/**
 * Show the quiz CTA badge above the floating icon.
 * Picks a random message from the rotation pool.
 * Auto-hides after 8 seconds, then re-appears every 5 minutes.
 * Clicking opens the sidepanel to quiz and stops the repeating interval.
 */
export const showQuizCTABadge = (): void => {
  if (!isWatchPage()) return;

  const wrapper = document.getElementById("pi-lens-wrapper");
  if (!wrapper) return;

  // Don't show on top of open dropdown
  const dropdown = document.getElementById("pi-lens-dropdown");
  if (dropdown?.classList.contains("open")) return;

  let cta = document.getElementById("pi-lens-quiz-cta");
  if (!cta) {
    cta = createQuizCTABadge();
    wrapper.appendChild(cta);
  }

  // Pick a different random message each time so it feels fresh
  const msg =
    QUIZ_CTA_MESSAGES[Math.floor(Math.random() * QUIZ_CTA_MESSAGES.length)];

  const emojiEl = cta.querySelector(".pi-lens-quiz-cta-emoji") as HTMLElement;
  const textEl = cta.querySelector(".pi-lens-quiz-cta-text") as HTMLElement;
  if (emojiEl) emojiEl.textContent = msg.emoji;
  if (textEl) textEl.textContent = msg.text;

  // Wake from dormant so the badge is visible
  handleFloatingIconActivity();

  // Show with animation
  cta.classList.add("show");

  // Click handler — open quiz and STOP repeating (hard dismiss)
  const handleClick = () => {
    stopQuizCTARepeat();

    openSidePanelFromContentScript(
      { optionId: SidepanelOptionId.QUIZ },
      () => {},
    );

    cta?.removeEventListener("click", handleClick);
  };

  // Re-attach to avoid stacking listeners
  cta.removeEventListener("click", handleClick);
  cta.addEventListener("click", handleClick);

  // Auto-hide after 8 seconds
  if (quizCtaAutoHideTimer) clearTimeout(quizCtaAutoHideTimer);
  quizCtaAutoHideTimer = setTimeout(() => {
    hideQuizCTABadge();
  }, 8000);

  // Start the 5-minute repeat cycle if not already running
  if (!quizCtaRepeatInterval) {
    quizCtaRepeatInterval = setInterval(() => {
      showQuizCTABadge(); // re-shows with a fresh random message
    }, 5 * 60 * 1000); // 5 minutes
  }
};

/**
 * Stop the 5-minute repeat interval (called on hard dismiss via click).
 */
export const stopQuizCTARepeat = (): void => {
  if (quizCtaRepeatInterval) {
    clearInterval(quizCtaRepeatInterval);
    quizCtaRepeatInterval = null;
  }
  hideQuizCTABadge();
};

/**
 * Hide the quiz CTA badge (without stopping the repeat interval).
 */
export const hideQuizCTABadge = (): void => {
  if (quizCtaAutoHideTimer) {
    clearTimeout(quizCtaAutoHideTimer);
    quizCtaAutoHideTimer = null;
  }
  const cta = document.getElementById("pi-lens-quiz-cta");
  if (cta) {
    cta.classList.remove("show");
  }
};

/**
 * Create wrapper container that holds both floating icon and notification
 */
const createFloatingIconWrapper = (): HTMLElement => {
  const wrapper = document.createElement("div");
  wrapper.id = "pi-lens-wrapper";
  wrapper.className = "pi-lens-wrapper";

  // Create the floating icon
  const floatingIcon = document.createElement("div");
  floatingIcon.id = "pi-lens-floating-icon";
  floatingIcon.setAttribute("aria-label", "Pi Lens");
  floatingIcon.setAttribute("role", "button");
  floatingIcon.setAttribute("tabindex", "0");

  // Create container for icon
  const iconContainer = document.createElement("div");
  iconContainer.className = "pi-lens-icon-container";

  // Initialize animation manager with retry logic
  animationManager = new LottieAnimationManager();
  retryWithDelays(
    () => animationManager!.initialize(iconContainer),
    [200, 400],
  ).catch((error) => {
    console.error(
      "[FloatingIcon] Error initializing animation manager after retries:",
      error,
    );
  });

  floatingIcon.appendChild(iconContainer);
  wrapper.appendChild(floatingIcon);

  // Create notification container (initially hidden)
  const notification = createNotification();
  wrapper.appendChild(notification);

  // Create quiz CTA badge (initially hidden)
  const quizCTA = createQuizCTABadge();
  wrapper.appendChild(quizCTA);

  return wrapper;
};

export const createFloatingIcon = (): HTMLElement => {
  const floatingIcon = document.createElement("div");
  floatingIcon.id = "pi-lens-floating-icon";
  floatingIcon.setAttribute("aria-label", "Pi Lens");
  floatingIcon.setAttribute("role", "button");
  floatingIcon.setAttribute("tabindex", "0");

  // Create container for icon
  const iconContainer = document.createElement("div");
  iconContainer.className = "pi-lens-icon-container";

  // Initialize animation manager with retry logic
  animationManager = new LottieAnimationManager();
  retryWithDelays(
    () => animationManager!.initialize(iconContainer),
    [200, 400],
  ).catch((error) => {
    console.error(
      "[FloatingIcon] Error initializing animation manager after retries:",
      error,
    );
  });

  floatingIcon.appendChild(iconContainer);

  return floatingIcon;
};

const ensureFloatingIconInViewport = async (
  floatingIcon: HTMLElement,
): Promise<void> => {
  const wrapper = document.getElementById("pi-lens-wrapper");
  if (!wrapper) {
    return;
  }

  const rect = floatingIcon.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const constrained = constrainToViewport(
    rect.left,
    rect.top,
    viewportWidth,
    viewportHeight,
  );

  const needsUpdate = constrained.x !== rect.left || constrained.y !== rect.top;

  if (!needsUpdate) {
    return;
  }

  wrapper.style.removeProperty("right");
  wrapper.style.removeProperty("bottom");
  wrapper.style.left = `${constrained.x}px`;
  wrapper.style.top = `${constrained.y}px`;

  await saveFloatingIconPosition({
    top: constrained.y,
    left: constrained.x,
  });

  updateNotificationPosition();
};

export const applySavedPosition = async (
  floatingIcon: HTMLElement,
): Promise<void> => {
  const wrapper = document.getElementById("pi-lens-wrapper");
  if (!wrapper) {
    return;
  }

  const savedPosition = await getFloatingIconPosition();
  const SNAP_MARGIN = 20; // Should match MARGIN in drag-handler.ts

  if (savedPosition && Object.keys(savedPosition).length > 0) {
    const { top, right, bottom, left } = savedPosition;
    // Clear all positions first
    wrapper.style.removeProperty("top");
    wrapper.style.removeProperty("right");
    wrapper.style.removeProperty("bottom");
    wrapper.style.removeProperty("left");

    // Apply saved position to wrapper
    if (top !== undefined) {
      wrapper.style.top = `${top}px`;
    }
    if (right !== undefined) {
      wrapper.style.right = `${right}px`;
    }
    if (bottom !== undefined) {
      wrapper.style.bottom = `${bottom}px`;
    }
    if (left !== undefined) {
      wrapper.style.left = `${left}px`;
    }

    // Detect snapped edge from saved position for dormant state
    let detectedEdge: SnappedEdge = null;
    if (right === SNAP_MARGIN) {
      detectedEdge = "right";
    } else if (left === SNAP_MARGIN) {
      detectedEdge = "left";
    } else if (top === SNAP_MARGIN) {
      detectedEdge = "top";
    } else if (bottom === SNAP_MARGIN) {
      detectedEdge = "bottom";
    }

    if (detectedEdge) {
      setSnappedEdge(detectedEdge);
      console.log("[FloatingIcon] Detected saved edge position:", detectedEdge);
      // Start dormant timer after a short delay to allow UI to settle
      setTimeout(() => {
        startDormantTimer();
      }, 1000);
    }
  } else {
    // Default position if no saved position exists (top-right)
    wrapper.style.top = "20px";
    wrapper.style.right = "20px";
    // Default position is right edge
    setSnappedEdge("right");
    // Start dormant timer for default position
    setTimeout(() => {
      startDormantTimer();
    }, 1000);
  }

  await ensureFloatingIconInViewport(floatingIcon);
};

const DROPDOWN_OPTIONS: DropdownOption[] = [
  {
    id: SidepanelOptionId.ASK_AI,
    label: "Ask AI",
    icon: ASK_AI_DROPDOWN_ICON,
    isVisible: true,
    state: DropdownUiState.LOADING,
    entityKey: "ASK_AI",
  },
  {
    id: SidepanelOptionId.POLLS,
    label: "Poll",
    isVisible: false,
    state: DropdownUiState.LOADING,
    entityKey: "SCHEDULE",
  },
  {
    id: SidepanelOptionId.RESOURCES,
    label: "Resources",
    isVisible: false,
    state: DropdownUiState.LOADING,
    entityKey: "RESOURCE",
  },
  {
    id: SidepanelOptionId.PYQS,
    label: "PYQs",
    isVisible: false,
    state: DropdownUiState.LOADING,
    entityKey: "PYQ",
  },
  {
    id: SidepanelOptionId.QUIZ,
    label: "Quiz",
    isVisible: false,
    state: DropdownUiState.LOADING,
    entityKey: "QUIZ",
  },
];

const handleIconClick = async (_floatingIcon: HTMLElement): Promise<void> => {
  console.log("Floating icon clicked");

  // Hide quiz CTA badge on any icon interaction
  hideQuizCTABadge();

  // On non-watch pages, show notification instead of opening dropdown
  if (!isWatchPage()) {
    console.log(
      "[FloatingIcon] Not on watch page, showing notification instead of dropdown",
    );
    await showNotification(
      "Watch study videos to use Pi Lens",
      5000, // 5 seconds duration
      async () => {
        await hideNotification();
      },
      "global",
      NotificationCategory.HOME_OR_RESULTS,
    );
    return;
  }

  // On watch pages, toggle side panel (home hub): open if closed, close if already open
  // for this tab. Must not await before sendMessage — preserves user gesture for open().
  const videoId = getVideoIdFromUrl(window.location.href);

  openSidePanelFromContentScript({ toggle: true }, (result) => {
    void trackGaEvent(GAEventName.FLOATING_ICON_CLICK, {
      video_id: videoId || "",
      source: "pi_lens_extension",
      action: result.closed
        ? "close_sidepanel_home"
        : "open_sidepanel_home",
    });
  });
  console.log("[FloatingIcon] Side panel toggle requested (home)");

  // When academic=false and state is PENDING, we don't auto-poll; trigger fetch with process=true on icon click
  if (videoId) {
    try {
      const result = await chrome.storage.local.get("CURRENT_VIDEO_ENTITY");
      const storedEntity = result?.CURRENT_VIDEO_ENTITY;
      const state = storedEntity?.videoEntity?.data?.state;
      const academic = storedEntity?.videoEntity?.data?.academic;
      if (
        storedEntity?.videoId === videoId &&
        state === "PENDING" &&
        academic === false
      ) {
        await messaging.sendToBackground(MessageAction.REQUEST_VIDEO_ENTITY, {
          videoId,
          url: window.location.href,
          process: true,
        });
        console.log(
          "[FloatingIcon] Requested video entity with process=true (academic=false, PENDING)",
          { videoId },
        );
      }
    } catch (error) {
      console.error(
        "[FloatingIcon] Failed to request video entity with process=true:",
        error,
      );
    }
  }
};

export const setupKeyboardHandler = (floatingIcon: HTMLElement): void => {
  // Support keyboard navigation
  floatingIcon.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleIconClick(floatingIcon);
    }
    if (e.key === "Escape") {
      closeDropdown();
    }
  });
};

// Store latest poll event data for sending when sidepanel opens
let latestPollEventData: { eventType: string; data: any } | null = null;

/**
 * Determine if we should show a notification based on its type
 * and the current sidepanel state from the background script.
 *
 * When the sidepanel is open, no notifications should be shown.
 */
const shouldShowNotification = async (
  notificationType: FloatingNotificationType,
): Promise<boolean> => {
  try {
    const state = (await messaging.sendToBackground(
      MessageAction.GET_SIDEPANEL_STATE,
      {},
    )) as { tabId: number | null; isOpen: boolean };

    const isOpen = Boolean(state?.isOpen);

    console.log("[FloatingIcon] 🔎 Notification visibility check:", {
      notificationType,
      sidepanelState: state,
      isOpen,
    });

    // If sidepanel is open, never show notifications
    if (isOpen) {
      return false;
    }

    // When sidepanel is closed, allow all notifications (global and typed)
    return true;
  } catch (error) {
    console.error(
      "[FloatingIcon] ❌ Error checking sidepanel state for notification:",
      error,
    );
    // On error, fall back to allowing the notification
    return true;
  }
};

/**
 * Setup listener for sidepanel state changes
 * Hides notifications when sidepanel opens
 * Repositions floating icon when sidepanel closes
 */
const setupSidepanelStateListener = (): void => {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.SIDEPANEL_STATE) {
      const oldState = changes.SIDEPANEL_STATE.oldValue as
        | {
            tabId: number | null;
            isOpen: boolean;
          }
        | undefined;
      const newState = changes.SIDEPANEL_STATE.newValue as
        | {
            tabId: number | null;
            isOpen: boolean;
          }
        | undefined;

      console.log("[FloatingIcon] 📊 Sidepanel state changed:", {
        oldState,
        newState,
      });

      // If sidepanel just opened, hide any active notifications
      if (newState?.isOpen === true) {
        console.log(
          "[FloatingIcon] 🔔 Sidepanel opened, hiding active notifications",
        );
        hideNotification().catch((error) => {
          console.error("[FloatingIcon] ❌ Error hiding notification:", error);
        });

        // Track overlay appeared event
        (async () => {
          try {
            const videoState = getVideoState();
            const videoId = getCurrentVideoId();
            const videoType = await getVideoType(videoId || undefined);
            const position = getOverlayPosition();
            const mode = getOverlayMode();
            const screenOrientation = getScreenOrientation();

            const params: Record<string, string> = {
              position,
              video_state: videoState,
            };

            // Add mode only for web (not null)
            if (mode) {
              params.mode = mode;
            }

            // Add screen orientation only for Android (not null)
            if (screenOrientation) {
              params.screen_orientation = screenOrientation;
            }

            // Add video type if available
            if (videoType) {
              params.video_type = videoType;
            }

            await trackGaEvent(GAEventName.PI_LENS_OVERLAY_APPEARED, params);
          } catch (error) {
            console.error(
              "[FloatingIcon] ❌ Error tracking overlay appeared:",
              error,
            );
          }
        })();
      }

      // If sidepanel just closed, recalculate floating icon position
      // The viewport width changes when sidepanel closes, so we need to reposition
      if (oldState?.isOpen === true && newState?.isOpen === false) {
        console.log(
          "[FloatingIcon] 🔄 Sidepanel closed, repositioning floating icon",
        );

        // Track overlay disappeared event
        (async () => {
          try {
            const videoState = getVideoState();
            const videoId = getCurrentVideoId();
            const videoType = await getVideoType(videoId || undefined);

            // Determine reason for disappearance
            const reason = await getOverlayDisappearReason({
              isTabBackground: document.hidden,
            });

            const params: Record<string, string> = {
              video_state: videoState,
              reason,
            };

            // Add video type if available
            if (videoType) {
              params.video_type = videoType;
            }

            await trackGaEvent(GAEventName.PI_LENS_OVERLAY_DISAPPEARED, params);
          } catch (error) {
            console.error(
              "[FloatingIcon] ❌ Error tracking overlay disappeared:",
              error,
            );
          }
        })();

        const floatingIcon = document.getElementById("pi-lens-floating-icon");
        const dropdown = document.getElementById("pi-lens-dropdown");
        const isDropdownOpen = dropdown?.classList.contains("open") ?? false;

        if (floatingIcon) {
          // Use double requestAnimationFrame to ensure viewport has updated
          // after sidepanel closes
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              ensureFloatingIconInViewport(floatingIcon)
                .then(() => {
                  // If dropdown was open, reposition it relative to the new icon position
                  if (isDropdownOpen && dropdown) {
                    console.log(
                      "[FloatingIcon] 🔄 Repositioning dropdown after icon reposition",
                    );
                    // Use another requestAnimationFrame to ensure icon position is updated
                    requestAnimationFrame(() => {
                      openDropdown(floatingIcon);
                    });
                  }
                })
                .catch((error) => {
                  console.error(
                    "[FloatingIcon] ❌ Error repositioning icon after sidepanel close:",
                    error,
                  );
                });
            });
          });
        }
      }
    }
  });
};

const openPollsSidePanel = async (): Promise<void> => {
  console.log(
    "[FloatingIcon] 🎯 Opening polls sidepanel from notification click",
  );
  try {
    // Open sidepanel with polls option
    await messaging.sendToBackground(MessageAction.OPEN_SIDE_PANEL, {
      optionId: SidepanelOptionId.POLLS,
    });
    console.log("[FloatingIcon] ✅ Sidepanel open request sent");

    // Send poll event if available (start, stop_expiry, or result)
    // Add a small delay to ensure sidepanel is ready to receive the event
    if (
      latestPollEventData &&
      (latestPollEventData.data?.operation === "start" ||
        latestPollEventData.data?.operation === "stop_expiry" ||
        latestPollEventData.data?.operation === "result")
    ) {
      console.log(
        `[FloatingIcon] 📤 Sending poll ${latestPollEventData.data?.operation} event to sidepanel:`,
        latestPollEventData,
      );

      // Add delay to ensure sidepanel is ready (especially for stop_expiry)
      await new Promise((resolve) => setTimeout(resolve, 300));

      try {
        // Send socket event to background, which will forward to sidepanel
        await messaging.sendToBackground(MessageAction.SOCKET_EVENT, {
          eventType: latestPollEventData.eventType,
          data: latestPollEventData.data,
        });
        console.log(
          `[FloatingIcon] ✅ Poll ${latestPollEventData.data?.operation} event sent to sidepanel`,
        );
      } catch (socketError) {
        console.error(
          "[FloatingIcon] ❌ Failed to send poll event:",
          socketError,
        );
        // If sending fails, the event is already stored in LATEST_POLL_STOP_EXPIRY
        // so sidepanel will pick it up when it opens
      }
    }

    await hideNotification();
  } catch (error) {
    console.error("[FloatingIcon] ❌ Failed to open sidepanel:", error);
  }
};

// Track injection state to prevent race conditions
let isInjecting = false;
const SEEKBAR_ACTION_BUTTON_ID = "pi-lens-seekbar-action-button";
const SEEKBAR_ACTION_ICON_PATH = "icons/pi-lens-seekbar.svg";

// Observer to hide dropdown when YouTube controls hide or player is removed
let seekbarControlsObserver: MutationObserver | null = null;
let seekbarPlayerObserver: MutationObserver | null = null;
let seekbarIntersectionObserver: IntersectionObserver | null = null;
let seekbarNavigationHandler: (() => void) | null = null;

const getSeekbarControlsContainer = (): HTMLElement | null => {
  return document.querySelector(".ytp-right-controls") as HTMLElement | null;
};

const createSeekbarActionButton = (): HTMLElement => {
  const button = document.createElement("button");
  button.id = SEEKBAR_ACTION_BUTTON_ID;
  button.className = "pi-lens-seekbar-action-button ytp-button";
  button.setAttribute("type", "button");
  button.setAttribute("aria-label", "Pi Lens actions");
  button.setAttribute("title", "Pi Lens");

  const icon = document.createElement("img");
  icon.className = "pi-lens-seekbar-action-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.src = getExtensionUrl(SEEKBAR_ACTION_ICON_PATH);
  icon.alt = "";
  icon.decoding = "async";
  icon.loading = "eager";

  icon.addEventListener("error", () => {
    console.error("[FloatingIcon] Failed to load seekbar icon asset", {
      path: SEEKBAR_ACTION_ICON_PATH,
    });
  });

  button.appendChild(icon);
  return button;
};

const injectSeekbarActionButton = (retryCount = 0): void => {
  const MAX_RETRIES = 10;
  const RETRY_DELAY = 500;

  if (!isWatchPage()) {
    return;
  }

  if (document.getElementById(SEEKBAR_ACTION_BUTTON_ID)) {
    return;
  }

  const controlsContainer = getSeekbarControlsContainer();
  if (!controlsContainer) {
    if (retryCount < MAX_RETRIES) {
      setTimeout(() => injectSeekbarActionButton(retryCount + 1), RETRY_DELAY);
    }
    return;
  }

  const seekbarButton = createSeekbarActionButton();

  seekbarButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleSeekbarDropdown(seekbarButton);
  });

  seekbarButton.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      toggleSeekbarDropdown(seekbarButton);
    }
  });

  controlsContainer.insertBefore(seekbarButton, controlsContainer.firstChild);

  // Setup observer to hide dropdown when controls hide
  setupSeekbarControlsObserver();
};

const setupSeekbarControlsObserver = (): void => {
  // Clean up existing observers
  if (seekbarControlsObserver) {
    seekbarControlsObserver.disconnect();
    seekbarControlsObserver = null;
  }
  if (seekbarPlayerObserver) {
    seekbarPlayerObserver.disconnect();
    seekbarPlayerObserver = null;
  }
  if (seekbarIntersectionObserver) {
    seekbarIntersectionObserver.disconnect();
    seekbarIntersectionObserver = null;
  }

  // Find the video container that YouTube adds autohide classes to
  const videoContainer = document.querySelector(".html5-video-player");
  if (!videoContainer) {
    return;
  }

  // Observer 1: Watch for class changes (controls hide/show)
  seekbarControlsObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (
        mutation.type === "attributes" &&
        mutation.attributeName === "class"
      ) {
        const container = mutation.target as HTMLElement;
        // YouTube adds 'ytp-autohide' class when controls are hidden
        if (container.classList.contains("ytp-autohide")) {
          closeSeekbarDropdown();
        }
      }
    }
  });

  seekbarControlsObserver.observe(videoContainer, {
    attributes: true,
    attributeFilter: ["class"],
  });

  // Observer 2: Watch for video player removal from DOM
  const playerParent = videoContainer.parentElement;
  if (playerParent) {
    seekbarPlayerObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "childList") {
          // Check if video player was removed
          const playerStillExists = document.querySelector(
            ".html5-video-player",
          );
          if (!playerStillExists) {
            closeSeekbarDropdown();
            // Clean up observers since player is gone
            if (seekbarControlsObserver) {
              seekbarControlsObserver.disconnect();
              seekbarControlsObserver = null;
            }
            if (seekbarPlayerObserver) {
              seekbarPlayerObserver.disconnect();
              seekbarPlayerObserver = null;
            }
            if (seekbarIntersectionObserver) {
              seekbarIntersectionObserver.disconnect();
              seekbarIntersectionObserver = null;
            }
          }
        }
      }
    });

    seekbarPlayerObserver.observe(playerParent, {
      childList: true,
      subtree: true,
    });
  }

  // Observer 3: Watch for video player scrolling out of viewport
  seekbarIntersectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        // Close dropdown when video player is mostly out of view
        // intersectionRatio < 0.5 means less than 50% of video is visible
        if (entry.intersectionRatio < 0.5) {
          closeSeekbarDropdown();
        }
      });
    },
    {
      // Monitor at multiple thresholds to catch scrolling
      threshold: [0, 0.25, 0.5, 0.75, 1.0],
    },
  );

  seekbarIntersectionObserver.observe(videoContainer);

  // Also close dropdown on navigation (URL change)
  seekbarNavigationHandler = () => {
    if (!isWatchPage()) {
      closeSeekbarDropdown();
    }
  };

  // Listen for YouTube's navigation events
  window.addEventListener("yt-navigate-start", seekbarNavigationHandler);
  window.addEventListener("popstate", seekbarNavigationHandler);
};

export const injectFloatingIcon = (): void => {
  // Only inject on watch pages
  if (!isWatchPage()) {
    console.log("Floating icon injection skipped - not on watch page");
    return;
  }

  // Prevent duplicate injection
  if (document.getElementById("pi-lens-floating-icon")) {
    console.log("Floating icon already exists, skipping injection");
    return;
  }

  // Prevent race condition during injection
  if (isInjecting) {
    console.log("Injection already in progress, skipping");
    return;
  }

  isInjecting = true;

  // Inject styles
  injectStyles();

  // Create the wrapper container (includes floating icon and notification)
  const wrapper = createFloatingIconWrapper();
  const floatingIcon = wrapper.querySelector(
    "#pi-lens-floating-icon",
  ) as HTMLElement;

  // Create dropdown
  const dropdown = createDropdown(DROPDOWN_OPTIONS);

  // Create drag state
  const dragState = createDragState();

  // Setup keyboard handler
  setupKeyboardHandler(floatingIcon);

  // Setup drag handlers (handles both drag and click)
  setupDragHandlers(
    floatingIcon,
    dragState,
    (wasDragging) => {
      if (!wasDragging) {
        // It was a click, not a drag
        handleIconClick(floatingIcon);
      }
    },
    updateNotificationPosition,
    startDormantTimer, // Restart dormant timer after snap completes
  );

  // Setup outside click handler to close dropdown
  setupOutsideClickHandler(floatingIcon);

  // Wait for body and inject
  waitForBody((body) => {
    // Double-check before appending (in case another injection happened during wait)
    if (document.getElementById("pi-lens-floating-icon")) {
      console.log("Floating icon was created while waiting, skipping append");
      isInjecting = false;
      return;
    }

    body.appendChild(wrapper);
    body.appendChild(dropdown);
    injectSeekbarDropdown();
    injectSeekbarActionButton();

    setDropdownCloseCallback(() => {
      void applyPendingFloatingDropdownVideoEntityUpdate();
    });

    isInjecting = false;
    console.log("Floating icon injected successfully");

    // Setup dormant state listeners (must be after wrapper is in DOM)
    setupDormantStateListeners(floatingIcon);

    // Load saved position AFTER wrapper is in DOM; then try coachmark once layout is settled
    void applySavedPosition(floatingIcon)
      .then(() => {
        requestAnimationFrame(() => tryShowFloatingIconAskAiCoachmark());
      })
      .catch((error) => {
        console.error("Error applying saved position:", error);
        requestAnimationFrame(() => tryShowFloatingIconAskAiCoachmark());
      });

    // Check for login status and enable options if not logged in
    void (async () => {
      const loggedIn = await isExtensionStorageLoggedIn();
      if (!loggedIn) {
        console.log(
          "[FloatingIcon] Not logged in on init, enabling all dropdown options for login",
        );
        setOptionState(SidepanelOptionId.POLLS, DropdownUiState.DEFAULT);
        setOptionState(SidepanelOptionId.PYQS, DropdownUiState.DEFAULT);
        setOptionState(SidepanelOptionId.QUIZ, DropdownUiState.DEFAULT);
        setOptionState(SidepanelOptionId.RESOURCES, DropdownUiState.DEFAULT);
        setOptionState(SidepanelOptionId.ASK_AI, DropdownUiState.DEFAULT);
      }
    })();

    // Retry Ask AI coachmark when user logs in or video entity becomes available after init;
    // remove it when navigating to a video where Ask AI is not available.
    if (chrome.storage?.onChanged?.addListener) {
      if (
        askAiCoachmarkStorageListener &&
        chrome.storage?.onChanged?.removeListener
      ) {
        chrome.storage.onChanged.removeListener(askAiCoachmarkStorageListener);
      }
      askAiCoachmarkStorageListener = (changes, areaName) => {
        if (areaName !== "local") return;

        const tokenAdded = changes[StorageKey.TOKEN_CONTEXT]?.newValue && !changes[StorageKey.TOKEN_CONTEXT]?.oldValue;
        const userAdded = changes[StorageKey.USER_DETAILS]?.newValue && !changes[StorageKey.USER_DETAILS]?.oldValue;
        const videoEntityUpdated = !!changes.CURRENT_VIDEO_ENTITY?.newValue;
        let onboardingCompleted = false;
        if (changes["onboarding_status"]) {
          try {
            const raw = changes["onboarding_status"].newValue;
            const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
            const oldRaw = changes["onboarding_status"].oldValue;
            const oldParsed = oldRaw && typeof oldRaw === "string" ? JSON.parse(oldRaw) : oldRaw;
            onboardingCompleted = parsed?.hasOnboardingData === true && oldParsed?.hasOnboardingData !== true;
          } catch {
            // ignore parse errors
          }
        }

        if (tokenAdded || userAdded || onboardingCompleted) {
          requestAnimationFrame(() => tryShowFloatingIconAskAiCoachmark());
        }

        if (videoEntityUpdated) {
          void isAskAiVisibleInVideoEntity().then((visible) => {
            if (visible) {
              requestAnimationFrame(() => tryShowFloatingIconAskAiCoachmark());
            } else {
              removeDropdownCoachmark();
            }
          });
        }
      };
      chrome.storage.onChanged.addListener(askAiCoachmarkStorageListener);
    }

    const handleResize = () => {
      const icon = document.getElementById(
        "pi-lens-floating-icon",
      ) as HTMLElement | null;

      if (!icon) {
        return;
      }

      if ((handleResize as any).rafId) {
        cancelAnimationFrame((handleResize as any).rafId);
      }

      (handleResize as any).rafId = requestAnimationFrame(() => {
        ensureFloatingIconInViewport(icon).catch((error) => {
          console.error(
            "[FloatingIcon] Error ensuring icon in viewport on resize:",
            error,
          );
        });
      });
    };

    (window as any).__piLensFloatingIconResizeHandler = handleResize;
    window.addEventListener("resize", handleResize);

    // Check stored video entity state and apply it to dropdown options
    // This ensures that even if VIDEO_ENTITY_UPDATE message arrived before initialization,
    // the state will be properly set after initialization
    checkAndApplyStoredVideoEntityState().catch((error) => {
      console.error(
        "[FloatingIcon] Error checking and applying stored video entity state on init:",
        error,
      );
    });

    // Delayed retry: if auth-sync hasn't completed by the time of init (e.g. fresh install),
    // retry after 3 seconds to pick up synced credentials and trigger entity fetch
    setTimeout(() => {
      checkAndApplyStoredVideoEntityState().catch((error) => {
        console.error(
          "[FloatingIcon] Error on delayed retry of stored video entity state check:",
          error,
        );
      });
    }, 3000);

    // Initialize socket connection and event listeners
    // Socket library handles connection state and prevents duplicates
    initializeSocketConnection().catch((error) => {
      console.error("[FloatingIcon] ❌ Error initializing socket:", error);
    });
  });
};

/**
 * Initialize socket connection and setup event listeners
 * Socket library handles connection state and prevents duplicates automatically
 */
const initializeSocketConnection = async (): Promise<void> => {
  console.log("[FloatingIcon] 🚀 Initializing socket connection...");

  // Setup sidepanel state listener to hide notifications when sidepanel opens
  setupSidepanelStateListener();

  // Trigger socket connection - force reconnect on page load to ensure fresh connection
  // This handles cases where socket appears connected but is actually disconnected
  setTimeout(() => {
    detectAndConnectSocket(true).catch((error) => {
      console.error("[FloatingIcon] ❌ Socket connection error:", error);
    });
  }, 500);

  // Setup periodic socket health-check (idempotent)
  if (socketHealthCheckIntervalId === null) {
    console.log(
      "[FloatingIcon] 🩺 Setting up periodic socket health-check interval",
    );

    socketHealthCheckIntervalId = window.setInterval(async () => {
      try {
        const status = (await messaging.sendToBackground(
          MessageAction.CHECK_SOCKET_STATUS,
          {},
        )) as { isConnected?: boolean };

        if (!status?.isConnected) {
          console.log(
            "[FloatingIcon] 🔄 Socket NOT connected, triggering reconnect via detectAndConnectSocket",
          );
          // Force reconnect when health check detects disconnection
          detectAndConnectSocket(true).catch((error) => {
            console.error(
              "[FloatingIcon] ❌ Socket reconnect error from health-check:",
              error,
            );
          });
        } else {
          console.log("[FloatingIcon] ✅ Socket health-check: CONNECTED");
        }
      } catch (error) {
        console.error(
          "[FloatingIcon] ❌ Error during socket health-check:",
          error,
        );
      }
    }, SOCKET_HEALTH_CHECK_INTERVAL_MS); // 15s interval for faster recovery
  }

  // Setup socket event listener for poll events
  messaging.on(MessageAction.SOCKET_EVENT, async (message) => {
    const { eventType, data } = (message.payload as {
      eventType: string;
      data: any;
    }) || { eventType: "", data: null };

    console.log("[FloatingIcon] 📨 Socket event received:", {
      eventType,
      data,
    });

    // When poll event arrives, trigger polls dropdown option
    if (eventType === "poll") {
      console.log(
        "[FloatingIcon] 📊 Poll event received, triggering polls option...",
      );

      // Store latest poll event data for sending when sidepanel opens
      latestPollEventData = { eventType, data };

      // Show quick notification for poll start
      if (data?.operation === "start") {
        showNotification(
          `${SocketNotification.POLL_STARTED}`,
          500000,
          openPollsSidePanel,
          SidepanelOptionId.POLLS,
          NotificationCategory.WATCH_PAGE,
        ).catch((error) => {
          console.error("Error showing poll started notification:", error);
        });
      }

      if (data?.operation === "result") {
        showNotification(
          `${SocketNotification.POLL_RESULT}`,
          500000,
          openPollsSidePanel,
          SidepanelOptionId.POLLS,
          NotificationCategory.WATCH_PAGE,
        ).catch((error) => {
          console.error("Error showing poll result notification:", error);
        });
      }

      if (data?.operation === "stop_expiry") {
        showNotification(
          `${SocketNotification.STOP_EXPIRY}`,
          500000,
          openPollsSidePanel,
          SidepanelOptionId.POLLS,
          NotificationCategory.WATCH_PAGE,
        ).catch((error) => {
          console.error("Error showing poll result notification:", error);
        });
      }
    }

    return { success: true };
  });

  console.log("[FloatingIcon] ✅ Socket event listener setup complete");
};

export const removeFloatingIcon = (): void => {
  const wrapper = document.getElementById("pi-lens-wrapper");
  const floatingIcon = document.getElementById("pi-lens-floating-icon");
  const dropdown = document.getElementById("pi-lens-dropdown");
  const seekbarActionButton = document.getElementById(SEEKBAR_ACTION_BUTTON_ID);

  // Close dropdown before removing to ensure clean state
  if (dropdown && dropdown.classList.contains("open")) {
    closeDropdown();
  }

  // Remove outside click handler
  removeOutsideClickHandler();

  // Remove notification
  removeNotification();

  // Cleanup animation manager
  if (animationManager) {
    animationManager.destroy();
    animationManager = null;
  }

  // Cleanup notification position update RAF
  if (notificationUpdateRafId !== null) {
    cancelAnimationFrame(notificationUpdateRafId);
    notificationUpdateRafId = null;
  }

  // Cleanup dormant state timer
  cancelDormantTimer();
  isDormant = false;
  setSnappedEdge(null);

  // Remove wrapper (which contains both icon and notification)
  if (wrapper) {
    wrapper.remove();
    console.log("Floating icon removed");
  } else if (floatingIcon) {
    // Fallback: remove icon directly if wrapper doesn't exist
    floatingIcon.remove();
    console.log("Floating icon removed");
  }

  if (dropdown) {
    dropdown.remove();
  }

  removeSeekbarDropdown();

  // Cleanup seekbar observers
  if (seekbarControlsObserver) {
    seekbarControlsObserver.disconnect();
    seekbarControlsObserver = null;
  }
  if (seekbarPlayerObserver) {
    seekbarPlayerObserver.disconnect();
    seekbarPlayerObserver = null;
  }
  if (seekbarIntersectionObserver) {
    seekbarIntersectionObserver.disconnect();
    seekbarIntersectionObserver = null;
  }

  // Cleanup navigation event listeners
  if (seekbarNavigationHandler) {
    window.removeEventListener("yt-navigate-start", seekbarNavigationHandler);
    window.removeEventListener("popstate", seekbarNavigationHandler);
    seekbarNavigationHandler = null;
  }

  if (seekbarActionButton) {
    seekbarActionButton.remove();
  }

  removeStyles();

  const resizeHandler = (window as any).__piLensFloatingIconResizeHandler as
    | ((this: Window, ev: UIEvent) => void)
    | undefined;

  if (resizeHandler) {
    window.removeEventListener("resize", resizeHandler);
    (window as any).__piLensFloatingIconResizeHandler = undefined;
  }

  if (
    askAiCoachmarkStorageListener &&
    chrome.storage?.onChanged?.removeListener
  ) {
    chrome.storage.onChanged.removeListener(askAiCoachmarkStorageListener);
    askAiCoachmarkStorageListener = null;
  }

  // Reset injection state
  isInjecting = false;
};
