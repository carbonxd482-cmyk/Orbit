import Link from "next/link";
import { Orbit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const FOOTER_LINKS = {
  Product: [
    { label: "How it works", href: "#how-it-works" },
    { label: "Pricing", href: "#pricing" },
  ],
  Company: [
    { label: "About", href: "#" },
    { label: "Careers", href: "#" },
  ],
  Legal: [
    { label: "Privacy", href: "#" },
    { label: "Terms", href: "#" },
  ],
};

export function CtaBand() {
  return (
    <section className="container py-20 sm:py-28">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-8 py-16 text-center sm:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-64 w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-[100px]"
        />
        <h2 className="text-balance relative text-3xl font-semibold tracking-tight sm:text-4xl">
          Your business already wrote its own manual.
          <br />
          Let ORBIT read it.
        </h2>
        <p className="relative mx-auto mt-4 max-w-md text-muted-foreground">
          Create a workspace and upload your first documents in under five
          minutes — no setup project required.
        </p>
        <div className="relative mt-8 flex justify-center">
          <Button size="lg" asChild>
            <Link href="/dashboard">Open demo</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="container py-12">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex size-6 items-center justify-center rounded-md bg-primary/15">
                <Orbit className="size-3.5 text-primary" />
              </div>
              <span className="text-sm font-semibold">ORBIT</span>
            </Link>
            <p className="mt-3 text-xs text-muted-foreground">
              Upload your business. Get AI Employees in minutes.
            </p>
          </div>

          {Object.entries(FOOTER_LINKS).map(([section, links]) => (
            <div key={section}>
              <h4 className="text-xs font-medium text-muted-foreground">
                {section}
              </h4>
              <ul className="mt-3 space-y-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-foreground/80 transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <Separator className="my-8" />

        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} ORBIT. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
