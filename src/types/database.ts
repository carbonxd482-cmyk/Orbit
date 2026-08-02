/**
 * Schema types for the ORBIT data model.
 *
 * The app currently runs as a frictionless demo with no backend: the
 * dashboard seeds a single hardcoded "Demo Company" workspace from
 * `src/lib/demo.ts`. This file keeps those consumers (e.g.
 * `WorkspaceProvider`) fully typed against the schema documented in the
 * ORBIT PRD (Section 13), so nothing downstream needs to change shape if
 * a real backend lands later — only the data source changes.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          email: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          email: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          email?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspaces: {
        Row: {
          id: string;
          name: string;
          industry_hint: string | null;
          owner_id: string;
          plan_tier: string;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          industry_hint?: string | null;
          owner_id: string;
          plan_tier?: string;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          industry_hint?: string | null;
          plan_tier?: string;
          settings?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workspaces_owner_id_fkey";
            columns: ["owner_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          role: "owner" | "admin" | "editor" | "viewer";
          invited_by: string | null;
          joined_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          user_id: string;
          role?: "owner" | "admin" | "editor" | "viewer";
          invited_by?: string | null;
          joined_at?: string | null;
          created_at?: string;
        };
        Update: {
          role?: "owner" | "admin" | "editor" | "viewer";
          joined_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey";
            columns: ["workspace_id"];
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workspace_members_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      documents: {
        Row: {
          id: string;
          workspace_id: string;
          uploaded_by: string;
          file_name: string;
          file_type: "pdf" | "docx" | "csv" | "image" | "email" | "text";
          storage_path: string;
          size_bytes: number;
          status: "queued" | "extracting" | "indexed" | "analyzed" | "failed";
          failure_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          uploaded_by: string;
          file_name: string;
          file_type: "pdf" | "docx" | "csv" | "image" | "email" | "text";
          storage_path: string;
          size_bytes: number;
          status?: "queued" | "extracting" | "indexed" | "analyzed" | "failed";
          failure_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: "queued" | "extracting" | "indexed" | "analyzed" | "failed";
          failure_reason?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "documents_workspace_id_fkey";
            columns: ["workspace_id"];
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      workspace_role: "owner" | "admin" | "editor" | "viewer";
    };
    CompositeTypes: Record<string, never>;
  };
}
