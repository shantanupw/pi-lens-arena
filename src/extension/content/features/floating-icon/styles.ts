/**
 * Styles for the floating icon
 */

export const getFloatingIconStyles = (): string => {
  return `
    @keyframes snapPulse {
      0% {
        transform: scale(0.9);
        box-shadow: none;
      }
      40% {
        transform: scale(1.15);
        box-shadow: none;
      }
      65% {
        transform: scale(0.95);
        box-shadow: none;
      }
      85% {
        transform: scale(1.05);
        box-shadow: none;
      }
      100% {
        transform: scale(1);
        box-shadow: none;
      }
    }
    
    @keyframes floatIn {
      0% {
        opacity: 0.7;
        filter: blur(2px) brightness(1.3);
      }
      50% {
        opacity: 0.85;
        filter: blur(1px) brightness(1.15);
      }
      100% {
        opacity: 1;
        filter: blur(0px) brightness(1);
      }
    }
    
    @keyframes glowPulse {
      0%, 100% {
        filter: none;
      }
      50% {
        filter: none;
      }
    }
    
    @keyframes loadingDots {
      0% {
        transform: rotate(0deg);
      }
      100% {
        transform: rotate(360deg);
      }
    }

    @keyframes dropdownCoachmarkIn {
      0% {
        opacity: 0;
        transform: translateY(4px) scale(0.98);
      }
      100% {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    /* Wrapper container for floating icon and notification */
    #pi-lens-wrapper {
      position: fixed;
      z-index: 9999;
      display: flex;
      align-items: flex-start;
      pointer-events: none;
    }

    #pi-lens-seekbar-action-button {
      width: 40px;
      height: 40px;
      min-width: 40px;
      min-height: 40px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      margin-right: 2px;
      border: none;
      background: transparent;
      cursor: pointer;
      border-radius: 9999px;
      outline: none;
    }

    #pi-lens-seekbar-action-button:hover {
      background: rgba(255, 255, 255, 0.12);
    }

    #pi-lens-seekbar-action-button:focus-visible {
      outline: 2px solid rgba(255, 255, 255, 0.8);
      outline-offset: 2px;
    }

    #pi-lens-seekbar-action-button .pi-lens-seekbar-action-icon {
      width: 20px;
      height: 20px;
      display: block;
      object-fit: contain;
      opacity: 1;
      visibility: visible;
      filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.65));
      pointer-events: none;
    }

    #pi-lens-seekbar-action-button.dropdown-open {
      background: rgba(255, 255, 255, 0.2);
    }

    #pi-lens-seekbar-dropdown {
      position: fixed;
      z-index: 10002;
      width: fit-content;
      min-width: 0;
      background: #17171c;
      border-radius: 16px;
      padding: 8px;
      border: none;
      opacity: 0;
      visibility: hidden;
      transform: translateY(6px);
      transition: opacity 0.18s ease, transform 0.18s ease, visibility 0.18s ease;
      box-shadow: 0 12px 24px rgba(0, 0, 0, 0.42);
      pointer-events: none;
    }

    #pi-lens-seekbar-dropdown.open {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
      pointer-events: auto;
    }

    .pi-lens-seekbar-dropdown-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: stretch;
    }

    .pi-lens-seekbar-dropdown-item {
      width: 100%;
      border: none;
      background: transparent;
      color: #bfbfbf;
      min-height: 0;
      border-radius: 100px;
      padding: 8px;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 2px;
      font-size: 14px;
      line-height: 20px;
      font-weight: 400;
      cursor: pointer;
      text-align: left;
      transition: background 0.12s ease, color 0.12s ease;
      outline: none;
      font-family: "Reddit Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }

    .pi-lens-seekbar-dropdown-item:focus-visible {
      outline: 2px solid rgba(255, 255, 255, 0.8);
      outline-offset: 2px;
    }

    .pi-lens-seekbar-dropdown-item[data-state="disabled"],
    .pi-lens-seekbar-dropdown-item[data-state="retry"] {
      cursor: default;
      opacity: 0.82;
    }

    .pi-lens-seekbar-dropdown-item[data-state="loading"] {
      cursor: wait;
    }

    .pi-lens-seekbar-dropdown-item.active {
      background: linear-gradient(90deg, #d9d9da 0%, #b3b3bc 100%);
      color: #09090b;
      border-radius: 8px;
    }

    .pi-lens-seekbar-dropdown-item:hover:not(.active) {
      background: rgba(255, 255, 255, 0.08);
      color: #d8d8de;
    }

    .pi-lens-seekbar-dropdown-icon {
      width: 20px;
      height: 20px;
      display: block;
      flex-shrink: 0;
      object-fit: contain;
      pointer-events: none;
    }

    .pi-lens-seekbar-dropdown-label {
      font-size: 14px;
      line-height: 20px;
      padding: 0 4px;
      font-weight: 400;
      white-space: nowrap;
    }

    .pi-lens-seekbar-item-status {
      margin-left: auto;
      min-width: 18px;
      height: 18px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .pi-lens-seekbar-row-loader {
      width: 14px;
      height: 14px;
      border-radius: 9999px;
      border: 2px solid rgba(255, 255, 255, 0.25);
      border-top-color: rgba(255, 255, 255, 0.92);
      animation: loadingDots 0.85s linear infinite;
    }

    .pi-lens-seekbar-info-icon {
      width: 16px;
      height: 16px;
      border-radius: 9999px;
      border: 1px solid rgba(255, 255, 255, 0.55);
      color: rgba(255, 255, 255, 0.9);
      font-size: 11px;
      line-height: 1;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: help;
      pointer-events: auto;
      user-select: none;
    }

    #pi-lens-seekbar-tooltip {
      position: fixed;
      z-index: 10003;
      max-width: 280px;
      padding: 8px 10px;
      border-radius: 8px;
      background: rgba(22, 22, 26, 0.96);
      color: #f2f3f7;
      font-size: 12px;
      line-height: 16px;
      opacity: 0;
      visibility: hidden;
      transform: translateY(4px);
      transition: opacity 0.12s ease, transform 0.12s ease, visibility 0.12s ease;
      pointer-events: none;
      box-shadow: 0 8px 16px rgba(0, 0, 0, 0.35);
      font-family: "Reddit Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }

    #pi-lens-seekbar-tooltip.show {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
    }

    /* Dormant state - icon is half-hidden at the edge after 5s inactivity */
    #pi-lens-wrapper.dormant {
      transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1) !important;
    }

    /* Dormant state transforms - move half the icon off-screen (36px = 72px/2) */
    #pi-lens-wrapper.dormant.dormant-right {
      transform: translateX(58px);
      opacity: 0.5;
    }

    #pi-lens-wrapper.dormant.dormant-left {
      transform: translateX(-58px);
      opacity: 0.5;
    }

    #pi-lens-wrapper.dormant.dormant-top {
      transform: translateY(-58px);
      opacity: 0.5;
    }

    #pi-lens-wrapper.dormant.dormant-bottom {
      transform: translateY(58px);
      opacity: 0.5;
    }

    /* Wake up from dormant state on hover - smooth return */
    #pi-lens-wrapper.dormant-waking {
      transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
      transform: translateX(0) translateY(0) !important;
    }
    
    #pi-lens-floating-icon {
      position: relative;
      width: 72px;
      height: 72px;
      background: transparent;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: grab;
      box-shadow: none;
      pointer-events: auto;
      transition: transform 0.3s ease;
      border: none;
      outline: none;
      user-select: none;
      -webkit-user-select: none;
      touch-action: none;
      overflow: visible;
      flex-shrink: 0;
    }
    
    #pi-lens-floating-icon:focus,
    #pi-lens-floating-icon:focus-visible {
      outline: none;
      border: none;
      box-shadow: none;
    }
    
    #pi-lens-floating-icon.dropdown-open {
      cursor: default;
    }
    
    #pi-lens-floating-icon.dragging {
      cursor: grabbing;
      transition: none;
      box-shadow: none;
    }
    
    #pi-lens-floating-icon.snapping {
      cursor: grab;
      animation: snapPulse 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards,
                 floatIn 0.4s ease-out forwards,
                 glowPulse 0.6s ease-in-out forwards;
      will-change: transform, opacity, filter;
    }
    
    #pi-lens-floating-icon.snapping .pi-lens-icon-container {
      animation: glowPulse 0.2s ease-in-out forwards;
    }
    
    #pi-lens-floating-icon:hover:not(.dragging):not(.snapping) {
      box-shadow: none !important;
      filter: none !important;
      transform: scale(1.00);
      animation: none !important;
    }
    
    #pi-lens-floating-icon:hover:not(.dragging):not(.snapping) .pi-lens-icon-container {
      filter: none !important;
      animation: none !important;
    }
    
    #pi-lens-floating-icon:active:not(.dragging):not(.snapping) {
      transform: scale(1.00);
    }
    
    .pi-lens-icon-container {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      transition: transform 0.3s ease;
      width: 72px;
      height: 72px;
      flex-shrink: 0;
      overflow: visible;
    }
    
    .pi-lens-lottie-container {
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      margin: 0;
      padding: 0;
      opacity: 0;
      transform: translateY(10px);
      transition: opacity 0.3s ease, transform 0.3s ease;
      will-change: opacity, transform;
    }
    
    .pi-lens-lottie-container.visible {
      opacity: 1;
      transform: translateY(0);
    }
    
    .pi-lens-lottie-container > svg {
      width: 72px !important;
      height: 72px !important;
      pointer-events: none;
      flex-shrink: 0;
      display: block;
      margin: 0;
      padding: 0;
    }
    
    .pi-lens-icon-container > svg {
      width: 72px !important;
      height: 72px !important;
      pointer-events: none;
      transition: width 0.3s ease, height 0.3s ease;
      flex-shrink: 0;
    }
    
    /* Larger size when in loading state - use scale transform to avoid layout shift */
    #pi-lens-floating-icon.loading-state .pi-lens-lottie-container > svg {
      width: 72px !important;
      height: 72px !important;
    }
    
    /* Keep icon container at consistent size to prevent layout shift */
    #pi-lens-floating-icon.loading-state .pi-lens-icon-container {
      width: 72px;
      height: 72px;
    }
    
    /* Keep floating icon at 72px x 72px even when loading to maintain consistent dropdown positioning */
    #pi-lens-floating-icon.loading-state {
      width: 72px;
      height: 72px;
    }
    
    /* Ensure proper centering for loading state */
    #pi-lens-floating-icon.loading-state .pi-lens-lottie-container {
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0;
      padding: 0;
    }
    
    /* Ensure circle-1 container is properly centered when visible */
    .pi-lens-lottie-circle-1 > svg {
      margin: auto;
      transform: scale(1.6) !important;
    }
    
    /* Ensure circle-2 container is properly centered when visible */
    .pi-lens-lottie-circle-2 > svg {
      margin: auto;
    }
    
    .pi-lens-arrow-svg {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) !important;
      pointer-events: none;
      z-index: 10;
      width: 10px !important;
      height: 6px !important;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: visible;
    }
    
    /* Ensure arrow is centered in the active lottie container */
    .pi-lens-lottie-container .pi-lens-arrow-svg {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) !important;
    }
    
    .pi-lens-arrow-svg svg {
      width: 10px !important;
      height: 6px !important;
      min-width: 10px !important;
      min-height: 6px !important;
      max-width: 10px !important;
      max-height: 6px !important;
      display: block;
      transition: none !important;
    }
    
    #pi-lens-floating-icon.dropdown-open {
      transform: scale(1.00);
    }
    
    /* When dropdown is open but NOT in loading state, use 72px */
    #pi-lens-floating-icon.dropdown-open:not(.loading-state) .pi-lens-lottie-container > svg {
      width: 72px !important;
      height: 72px !important;
      transform: scale(1);
      transform-origin: center center;
    }
    
    /* When both dropdown-open and loading-state are present, maintain loading size using scale */
    #pi-lens-floating-icon.dropdown-open.loading-state .pi-lens-lottie-container > svg {
      width: 72px !important;
      height: 72px !important;
      transform: scale(1.333);
      transform-origin: center center;
    }
    
    #pi-lens-dropdown {
      position: fixed;
      z-index: 10000;
      opacity: 0;
      visibility: hidden;
      transform: translateY(-10px);
      transition: opacity 0.2s ease, visibility 0.2s ease, transform 0.2s ease;
      pointer-events: none;
    }
    
    #pi-lens-dropdown.open {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
      pointer-events: auto;
    }
    
    .pi-lens-dropdown-list {
      list-style: none;
      margin: 0;
      padding: 0;
      background: transparent;
      border-radius: 0;
      box-shadow: none;
      min-width: 180px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    
    /* Align items based on dropdown position */
    #pi-lens-dropdown[data-align="right"] .pi-lens-dropdown-list {
      align-items: flex-end;
    }
    
    #pi-lens-dropdown[data-align="left"] .pi-lens-dropdown-list {
      align-items: flex-start;
    }
    
    .pi-lens-dropdown-item {
      margin: 0;
      padding: 0;
      position: relative;
    }
    
    .pi-lens-dropdown-button {
      width: fit-content;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 8px 16px;
      background: #1B2124;
      border: 1px solid #7c58f1;
      cursor: pointer;
      font-size: 18px;
      font-weight: 600;
      color: #FFFFFF;
      text-align: left;
      transition: all 0.15s ease;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      backdrop-filter: blur(6px);
    }
    
    /* Border radius based on dropdown position */
    /* B Right: dropdown below icon on right side */
    .pi-lens-dropdown-button[data-position="b-right"] {
      border-radius: 24px 24px 8px 24px;
    }
    
    /* B Left: dropdown below icon on left side */
    .pi-lens-dropdown-button[data-position="b-left"] {
      border-radius: 24px 24px 24px 8px;
    }
    
    /* T Right: dropdown above icon on right side */
    .pi-lens-dropdown-button[data-position="t-right"] {
      border-radius: 24px 8px 24px 24px;
    }
    
    /* T Left: dropdown above icon on left side */
    .pi-lens-dropdown-button[data-position="t-left"] {
      border-radius: 8px 24px 24px 24px;
    }
    
    /* Disabled/Retry state */
    .pi-lens-dropdown-button[data-state="disabled"],
    .pi-lens-dropdown-button[data-state="retry"],
    .pi-lens-dropdown-button:disabled {
      cursor: not-allowed;
      /* Don't use pointer-events: none - we want to capture clicks to show notification */
    }

    .pi-lens-dropdown-button[data-state="disabled"] .pi-lens-dropdown-label,
    .pi-lens-dropdown-button[data-state="retry"] .pi-lens-dropdown-label,
    .pi-lens-dropdown-button:disabled .pi-lens-dropdown-label {
      opacity: 0.4;
    }
    
    /* Loading state */
    .pi-lens-dropdown-button[data-state="loading"] {
      cursor: wait;
      pointer-events: none;
    }
    
    .pi-lens-dropdown-button:hover:not([data-state="disabled"]):not([data-state="loading"]) {
      border-color: #7c58f1;
      transform: translateY(-1px);
      box-shadow: 0 4px 8px rgba(124, 88, 241, 0.3);
    }
    
    .pi-lens-dropdown-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      flex-shrink: 0;
    }

    .pi-lens-dropdown-button[data-option-id="ask-ai"] {
      gap: 8px;
    }

    .pi-lens-dropdown-button[data-option-id="ask-ai"] .pi-lens-dropdown-icon {
      width: 24px;
      height: 24px;
      border-radius: 9999px;
      background: var(--Auxillary-Link-200, #BCD8F1);
    }

    .pi-lens-dropdown-button[data-option-id="ask-ai"] .pi-lens-dropdown-icon svg {
      width: 16px;
      height: 18px;
      display: block;
      flex-shrink: 0;
    }
    
    .pi-lens-dropdown-label {
      flex: 1;
      white-space: nowrap;
    }

    .pi-lens-dropdown-coachmark {
      position: fixed;
      pointer-events: auto;
      /* Above YouTube player chrome and Pi Lens dropdown (10000); match extension overlay stacking */
      z-index: 2147483646;
      animation: dropdownCoachmarkIn 0.18s ease-out;
      font-family: "Reddit Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }

    /* Arrow pointing left (coachmark opens to the right of anchor) */
    .pi-lens-dropdown-coachmark[data-side="right"]::before {
      content: "";
      position: absolute;
      top: var(--arrow-y, 50%);
      left: -10px;
      transform: translateY(-50%);
      border-width: 8px 10px 8px 0;
      border-style: solid;
      border-color: transparent #17171C transparent transparent;
    }

    /* Arrow pointing right (coachmark opens to the left of anchor) */
    .pi-lens-dropdown-coachmark[data-side="left"]::before {
      content: "";
      position: absolute;
      top: var(--arrow-y, 50%);
      right: -10px;
      transform: translateY(-50%);
      border-width: 8px 0 8px 10px;
      border-style: solid;
      border-color: transparent transparent transparent #17171C;
    }

    .pi-lens-dropdown-coachmark-card {
      width: 320px;
      border-radius: 12px;
      border: 12px solid #17171C;
      background: var(--GreyColors-Grey_10, #17171C);
      box-shadow: 0 18px 40px rgba(0, 0, 0, 0.7);
      overflow: hidden;
      color: #f9fafb;
    }

    .pi-lens-dropdown-coachmark-hero {
      height: 160px;
      background: radial-gradient(circle at 0% 0%, #60a5fa 0%, #4c1d95 35%, #020617 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .pi-lens-dropdown-coachmark-hero-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }

    .pi-lens-dropdown-coachmark-body {
      padding: 16px 20px 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .pi-lens-dropdown-coachmark-body-no-hero {
      gap: 4px;
      padding-top: 12px;
    }

    .pi-lens-dropdown-coachmark-body-no-hero .pi-lens-dropdown-coachmark-title {
      font-size: 20px;
      line-height: 30px;
      font-weight: 700;
    }

    .pi-lens-dropdown-coachmark-body-no-hero .pi-lens-dropdown-coachmark-description {
      font-size: 14px;
      line-height: 20px;
      color: #757575;
    }

    .pi-lens-dropdown-coachmark-title {
      font-size: 16px;
      line-height: 22px;
      font-weight: 600;
      color: #f9fafb;
    }

    .pi-lens-dropdown-coachmark-description {
      font-size: 13px;
      line-height: 18px;
      color: #e5e7eb;
    }

    .pi-lens-dropdown-coachmark-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 12px;
    }

    .pi-lens-coachmark-button {
      min-width: 96px;
      padding: 8px 14px;
      border-radius: 9999px;
      font-size: 13px;
      line-height: 18px;
      font-weight: 500;
      border: 1px solid transparent;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
      font-family: inherit;
    }

    .pi-lens-coachmark-button-secondary {
      background: transparent;
      color: #e5e7eb;
      border-color: rgba(148, 163, 184, 0.7);
    }

    .pi-lens-coachmark-button-secondary:hover {
      border-color: rgba(248, 250, 252, 0.9);
      background: rgba(15, 23, 42, 0.7);
    }

    .pi-lens-coachmark-button-primary {
      background: #f9fafb;
      color: #020617;
      border-color: #f9fafb;
      box-shadow: 0 6px 16px rgba(15, 23, 42, 0.4);
    }

    .pi-lens-coachmark-button-primary:hover {
      background: #e5e7eb;
      border-color: #e5e7eb;
    }
    
    .pi-lens-loading-dots {
      position: relative;
      margin-left: 8px;
      width: 20px;
      height: 20px;
      border-radius: 9999px;
      background: conic-gradient(
        from 0deg,
        rgba(124, 88, 241, 1) 0deg,
        rgba(86, 102, 255, 0.8) 90deg,
        rgba(45, 212, 191, 0.4) 180deg,
        rgba(45, 212, 191, 0.15) 270deg,
        rgba(45, 212, 191, 0) 360deg
      );
      animation: loadingDots 1s linear infinite;
      flex-shrink: 0;
    }
    
    .pi-lens-loading-dots::before {
      content: "";
      position: absolute;
      inset: 3px;
      border-radius: inherit;
      background: #17171C;
    }
    
    /* Hide legacy dot children; container itself is the circular loader */
    .pi-lens-loading-dot {
      display: none;
    }
    
    /* Notification Popup - now positioned relative to wrapper */
    #pi-lens-notification {
      position: absolute;
      z-index: 9998;
      opacity: 0;
      visibility: hidden;
      transform: translateY(10px);
      transition: opacity 0.3s ease, visibility 0.3s ease, transform 0.3s ease;
      pointer-events: none;
      width: max-content;
      max-width: 33vw;
      will-change: transform, opacity;
      top: 0;
    }
    
    #pi-lens-notification.show {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
      pointer-events: auto;
    }
    
    /* Position notification to the right of icon - 40px gap */
    #pi-lens-notification.pi-lens-notification-right {
      left: calc(100% + 12px);
      right: auto;
    }
    
    /* Position notification to the left of icon - 8px gap */
    #pi-lens-notification.pi-lens-notification-left {
      right: calc(100%);
      left: auto;
    }
    
    /* Smooth transition during snap animation - wrapper moves, notification follows automatically */
    #pi-lens-wrapper {
      transition: top 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55), left 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55), right 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55), bottom 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
    }
    
    /* Disable transition during active drag for immediate response */
    #pi-lens-floating-icon.dragging ~ #pi-lens-notification {
      transition: opacity 0.3s ease, visibility 0.3s ease, transform 0.3s ease;
    }
    
    #pi-lens-wrapper:has(#pi-lens-floating-icon.dragging) {
      transition: none;
    }

    #pi-lens-notification.clickable {
      cursor: pointer;
    }
    
    .pi-lens-notification-content {
      padding: 8px 16px;
      background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
      border-radius: 24px 24px 24px 8px;
      outline: 3px solid #8b5cf6;
      outline-offset: -3px;
      display: inline-flex;
      justify-content: flex-start;
      align-items: center;
      gap: 4px;
      box-shadow: 0 8px 24px rgba(79, 70, 229, 0.4);
    }
    
    .pi-lens-notification-text {
      flex: 1;
      text-align: left;
      color: #FFFFFF;
      font-size: 20px;
      font-weight: 600;
      font-family: -apple-system, BlinkMacSystemFont, "Reddit Sans", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 32px;
    }

    /* Ask Ai pause overlay */
    @keyframes pi-lens-askai-overlay-fade-in {
      0% {
        opacity: 0;
        transform: translateY(4px) scale(0.98);
      }
      100% {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    @keyframes pi-lens-askai-overlay-fade-out {
      0% {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      100% {
        opacity: 0;
        transform: translateY(4px) scale(0.98);
      }
    }

    #pi-lens-askai-pause-overlay {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 12%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      pointer-events: none;
      z-index: 10;
    }

    .pi-lens-askai-pause-overlay-inner {
      pointer-events: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 8px 16px;
      border-radius: 4px;
      background-color: rgba(0, 0, 0, 0.7);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
      color: #ffffff;
      font-size: 16px;
      line-height: 24px;
      font-weight: 400;
      font-family: -apple-system, BlinkMacSystemFont, "Reddit Sans", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      letter-spacing: 0.01em;
      opacity: 0;
      transform: translateY(4px) scale(0.98);
      animation: pi-lens-askai-overlay-fade-in 0.25s ease-out forwards;
      white-space: normal;
      text-align: center;
      max-width: 80%;
    }

    .pi-lens-askai-pause-overlay-inner.fade-out {
      animation: pi-lens-askai-overlay-fade-out 0.5s ease-out forwards;
    }

    .pi-lens-askai-pause-overlay-word-highlight {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 3px;
      margin: 0 2px;
      background-color: #f59e0b;
      color: #111827;
      font-weight: 500;
    }

    /* Quiz CTA Nudge Badge — attention-grabbing label above floating icon */
    @keyframes quizCTABounceIn {
      0% {
        opacity: 0;
        transform: translateX(-50%) scale(0.5) translateY(8px);
      }
      60% {
        opacity: 1;
        transform: translateX(-50%) scale(1.08) translateY(-2px);
      }
      100% {
        opacity: 1;
        transform: translateX(-50%) scale(1) translateY(0);
      }
    }

    @keyframes quizCTAPulse {
      0%, 100% {
        box-shadow: 0 2px 12px rgba(251, 191, 36, 0.4), 0 0 0 0 rgba(251, 191, 36, 0.3);
      }
      50% {
        box-shadow: 0 2px 16px rgba(251, 191, 36, 0.6), 0 0 0 6px rgba(251, 191, 36, 0);
      }
    }

    @keyframes quizCTAShimmer {
      0% {
        background-position: -200% center;
      }
      100% {
        background-position: 200% center;
      }
    }

    #pi-lens-quiz-cta {
      position: absolute;
      bottom: calc(100% + 4px);
      left: 50%;
      transform: translateX(-50%);
      z-index: 10001;
      pointer-events: auto;
      cursor: pointer;
      white-space: nowrap;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.3s ease, visibility 0.3s ease;
    }

    #pi-lens-quiz-cta.show {
      opacity: 1;
      visibility: visible;
      animation: quizCTABounceIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    }

    .pi-lens-quiz-cta-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 12px 5px 8px;
      border-radius: 20px;
      background: linear-gradient(135deg, #f59e0b 0%, #ef4444 50%, #f59e0b 100%);
      background-size: 200% auto;
      animation: quizCTAShimmer 3s linear infinite, quizCTAPulse 2s ease-in-out infinite;
      color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, "Reddit Sans", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 12px;
      font-weight: 700;
      line-height: 16px;
      letter-spacing: 0.02em;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
      user-select: none;
      -webkit-user-select: none;
    }

    .pi-lens-quiz-cta-emoji {
      font-size: 14px;
      line-height: 1;
      filter: drop-shadow(0 1px 1px rgba(0,0,0,0.2));
    }

    /* Small arrow/triangle pointing down toward the icon */
    #pi-lens-quiz-cta::after {
      content: "";
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      border-width: 5px 5px 0 5px;
      border-style: solid;
      border-color: #ef4444 transparent transparent transparent;
    }
  `;
};

export const injectStyles = (): void => {
  if (document.getElementById("pi-lens-floating-icon-styles")) {
    return;
  }

  const style = document.createElement("style");
  style.id = "pi-lens-floating-icon-styles";
  style.textContent = getFloatingIconStyles();
  document.head.appendChild(style);
};

export const removeStyles = (): void => {
  const styles = document.getElementById("pi-lens-floating-icon-styles");
  if (styles) {
    styles.remove();
  }
};
