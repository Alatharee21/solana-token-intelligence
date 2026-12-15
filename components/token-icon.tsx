"use client";

import { useEffect, useState } from "react";

export default function TokenIcon({
  image,
  symbol,
  size = "regular",
}: {
  image: string | null;
  symbol: string;
  size?: "small" | "regular";
}) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [image]);

  if (!image || imageFailed) {
    return (
      <span
        aria-label={`${symbol} icon unavailable`}
        className={`token-icon token-icon-fallback token-icon-${size}`}
      >
        {symbol.slice(0, 1).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      alt={`${symbol} logo`}
      className={`token-icon token-icon-${size}`}
      decoding="async"
      height={size === "small" ? 28 : 32}
      loading="lazy"
      onError={() => setImageFailed(true)}
      referrerPolicy="no-referrer"
      src={image}
      width={size === "small" ? 28 : 32}
    />
  );
}
