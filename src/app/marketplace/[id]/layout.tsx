import type { Metadata } from "next";
import { getProperty, getWorkflowStatus } from "@/lib/marketplace";
import { isListingPubliclyVisible } from "@/lib/listing-workflow";
import { buildListingJsonLd, buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = getProperty(id);

  if (
    !listing ||
    !isListingPubliclyVisible({ workflowStatus: getWorkflowStatus(listing) })
  ) {
    return buildPageMetadata({
      title: "Property Listing",
      description: "Panabo City land listing preview on YuTara.",
      path: `/marketplace/${id}`,
      noIndex: true,
    });
  }

  return buildPageMetadata({
    title: `${listing.title} — Barangay ${listing.barangay}, Panabo City`,
    description: `${listing.propertyType} sample lot (${listing.area.toLocaleString("en-PH")} sqm) in Barangay ${listing.barangay}, Panabo City on YuTara. View barangay map and demo document review status.`,
    path: `/marketplace/${listing.id}`,
    keywords: [
      `Barangay ${listing.barangay} Panabo City land`,
      `${listing.propertyType} lot Panabo City`,
      `YuTara ${listing.barangay}`,
    ],
  });
}

export default async function ListingDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listing = getProperty(id);
  const structuredData =
    listing &&
    isListingPubliclyVisible({ workflowStatus: getWorkflowStatus(listing) })
      ? buildListingJsonLd(listing)
      : null;

  return (
    <>
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {children}
    </>
  );
}
