import "@fontsource/pacifico";

export function WeAtBlogLogo({ isStudio = false }: { isStudio?: boolean }) {
  return (
    <span className="font-['Pacifico',cursive] text-lg tracking-[1px] md:text-[1.4rem]">
      WeAt Blog{" "}
      {isStudio && <span className="text-sm text-muted">Studio</span>}
    </span>
  );
}
