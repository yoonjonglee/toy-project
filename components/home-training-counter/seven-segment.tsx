import { cn } from "@/lib/utils";

const SEGMENTS: Record<string, string> = {
  a: "4,2 28,2 24,6 8,6",
  b: "30,4 30,26 26,23 26,8",
  c: "30,30 30,52 26,48 26,33",
  d: "4,54 28,54 24,50 8,50",
  e: "2,30 2,52 6,48 6,33",
  f: "2,4 2,26 6,23 6,8",
  g: "5,28 9,25 23,25 27,28 23,31 9,31",
};

const DIGITS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abged",
  "3": "abgcd",
  "4": "fgbc",
  "5": "afgcd",
  "6": "afgedc",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcfgd",
};

export function SevenSegment({
  value,
  digits = 2,
  className,
}: {
  value: number;
  digits?: number;
  className?: string;
}) {
  const text = String(Math.max(0, value)).padStart(digits, "0");
  return (
    <span role="img" aria-label={String(value)} className={cn("flex h-14 gap-1.5", className)}>
      {[...text].map((digit, i) => (
        <svg key={i} viewBox="0 0 32 56" className="h-full w-auto" aria-hidden="true">
          {Object.entries(SEGMENTS).map(([name, points]) => (
            <polygon
              key={name}
              points={points}
              className={DIGITS[digit]?.includes(name) ? "fill-current" : "fill-current opacity-[0.07]"}
            />
          ))}
        </svg>
      ))}
    </span>
  );
}
