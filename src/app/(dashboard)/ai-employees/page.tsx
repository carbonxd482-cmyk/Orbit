import type { Metadata } from "next";
import { AIEmployeesPage } from "@/components/ai-employees/ai-employees-page";

export const metadata: Metadata = {
  title: "AI Employees",
};

export default function Page() {
  return <AIEmployeesPage />;
}
