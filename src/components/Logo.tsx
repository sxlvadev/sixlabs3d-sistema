import Image from "next/image";

/** Logo (horizontal ou vertical); no modo escuro troca para a versão com "Labs3D" claro. */
export function Logo({ width, height, className = "", priority, vertical }: { width: number; height: number; className?: string; priority?: boolean; vertical?: boolean }) {
  const [claro, escuro] = vertical
    ? ["/marca/logo-vertical.svg", "/marca/logo-vertical-escuro.svg"]
    : ["/marca/logo-horizontal.png", "/marca/logo-horizontal-escuro.png"];
  return (
    <>
      <Image src={claro} alt="SixLabs3D" width={width} height={height} priority={priority} className={`dark:hidden ${className}`} />
      <Image src={escuro} alt="SixLabs3D" width={width} height={height} priority={priority} className={`hidden dark:block ${className}`} />
    </>
  );
}
