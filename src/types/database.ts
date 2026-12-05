export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type WorkspaceRole = "owner" | "admin" | "member";
export type ProjectStatus =
  | "discovery"
  | "planning"
  | "in_progress"
  | "completed"
  | "on_hold"
  | "cancelled";
export type QuestionnaireVersionStatus = "draft" | "published" | "archived";
export type IntakeLinkStatus = "active" | "revoked" | "exhausted" | "expired";
export type SubmissionStatus = "received" | "reviewing" | "brief_ready" | "archived";
export type IntegrationJobStatus =
  | "pending"
  | "processing"
  | "succeeded"
  | "dead_letter";
export type IntegrationAttemptStatus = "succeeded" | "failed";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspaces: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          role: WorkspaceRole;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          user_id: string;
          role?: WorkspaceRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          user_id?: string;
          role?: WorkspaceRole;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          }
        ];
      };
      clients: {
        Row: {
          id: string;
          workspace_id: string;
          business_name: string;
          business_category: string;
          contact_name: string;
          email: string;
          phone: string | null;
          website_url: string | null;
          location: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          business_name: string;
          business_category: string;
          contact_name: string;
          email: string;
          phone?: string | null;
          website_url?: string | null;
          location?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          business_name?: string;
          business_category?: string;
          contact_name?: string;
          email?: string;
          phone?: string | null;
          website_url?: string | null;
          location?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "clients_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          }
        ];
      };
      projects: {
        Row: {
          id: string;
          workspace_id: string;
          client_id: string;
          name: string;
          description: string | null;
          status: ProjectStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          client_id: string;
          name: string;
          description?: string | null;
          status?: ProjectStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          client_id?: string;
          name?: string;
          description?: string | null;
          status?: ProjectStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_projects_client_same_workspace";
            columns: ["workspace_id", "client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["workspace_id", "id"];
          }
        ];
      };
      questionnaire_templates: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          slug: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          slug: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questionnaire_templates_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          }
        ];
      };
      questionnaire_versions: {
        Row: {
          id: string;
          template_id: string;
          version_number: number;
          status: QuestionnaireVersionStatus;
          definition: Json;
          response_schema_version: number;
          published_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          template_id: string;
          version_number: number;
          status?: QuestionnaireVersionStatus;
          definition: Json;
          response_schema_version?: number;
          published_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          template_id?: string;
          version_number?: number;
          status?: QuestionnaireVersionStatus;
          definition?: Json;
          response_schema_version?: number;
          published_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questionnaire_versions_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "questionnaire_templates";
            referencedColumns: ["id"];
          }
        ];
      };
      intake_links: {
        Row: {
          id: string;
          workspace_id: string;
          project_id: string;
          questionnaire_version_id: string;
          token_hash: string;
          status: IntakeLinkStatus;
          expires_at: string;
          max_submissions: number;
          submission_count: number;
          created_by: string;
          revoked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          project_id: string;
          questionnaire_version_id: string;
          token_hash: string;
          status?: IntakeLinkStatus;
          expires_at: string;
          max_submissions?: number;
          submission_count?: number;
          created_by: string;
          revoked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          project_id?: string;
          questionnaire_version_id?: string;
          token_hash?: string;
          status?: IntakeLinkStatus;
          expires_at?: string;
          max_submissions?: number;
          submission_count?: number;
          created_by?: string;
          revoked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_intake_links_project_same_workspace";
            columns: ["workspace_id", "project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "intake_links_questionnaire_version_id_fkey";
            columns: ["questionnaire_version_id"];
            isOneToOne: false;
            referencedRelation: "questionnaire_versions";
            referencedColumns: ["id"];
          }
        ];
      };
      submissions: {
        Row: {
          id: string;
          workspace_id: string;
          client_id: string;
          project_id: string;
          questionnaire_version_id: string;
          intake_link_id: string;
          submission_reference: string;
          answers: Json;
          status: SubmissionStatus;
          idempotency_key: string;
          submitted_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          client_id: string;
          project_id: string;
          questionnaire_version_id: string;
          intake_link_id: string;
          submission_reference: string;
          answers: Json;
          status?: SubmissionStatus;
          idempotency_key: string;
          submitted_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          client_id?: string;
          project_id?: string;
          questionnaire_version_id?: string;
          intake_link_id?: string;
          submission_reference?: string;
          answers?: Json;
          status?: SubmissionStatus;
          idempotency_key?: string;
          submitted_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_submissions_client_same_workspace";
            columns: ["workspace_id", "client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "fk_submissions_project_same_workspace";
            columns: ["workspace_id", "project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["workspace_id", "id"];
          },
          {
            foreignKeyName: "submissions_intake_link_id_fkey";
            columns: ["intake_link_id"];
            isOneToOne: true;
            referencedRelation: "intake_links";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_questionnaire_version_id_fkey";
            columns: ["questionnaire_version_id"];
            isOneToOne: false;
            referencedRelation: "questionnaire_versions";
            referencedColumns: ["id"];
          }
        ];
      };
      integration_jobs: {
        Row: {
          id: string;
          workspace_id: string;
          submission_id: string;
          event_type: string;
          event_version: number;
          payload: Json;
          status: IntegrationJobStatus;
          attempts: number;
          max_attempts: number;
          available_at: string;
          locked_until: string | null;
          last_error: string | null;
          processed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          submission_id: string;
          event_type: string;
          event_version?: number;
          payload: Json;
          status?: IntegrationJobStatus;
          attempts?: number;
          max_attempts?: number;
          available_at?: string;
          locked_until?: string | null;
          last_error?: string | null;
          processed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          submission_id?: string;
          event_type?: string;
          event_version?: number;
          payload?: Json;
          status?: IntegrationJobStatus;
          attempts?: number;
          max_attempts?: number;
          available_at?: string;
          locked_until?: string | null;
          last_error?: string | null;
          processed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "integration_jobs_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          }
        ];
      };
      integration_job_attempts: {
        Row: {
          id: string;
          integration_job_id: string;
          attempt_number: number;
          status: IntegrationAttemptStatus;
          attempted_at: string;
          duration_ms: number | null;
          error_message: string | null;
          response_metadata: Json | null;
        };
        Insert: {
          id?: string;
          integration_job_id: string;
          attempt_number: number;
          status: IntegrationAttemptStatus;
          attempted_at?: string;
          duration_ms?: number | null;
          error_message?: string | null;
          response_metadata?: Json | null;
        };
        Update: {
          id?: string;
          integration_job_id?: string;
          attempt_number?: number;
          status?: IntegrationAttemptStatus;
          attempted_at?: string;
          duration_ms?: number | null;
          error_message?: string | null;
          response_metadata?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "integration_job_attempts_integration_job_id_fkey";
            columns: ["integration_job_id"];
            isOneToOne: false;
            referencedRelation: "integration_jobs";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_workspace_member: {
        Args: { p_workspace_id: string };
        Returns: boolean;
      };
      has_workspace_role: {
        Args: { p_workspace_id: string; p_roles: WorkspaceRole[] };
        Returns: boolean;
      };
      create_studio_workspace: {
        Args: { p_name: string; p_slug: string };
        Returns: string;
      };
      submit_intake_response: {
        Args: {
          p_token_hash: string;
          p_questionnaire_version: number;
          p_idempotency_key: string;
          p_answers: Json;
          p_outbox_payload?: Json;
        };
        Returns: {
          submission_id: string | null;
          submission_reference: string | null;
          submitted_at: string | null;
          idempotent_replay: boolean;
          error_code: string | null;
        }[];
      };
      claim_google_workspace_jobs: {
        Args: { p_limit?: number; p_lease_seconds?: number };
        Returns: {
          id: string;
          event_id: string;
          event_type: string;
          event_version: number;
          attempts: number;
          max_attempts: number;
          payload: Json;
        }[];
      };
      ack_google_workspace_job: {
        Args: {
          p_job_id: string;
          p_event_id: string;
          p_duration_ms?: number | null;
          p_metadata?: Json | null;
        };
        Returns: boolean;
      };
      fail_google_workspace_job: {
        Args: {
          p_job_id: string;
          p_event_id: string;
          p_error: string;
          p_backoff_seconds?: number;
          p_duration_ms?: number | null;
        };
        Returns: {
          recorded: boolean;
          next_status: IntegrationJobStatus | null;
          next_available_at: string | null;
        }[];
      };
      retry_integration_job: {
        Args: { p_job_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      workspace_role: WorkspaceRole;
      project_status: ProjectStatus;
      questionnaire_version_status: QuestionnaireVersionStatus;
      intake_link_status: IntakeLinkStatus;
      submission_status: SubmissionStatus;
      integration_job_status: IntegrationJobStatus;
      integration_attempt_status: IntegrationAttemptStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
