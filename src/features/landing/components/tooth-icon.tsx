import type { SVGProps } from "react";

// A tooth in lucide's line style (lucide has none), for the dental clinic parts
// of the front page.
export function ToothIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 5.5C10.5 3.5 7.5 3 6 4.5 4 6.5 4.5 9.5 5 11.5c.5 2 .5 4 1 6s1.5 4 2.5 4 1.5-2 2-4c.3-1 .7-1.5 1.5-1.5s1.2.5 1.5 1.5c.5 2 1 4 2 4s2-2 2.5-4 .5-4 1-6 1-5-1-7c-1.5-1.5-4.5-1-6 1Z" />
    </svg>
  );
}
