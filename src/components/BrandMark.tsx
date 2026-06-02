// Lucidly logomark. Path from AssetsLogos/Brand Logo/Logo - Dark.svg.
// Uses currentColor so it inherits the surrounding text color.
export function BrandMark({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M182.738 156.181C164.745 182.629 134.401 200 99.9999 200C65.5991 200 35.2553 182.629 17.2615 156.181H182.738ZM194.644 132.371H5.35574C1.88398 122.218 0 111.329 0 100C0 89.5488 1.60328 79.472 4.57732 70.0023H195.423C198.397 79.472 200 89.5488 200 100C200 111.329 198.116 122.218 194.644 132.371ZM184.305 46.1927H15.6954C33.4615 18.4148 64.5802 0 99.9999 0C135.42 0 166.538 18.4148 184.305 46.1927Z"
        fill="currentColor"
      />
    </svg>
  );
}
