import { mediaUrl } from "@/lib/media/config";
import type { WebsiteImage } from "@/lib/website/schema";

/** An owner's photo (resized on upload, ≤1600px WebP, from the public media bucket). */
export function Photo({
  image,
  className,
  priority = false,
}: {
  image: WebsiteImage;
  className: string;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={mediaUrl(image.path)}
      alt={image.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={`object-cover ${className}`}
    />
  );
}
