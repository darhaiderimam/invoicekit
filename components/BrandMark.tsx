import type { CompanyProfile } from "@/lib/types";

export function BrandMark({
  company,
  className = "",
}: {
  company: CompanyProfile;
  className?: string;
}) {
  if (company.logoDataUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={`brand-logo ${className}`.trim()}
        src={company.logoDataUrl}
        alt={company.name || "Logo"}
      />
    );
  }
  return <span className={className}>{company.logoText || company.name}</span>;
}
