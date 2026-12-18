import React from "react";

interface IslayLogoProps {
  inverted?: boolean;
  subtitle?: string;
}

export const IslayLogo: React.FC<IslayLogoProps> = ({
  inverted = false,
  subtitle = "MOLLENDO · ISLAY",
}) => {
  const strokeMain = inverted ? "#FFFFFF" : "#0B2545";
  const nodeMid = inverted ? "#06B6D4" : "#0F5C58";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="1.5" y="1.5" width="25" height="25" rx="6" stroke={strokeMain} strokeWidth="1.5" />
        <circle cx="7.5" cy="8.5" r="2" fill={strokeMain} />
        <circle cx="14" cy="7" r="2" fill={nodeMid} />
        <circle cx="20.5" cy="8.5" r="2" fill="#C85A32" />
        <path
          d="M8.8 10L12.5 16.5M14 9V16.5M19.2 10L15.5 16.5"
          stroke={strokeMain}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M6 17.5H22M9 17.5V21M19 17.5V21"
          stroke={strokeMain}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path d="M6 21.5H22" stroke="#06B6D4" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display text-[17px] font-bold tracking-tight ${
            inverted ? "text-white" : "text-primary"
          }`}
        >
          Islay Connect
        </span>
        {subtitle && (
          <span
            className={`font-mono text-[10px] tracking-wide mt-0.5 ${
              inverted ? "text-primary-container" : "text-on-surface-variant"
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};
