import "@fontsource/pacifico";

export function WeAtBlogLogo({ isAdmin = false }: { isAdmin?: boolean }) {
  return (
    <span className="font-['Pacifico',cursive] text-lg tracking-[1px] md:text-[1.4rem]">
      WeAt Blog{" "}
      {isAdmin && <span className="text-sm text-muted">Admin</span>}
    </span>
  );
}
