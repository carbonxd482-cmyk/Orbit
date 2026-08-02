import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  UploadCloud,
  Waypoints,
  Bot,
  FlaskConical,
  BarChart3,
  Network,
  Settings,
} from "lucide-react";

export const siteConfig = {
  name: "ORBIT",
  tagline: "Upload your business. Get AI Employees in minutes.",
  description:
    "ORBIT reads your business's documents, discovers your real workflows, and generates AI Employees that execute the repetitive work — reviewed and simulated before they ever touch production.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
};

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Primary sidebar navigation, matching the IA defined in the ORBIT PRD
 * (Section 10). Order here is the order rendered in the sidebar.
 */
export const dashboardNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Uploads", href: "/uploads", icon: UploadCloud },
  { label: "Business Map", href: "/business-map", icon: Waypoints },
  { label: "Knowledge Graph", href: "/knowledge-graph", icon: Network },
  { label: "AI Employees", href: "/ai-employees", icon: Bot },
  { label: "Simulation", href: "/simulation", icon: FlaskConical },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Settings", href: "/settings", icon: Settings },
];
