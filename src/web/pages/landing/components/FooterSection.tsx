import piLensLogo from "@icons/Logo.svg";
import googlePlayBadge from "@icons/GooglePlay.svg";
import { CHROME_WEB_STORE_URL } from "@/shared/constants/links.constants";

interface FooterLinkProps {
  text: string;
  onClick?: () => void;
  href?: string;
}

const FooterLink = ({ text, onClick, href }: FooterLinkProps) => {
  const Component = href ? "a" : "button";
  const props = href
    ? { href, target: "_blank", rel: "noopener noreferrer" }
    : { onClick, type: "button" as const };

  return (
    <Component
      {...props}
      className="content-stretch flex items-center justify-center relative shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
    >
      <p className="font-['Reddit_Sans:Regular',sans-serif] font-normal leading-[20px] relative shrink-0 text-[#c1c6ce] text-[14px] text-center">
        {text}
      </p>
    </Component>
  );
};

const FooterSection = () => {
  const handleInstallExtension = () => {
    window.open(CHROME_WEB_STORE_URL, "_blank");
  };

  const handleAndroidApp = () => {
    // Add Google Play Store link here
    window.open("https://play.google.com/store/apps/details?id=live.pw.pilens", "_blank");
  };

  return (
    <div className="content-stretch flex flex-col items-start relative size-full max-w-[1280px] mx-auto">
      <div className="border-0 border-[#b7b7b7] border-solid content-stretch flex flex-col items-start px-4 py-10 pb-6 md:px-20 md:py-14 shrink-0 sticky top-0 w-full">
        <div className="content-stretch flex flex-col md:flex-row md:items-center md:justify-between gap-8 md:gap-0 relative shrink-0 w-full">
          {/* Left Column: Logo and Copyright */}
          <div className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full md:w-[363px]">
            {/* Logo */}
            <div className="content-stretch flex gap-2 items-center relative shrink-0">
              <div className="h-[72px] relative rounded-[16px] shrink-0 w-[72px]">
                <img
                  alt="Pi Lens Logo"
                  src={piLensLogo}
                  className="block max-w-none size-full"
                />
              </div>
              <div className="flex flex-col font-['Reddit_Sans:Bold',sans-serif] font-bold justify-center leading-[0] relative shrink-0 text-[24px] text-center text-white whitespace-nowrap">
                <p className="leading-[32px]">Pi Lens</p>
              </div>
            </div>

            {/* Copyright */}
            <div className="grid-cols-[max-content] grid-rows-[max-content] inline-grid justify-items-start leading-[0] relative shrink-0">
              <div className="col-[1] content-stretch flex items-center justify-center ml-0 mt-0 px-4 py-0 relative row-[1]">
                <p className="font-['Reddit_Sans:Regular',sans-serif] font-normal leading-[20px] relative shrink-0 text-[#c1c6ce] text-[14px]">
                  © {new Date().getFullYear()} PW Copyright and rights reserved
                </p>
              </div>
            </div>
          </div>

          {/* Right Columns: Links */}
          <div className="content-stretch flex flex-col lg:flex-row gap-8 md:gap-[57px] items-start relative shrink-0 w-full md:w-auto">
            {/* Links Row: Two columns side by side on mobile */}
            <div className="content-stretch flex items-start justify-between md:justify-start gap-8 md:gap-[57px] relative shrink-0 w-full md:w-auto">
              {/* First Column: Social/Company Links */}
              <div className="content-stretch flex flex-col gap-6 items-start relative shrink-0">
                <FooterLink
                  text="Follow on Instagram"
                  href="https://instagram.com/physicswallah"
                />
                <FooterLink
                  text="PhysicsWallah Youtube"
                  href="https://youtube.com/@physicswallah"
                />
                <FooterLink text="Company Website" href="https://www.pw.live" />
              </div>

              {/* Second Column: Legal/Policy Links */}
              <div className="content-stretch flex flex-col gap-6 items-start relative shrink-0">
                <FooterLink text="Terms & Conditions" href="#" />
                <FooterLink text="Privacy Policy" href="#" />
              </div>
            </div>

            {/* Third Column: Install Pi Lens */}
            <div className="content-stretch flex flex-col gap-6 items-start relative shrink-0 w-full md:w-auto">
              <FooterLink
                text="Install Pi Lens"
                onClick={handleInstallExtension}
              />
              <div className="content-stretch flex gap-2 items-center justify-start relative shrink-0">
                <FooterLink
                  text="Pi Lens for Android"
                  onClick={handleAndroidApp}
                />
                <div className="h-[18.166px] relative shrink-0 w-[61.253px]">
                  <img
                    alt="Get it on Google Play"
                    src={googlePlayBadge}
                    className="block max-w-none size-full cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={handleAndroidApp}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FooterSection;
