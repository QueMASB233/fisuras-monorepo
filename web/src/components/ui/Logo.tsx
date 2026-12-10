export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="12" fill="#0A84FF" />
      <path
        d="M13 7.5c3.2 4.4 1.4 7.2 4.2 9.2 2.2 1.6 1.2 3.4 3.6 6.2 1.5 1.8 2.2 3.4 2.6 5.6"
        fill="none"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M18.5 11.5c-1.6 2.4-.6 4.2-2.8 5.8"
        fill="none"
        stroke="white"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

export function LaunchScreen() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black">
      <div className="flex flex-col items-center gap-4">
        <Logo size={72} />
        <div className="text-[17px] font-semibold tracking-[-0.02em]">Fisura</div>
      </div>
    </div>
  );
}
