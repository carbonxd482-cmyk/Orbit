/**
 * Knowledge graph — the nodes and edges ORBIT builds for a company.
 *
 * Slices from a provided analysis, or runs the analysis pipeline when only
 * documents are supplied.
 */

import { analyzeDocuments } from "./analysis";
import { buildDemoAnalysis } from "./demo";
import type {
  BusinessAnalysis,
  GraphEdgeData,
  GraphNodeData,
  UploadedDocument,
} from "./types";

export interface GraphData {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
}

export async function getGraph(input: {
  documents?: UploadedDocument[];
  analysis?: BusinessAnalysis;
}): Promise<GraphData> {
  if (input.analysis) return input.analysis.graph;
  const analysis = input.documents?.length
    ? await analyzeDocuments(input.documents)
    : buildDemoAnalysis();
  return analysis.graph;
}
