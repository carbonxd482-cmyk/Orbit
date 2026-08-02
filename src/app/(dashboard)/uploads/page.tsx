import type { Metadata } from "next";
import { UploadPage } from "@/components/uploads/upload-page";

export const metadata: Metadata = {
  title: "Uploads",
};

export default function Page() {
  return <UploadPage />;
}
