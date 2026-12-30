import Link from "next/link";
import { logo, siteName } from "@/lib/site";

type Props = {
  href?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  priority?: boolean;
};

const sizes = {
  sm: "h-9 w-auto",
  md: "h-11 w-auto",
  lg: "h-14 w-auto sm:h-16",
  xl: "h-20 w-auto sm:h-24",
};

/** Animated DEWEL bell logo — never stretch; reduced-motion handled in CSS. */
export default function Logo({ href = "/", size = "md", className = "", priority = false }: Props) {
  const img = (
    <img
      src={logo}
      alt={siteName}
      className={`logo-animated object-contain ${sizes[size]} ${className}`}
      width={size === "xl" ? 160 : size === "lg" ? 120 : size === "md" ? 88 : 72}
      height={size === "xl" ? 160 : size === "lg" ? 120 : size === "md" ? 88 : 72}
      decoding={priority ? "sync" : "async"}
      loading={priority ? "eager" : "lazy"}
      draggable={false}
    />
  );
  if (href === null || href === "") return img;
  return (
    <Link href={href} className="inline-flex shrink-0 items-center focus-visible:rounded-lg" aria-label={siteName}>
      {img}
    </Link>
  );
}
