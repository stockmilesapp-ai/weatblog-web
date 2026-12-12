import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { loadImageUrl, smallImageId } from "./images";

type FirestoreImgProps = {
  id: string;
  alt: string;
  /** Cards కోసం 400px version (images/{id}_sm) */
  small?: boolean;
  width?: number;
  height?: number;
  className?: string;
};

type Loaded = { key: string; url: string | null };

// <img data-image-id> → Firestore bytes నుంచి blob URL. Reader page, cards రెండిట్లో
export function FirestoreImg({ id, alt, small = false, width, height, className = "" }: FirestoreImgProps) {
  const key = small ? smallImageId(id) : id;
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let active = true;
    loadImageUrl(key).then(
      (url) => active && setLoaded({ key, url }),
      () => active && setLoaded({ key, url: null }),
    );
    return () => {
      active = false;
    };
  }, [key]);

  const current = loaded?.key === key ? loaded : null;

  if (current && !current.url) {
    return (
      <span
        role="img"
        aria-label={alt || "Image unavailable"}
        className={`flex items-center justify-center bg-surface text-muted ${className}`}
        style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined}
      >
        <ImageOff className="size-5" aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      src={current?.url ?? undefined}
      alt={alt}
      width={width}
      height={height}
      decoding="async"
      // Load అయ్యేవరకు అదే size లో ఖాళీ: page కిందికి దూకదు
      className={`bg-surface ${current ? "" : "animate-pulse"} ${className}`}
    />
  );
}
