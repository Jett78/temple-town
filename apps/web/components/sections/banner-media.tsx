import Image from "next/image";
import type { Banner } from "@/types/banner";

/**
 * Renders a banner's media in its slot. When the banner has a video, the
 * video plays (autoplay, muted, looped) at exactly the same size the image
 * would fill, with the image as its poster/fallback. Otherwise the image
 * renders as before.
 */
export function BannerMedia({
  banner,
  className = "",
  priority = false,
}: {
  banner: Banner;
  className?: string;
  priority?: boolean;
}) {
  if (banner.videoUrl) {
    return (
      <video
        src={banner.videoUrl}
        poster={banner.imageUrl || undefined}
        autoPlay
        muted
        loop
        playsInline
        className={`absolute inset-0 h-full w-full ${className}`}
      />
    );
  }

  if (!banner.imageUrl) {
    return null;
  }

  return (
    <Image
      src={banner.imageUrl}
      alt={banner.title || "Banner"}
      fill
      className={className}
      priority={priority}
    />
  );
}
