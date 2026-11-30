import Image from "next/image";

export function YuTaraLogo({
  priority = false,
  variant = "default",
}: {
  priority?: boolean;
  variant?: "default" | "light";
}) {
  return (
    <span className={variant === "light" ? "brand-logo-pill" : "brand-logo-wrap"}>
      <Image
        className="brand-logo brand-logo-large"
        src="/yutara-logo.png"
        alt="YuTara"
        width={136}
        height={40}
        priority={priority}
        unoptimized
      />
    </span>
  );
}
