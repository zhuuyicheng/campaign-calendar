import { useState } from "react";

interface Props {
  name: string;
  logoUrl: string | null;
}

/** CAL-1: the merchant's logo, or its initial letter when there is none or it fails to load. */
export function MerchantLogo({ name, logoUrl }: Props) {
  // The URL that failed, so a changed URL gets a fresh try.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (logoUrl !== null && logoUrl !== failedUrl) {
    return <img className="logo" src={logoUrl} alt={`${name} logo`} onError={() => setFailedUrl(logoUrl)} />;
  }
  return (
    <span className="logo logo-placeholder" role="img" aria-label={`${name} (no logo)`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
