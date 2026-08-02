import type { Metadata } from "next";
import { KnowledgeGraphPage } from "@/components/knowledge-graph/knowledge-graph-page";

export const metadata: Metadata = {
  title: "Knowledge Graph",
};

export default function Page() {
  return <KnowledgeGraphPage />;
}
