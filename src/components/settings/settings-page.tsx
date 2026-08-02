"use client";

import { useState } from "react";
import {
  Check,
  Building2,
  User as UserIcon,
  Palette,
  Trash2,
  Moon,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/shared/page-header";
import { demoUser, demoWorkspace } from "@/lib/demo";
import { useTheme } from "next-themes";

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Workspace, profile, and appearance settings."
        action={
          <Button size="sm" onClick={save}>
            {saved ? <Check className="size-4" /> : null}
            {saved ? "Saved" : "Save changes"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Workspace */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="size-4 text-primary" />
              Workspace
            </CardTitle>
            <CardDescription>Demo Company profile.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ws-name">Workspace name</Label>
              <Input id="ws-name" defaultValue={demoWorkspace.name} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ws-industry">Industry</Label>
              <Input id="ws-industry" defaultValue={demoWorkspace.industry_hint ?? ""} />
            </div>
            <Separator />
            <div className="space-y-1.5">
              <Label htmlFor="ws-plan">Plan</Label>
              <Input id="ws-plan" defaultValue="Growth — Demo" readOnly className="text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserIcon className="size-4 text-primary" />
              Profile
            </CardTitle>
            <CardDescription>How you appear across ORBIT.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/15 text-base font-semibold text-primary">
                {demoUser.full_name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")}
              </div>
              <div>
                <p className="text-sm font-medium">{demoUser.full_name}</p>
                <p className="text-xs text-muted-foreground">{demoUser.email}</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="full-name">Full name</Label>
              <Input id="full-name" defaultValue={demoUser.full_name} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" defaultValue={demoUser.email} />
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Palette className="size-4 text-primary" />
              Appearance
            </CardTitle>
            <CardDescription>ORBIT is dark-first, but you can switch.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "dark", label: "Dark", icon: Moon },
                { key: "light", label: "Light", icon: Sun },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setTheme(opt.key)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-all",
                    theme === opt.key
                      ? "border-primary/60 bg-primary/10 text-primary shadow-glow"
                      : "border-border text-muted-foreground hover:bg-accent",
                  )}
                >
                  <opt.icon className="size-4" />
                  {opt.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Danger zone */}
        <Card className="border-danger/30 lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-danger">
              <Trash2 className="size-4" />
              Danger zone
            </CardTitle>
            <CardDescription>Destructive actions — simulated in demo mode.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Reset workspace</p>
              <p className="text-xs text-muted-foreground">
                Clears all documents, workflows, and AI Employees from the demo.
              </p>
            </div>
            <Button variant="danger" size="sm">
              Reset workspace
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
