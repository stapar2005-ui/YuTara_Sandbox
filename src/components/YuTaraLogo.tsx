import Image from "next/image";

export function YuTaraLogo({
  priority = false,
  variant = "default",
}: {
  priority?: boolean;
  variant?: "default" | "light";
}) {
  const src = variant === "light" ? "/yutara-logo-light.svg" : "/yutara-logo.svg";
  return (
    <Image
      className="brand-logo brand-logo-large"
      src={src}
      alt="YuTara"
      width={156}
      height={44}
      priority={priority}
      unoptimized
    />
  );
}
