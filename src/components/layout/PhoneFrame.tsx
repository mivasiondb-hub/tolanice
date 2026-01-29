import { ReactNode } from "react";

interface PhoneFrameProps {
  children: ReactNode;
}

const PhoneFrame = ({ children }: PhoneFrameProps) => {
  return (
    <div className="min-h-screen w-full bg-background">
      {/* Responsive Content - Mobile: full width, Desktop: max-width with centered layout */}
      <div className="h-screen w-full lg:max-w-7xl lg:mx-auto overflow-hidden relative">
        {children}
      </div>
    </div>
  );
};

export default PhoneFrame;
