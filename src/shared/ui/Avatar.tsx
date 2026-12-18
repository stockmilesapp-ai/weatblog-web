// Google photo, లేకపోతే పేరులోని మొదటి అక్షరం
export function Avatar({ name, photo, size = "size-8" }: { name: string; photo: string | null; size?: string }) {
  return photo ? (
    // Google photos కి referrer పంపితే కొన్నిసార్లు 403
    <img src={photo} alt="" referrerPolicy="no-referrer" className={`${size} shrink-0 rounded-full object-cover ring-1 ring-line`} />
  ) : (
    <span
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-brand/15 text-sm font-semibold text-brand ring-1 ring-line`}
      aria-hidden="true"
    >
      {(name || "?").charAt(0).toUpperCase()}
    </span>
  );
}
