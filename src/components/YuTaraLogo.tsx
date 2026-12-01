import Image from "next/image";

export function YuTaraLogo({
  priority = false,
  size = "md",
}: {
  priority?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? { width: 184, height: 56, className: "brand-logo brand-logo-auth" }
      : size === "sm"
        ? { width: 132, height: 40, className: "brand-logo" }
        : { width: 158, height: 48, className: "brand-logo brand-logo-large" };

  return (
    <Image
      className={dims.className}
      src="/yutara-logo.svg"
      alt="YuTara"
      width={dims.width}
      height={dims.height}
      priority={priority}
    />
  );
}
