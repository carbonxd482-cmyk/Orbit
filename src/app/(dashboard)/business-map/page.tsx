import type { Metadata } from "next";
import { BusinessMapPage } from "@/components/business-map/business-map-page";

export const metadata: Metadata = {
  title: "Business Map",
};

export default function Page() {
  return <BusinessMapPage />;
}
