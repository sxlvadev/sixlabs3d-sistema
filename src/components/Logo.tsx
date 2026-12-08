import Image from "next/image";

/** Logo horizontal; no modo escuro troca para a versão com "Labs3D" claro. */
export function Logo({ width, height, className = "", priority }: { width: number; height: number; className?: string; priority?: boolean }) {
  return (
    <>
      <Image src="/marca/logo-horizontal.png" alt="SixLabs3D" width={width} height={height} priority={priority} className={`dark:hidden ${className}`} />
      <Image src="/marca/logo-horizontal-escuro.png" alt="SixLabs3D" width={width} height={height} priority={priority} className={`hidden dark:block ${className}`} />
    </>
  );
}
