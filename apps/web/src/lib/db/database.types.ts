/**
 * Generated Supabase types — DO NOT EDIT BY HAND.
 *
 * Regenerate after ANY migration:
 *   (via MCP)  supabase.generate_typescript_types
 *   (via CLI)  supabase gen types typescript --project-id fdphksquwusmblpiumwp
 *
 * Last generated after migration 0020_standards_slug_source (adds slug + source_url
 * to standards, for the /knowledge/[slug] detail pages). Earlier: 0007 added slug +
 * sort_order to projects / datasets / analyses / reports; 0006 added materials,
 * method_domains, method_catalog, course_progress and the learning columns.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      analysis_input_templates: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          input_payload: Json;
          method_key: string;
          name: string;
          project_id: string;
          workspace_id: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          input_payload?: Json;
          method_key: string;
          name: string;
          project_id: string;
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          input_payload?: Json;
          method_key?: string;
          name?: string;
          project_id?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "analysis_input_templates_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "analysis_input_templates_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "analysis_input_templates_workspace_id_fkey";
            columns: ["workspace_id"];
            isOneToOne: false;
            referencedRelation: "workspaces";
            referencedColumns: ["id"];
          },
        ];
      };
      analysis_versions: {
        Row: {
          created_at: string;
          created_by: string | null;
          domain: string;
          engine_version: string | null;
          id: string;
          input_payload: Json;
          method_key: string;
          note: string | null;
          project_id: string;
          result_payload: Json | null;
          slug: string;
          status: string;
          version: number;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          domain: string;
          engine_version?: string | null;
          id?: string;
          input_payload?: Json;
          method_key: string;
          note?: string | null;
          project_id: string;
          result_payload?: Json | null;
          slug: string;
          status?: string;
          version: number;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          domain?: string;
          engine_version?: string | null;
          id?: string;
          input_payload?: Json;
          method_key?: string;
          note?: string | null;
          project_id?: string;
          result_payload?: Json | null;
          slug?: string;
          status?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "analysis_versions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "analysis_versions_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      analyses: {
        Row: {
          baseline_analysis_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          dataset_id: string | null
          domain: string
          engine_version: string | null
          id: string
          input_payload: Json
          material_name: string | null
          material_slug: string | null
          method_key: string
          project_id: string
          result_payload: Json | null
          slug: string | null
          sort_order: number
          standard_id: string | null
          status: string
        }
        Insert: {
          baseline_analysis_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          dataset_id?: string | null
          domain: string
          engine_version?: string | null
          id?: string
          input_payload: Json
          material_name?: string | null
          material_slug?: string | null
          method_key: string
          project_id: string
          result_payload?: Json | null
          slug?: string | null
          sort_order?: number
          standard_id?: string | null
          status?: string
        }
        Update: {
          baseline_analysis_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          dataset_id?: string | null
          domain?: string
          engine_version?: string | null
          id?: string
          input_payload?: Json
          material_name?: string | null
          material_slug?: string | null
          method_key?: string
          project_id?: string
          result_payload?: Json | null
          slug?: string | null
          sort_order?: number
          standard_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "analyses_baseline_analysis_id_fkey"
            columns: ["baseline_analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analyses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analyses_dataset_id_fkey"
            columns: ["dataset_id"]
            isOneToOne: false
            referencedRelation: "datasets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analyses_method_key_fkey"
            columns: ["method_key"]
            isOneToOne: false
            referencedRelation: "compute_modules"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "analyses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analyses_standard_id_fkey"
            columns: ["standard_id"]
            isOneToOne: false
            referencedRelation: "standards"
            referencedColumns: ["id"]
          },
        ]
      }
      analysis_results: {
        Row: {
          analysis_id: string
          classification: string
          computed: boolean
          display_order: number | null
          id: string
          key: string
          unit: string | null
          value: number | null
        }
        Insert: {
          analysis_id: string
          classification?: string
          computed?: boolean
          display_order?: number | null
          id?: string
          key: string
          unit?: string | null
          value?: number | null
        }
        Update: {
          analysis_id?: string
          classification?: string
          computed?: boolean
          display_order?: number | null
          id?: string
          key?: string
          unit?: string | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "analysis_results_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          scopes: string[]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
          scopes?: string[]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          scopes?: string[]
          user_id?: string
        }
        Relationships: []
      }
      api_key_usage: {
        Row: {
          key_id: string
          requests: number
          window_start: string
        }
        Insert: {
          key_id: string
          requests?: number
          window_start: string
        }
        Update: {
          key_id?: string
          requests?: number
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_key_usage_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          target_id: string | null
          target_type: string | null
          workspace_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          target_id?: string | null
          target_type?: string | null
          workspace_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          target_id?: string | null
          target_type?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      calculation_reports: {
        Row: {
          analysis_id: string
          analysis_slug: string | null
          analysis_title: string
          created_at: string
          engine_version: string | null
          id: string
          inputs_display: Json | null
          inputs_snapshot: Json | null
          last_re_run_at: string | null
          last_re_run_engine_version: string | null
          last_re_run_module_version: string | null
          last_re_run_values: Json | null
          last_re_run_verdict: string | null
          module_key: string
          module_version: string | null
          note: string
          project_id: string | null
          project_slug: string | null
          reason: string
          reporter_id: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          result_key: string | null
          result_label: string | null
          result_unit: string | null
          result_value: number | null
          status: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          analysis_id: string
          analysis_slug?: string | null
          analysis_title: string
          created_at?: string
          engine_version?: string | null
          id?: string
          inputs_display?: Json | null
          inputs_snapshot?: Json | null
          last_re_run_at?: string | null
          last_re_run_engine_version?: string | null
          last_re_run_module_version?: string | null
          last_re_run_values?: Json | null
          last_re_run_verdict?: string | null
          module_key: string
          module_version?: string | null
          note?: string
          project_id?: string | null
          project_slug?: string | null
          reason: string
          reporter_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          result_key?: string | null
          result_label?: string | null
          result_unit?: string | null
          result_value?: number | null
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          analysis_id?: string
          analysis_slug?: string | null
          analysis_title?: string
          created_at?: string
          engine_version?: string | null
          id?: string
          inputs_display?: Json | null
          inputs_snapshot?: Json | null
          last_re_run_at?: string | null
          last_re_run_engine_version?: string | null
          last_re_run_module_version?: string | null
          last_re_run_values?: Json | null
          last_re_run_verdict?: string | null
          module_key?: string
          module_version?: string | null
          note?: string
          project_id?: string | null
          project_slug?: string | null
          reason?: string
          reporter_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          result_key?: string | null
          result_label?: string | null
          result_unit?: string | null
          result_value?: number | null
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calculation_reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calculation_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calculation_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calculation_reports_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      calculation_steps: {
        Row: {
          expression: string | null
          formula_id: string | null
          id: string
          label: string
          note: string | null
          order: number
          result_id: string
          substituted: string | null
          unit: string | null
          value: number | null
        }
        Insert: {
          expression?: string | null
          formula_id?: string | null
          id?: string
          label: string
          note?: string | null
          order: number
          result_id: string
          substituted?: string | null
          unit?: string | null
          value?: number | null
        }
        Update: {
          expression?: string | null
          formula_id?: string | null
          id?: string
          label?: string
          note?: string | null
          order?: number
          result_id?: string
          substituted?: string | null
          unit?: string | null
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "calculation_steps_formula_id_fkey"
            columns: ["formula_id"]
            isOneToOne: false
            referencedRelation: "formulas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calculation_steps_result_id_fkey"
            columns: ["result_id"]
            isOneToOne: false
            referencedRelation: "analysis_results"
            referencedColumns: ["id"]
          },
        ]
      }
      class_assignments: {
        Row: {
          assigned_by: string | null
          class_id: string
          course_slug: string
          created_at: string
          due_at: string | null
          max_trials: number | null
        }
        Insert: {
          assigned_by?: string | null
          class_id: string
          course_slug: string
          created_at?: string
          due_at?: string | null
          max_trials?: number | null
        }
        Update: {
          assigned_by?: string | null
          class_id?: string
          course_slug?: string
          created_at?: string
          due_at?: string | null
          max_trials?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "class_assignments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_members: {
        Row: {
          class_id: string
          full_name: string | null
          joined_at: string
          matric_number: string | null
          role: string
          user_id: string
        }
        Insert: {
          class_id: string
          full_name?: string | null
          joined_at?: string
          matric_number?: string | null
          role: string
          user_id: string
        }
        Update: {
          class_id?: string
          full_name?: string | null
          joined_at?: string
          matric_number?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_members_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_test_attempts: {
        Row: {
          attempts: number
          best_attempt: number | null
          best_points: number
          best_score_pct: number | null
          class_id: string
          course_slug: string
          created_at: string
          passed: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          best_attempt?: number | null
          best_points?: number
          best_score_pct?: number | null
          class_id: string
          course_slug: string
          created_at?: string
          passed?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          best_attempt?: number | null
          best_points?: number
          best_score_pct?: number | null
          class_id?: string
          course_slug?: string
          created_at?: string
          passed?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_test_attempts_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          created_at: string
          created_by: string
          id: string
          institution: string | null
          join_code: string
          /* Hand-added to match pending migration
             20261206180000_classes_leaderboard_visible.sql — regenerate
             after applying it. */
          leaderboard_visible: boolean
          name: string
          term: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          institution?: string | null
          join_code: string
          leaderboard_visible?: boolean
          name: string
          term?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          institution?: string | null
          join_code?: string
          leaderboard_visible?: boolean
          name?: string
          term?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          parent_id: string | null
          project_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          result_key: string | null
          result_label: string | null
          target_id: string
          target_type: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          parent_id?: string | null
          project_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          result_key?: string | null
          result_label?: string | null
          target_id: string
          target_type: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          project_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          result_key?: string | null
          result_label?: string | null
          target_id?: string
          target_type?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_calculations: {
        Row: {
          created_at: string
          created_by: string | null
          definition: Json
          description: string
          id: string
          name: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          definition?: Json
          description?: string
          id?: string
          name: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          definition?: Json
          description?: string
          id?: string
          name?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_calculations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_calculations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      donations: {
        Row: {
          amount_minor: number
          created_at: string
          currency: string
          donor_name: string | null
          id: string
          message: string | null
          provider: string | null
          provider_ref: string | null
          status: string
        }
        Insert: {
          amount_minor: number
          created_at?: string
          currency?: string
          donor_name?: string | null
          id?: string
          message?: string | null
          provider?: string | null
          provider_ref?: string | null
          status?: string
        }
        Update: {
          amount_minor?: number
          created_at?: string
          currency?: string
          donor_name?: string | null
          id?: string
          message?: string | null
          provider?: string | null
          provider_ref?: string | null
          status?: string
        }
        Relationships: []
      }
      compute_modules: {
        Row: {
          domain: string
          input_schema_ref: string | null
          key: string
          output_keys: Json | null
          sandbox_profile: string | null
          version: string
        }
        Insert: {
          domain: string
          input_schema_ref?: string | null
          key: string
          output_keys?: Json | null
          sandbox_profile?: string | null
          version: string
        }
        Update: {
          domain?: string
          input_schema_ref?: string | null
          key?: string
          output_keys?: Json | null
          sandbox_profile?: string | null
          version?: string
        }
        Relationships: []
      }
      course_progress: {
        Row: {
          attempts: number
          best_points: number
          best_score_pct: number | null
          completed_lessons: string[]
          id: string
          last_visited_at: string | null
          passed: boolean
          path_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          best_points?: number
          best_score_pct?: number | null
          completed_lessons?: string[]
          id?: string
          last_visited_at?: string | null
          passed?: boolean
          path_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          best_points?: number
          best_score_pct?: number | null
          completed_lessons?: string[]
          id?: string
          last_visited_at?: string | null
          passed?: boolean
          path_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_progress_path_id_fkey"
            columns: ["path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      datasets: {
        Row: {
          created_at: string
          created_by: string | null
          data_payload: Json | null
          id: string
          name: string
          project_id: string
          row_count: number | null
          schema_key: string | null
          slug: string | null
          sort_order: number
          source: string
          standard: string | null
          storage_path: string | null
          validation_report: Json | null
          validation_status: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          data_payload?: Json | null
          id?: string
          name: string
          project_id: string
          row_count?: number | null
          schema_key?: string | null
          slug?: string | null
          sort_order?: number
          source?: string
          standard?: string | null
          storage_path?: string | null
          validation_report?: Json | null
          validation_status?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data_payload?: Json | null
          id?: string
          name?: string
          project_id?: string
          row_count?: number | null
          schema_key?: string | null
          slug?: string | null
          sort_order?: number
          source?: string
          standard?: string | null
          storage_path?: string | null
          validation_report?: Json | null
          validation_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "datasets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "datasets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      discipline_tracks: {
        Row: {
          blurb: string
          course_slugs: string[]
          position: number
          slug: string
          title: string
        }
        Insert: {
          blurb?: string
          course_slugs?: string[]
          position?: number
          slug: string
          title: string
        }
        Update: {
          blurb?: string
          course_slugs?: string[]
          position?: number
          slug?: string
          title?: string
        }
        Relationships: []
      }
      formulas: {
        Row: {
          clause_id: string | null
          id: string
          latex: string | null
          module_key: string | null
          name: string
          notes: string | null
          standard_id: string | null
          variables: Json | null
          version: string | null
        }
        Insert: {
          clause_id?: string | null
          id: string
          latex?: string | null
          module_key?: string | null
          name: string
          notes?: string | null
          standard_id?: string | null
          variables?: Json | null
          version?: string | null
        }
        Update: {
          clause_id?: string | null
          id?: string
          latex?: string | null
          module_key?: string | null
          name?: string
          notes?: string | null
          standard_id?: string | null
          variables?: Json | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "formulas_clause_id_fkey"
            columns: ["clause_id"]
            isOneToOne: false
            referencedRelation: "standard_clauses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formulas_module_key_fkey"
            columns: ["module_key"]
            isOneToOne: false
            referencedRelation: "compute_modules"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "formulas_standard_id_fkey"
            columns: ["standard_id"]
            isOneToOne: false
            referencedRelation: "standards"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_chunks: {
        Row: {
          chunk_key: string | null
          content: string
          domain: string | null
          embedding: string | null
          id: string
          metadata: Json | null
          source_id: string | null
          source_type: string
          standard_id: string | null
        }
        Insert: {
          chunk_key?: string | null
          content: string
          domain?: string | null
          embedding?: string | null
          id?: string
          metadata?: Json | null
          source_id?: string | null
          source_type: string
          standard_id?: string | null
        }
        Update: {
          chunk_key?: string | null
          content?: string
          domain?: string | null
          embedding?: string | null
          id?: string
          metadata?: Json | null
          source_id?: string | null
          source_type?: string
          standard_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_standard_id_fkey"
            columns: ["standard_id"]
            isOneToOne: false
            referencedRelation: "standards"
            referencedColumns: ["id"]
          },
        ]
      }
      learn_activity: {
        Row: {
          activity_date: string
          created_at: string
          id: string
          kind: string
          user_id: string
        }
        Insert: {
          activity_date: string
          created_at?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          activity_date?: string
          created_at?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learn_activity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learn_certificates: {
        Row: {
          checkpoints_total: number
          course_slug: string
          course_title: string
          id: string
          issued_at: string
          lessons_total: number
          path_id: string
          recipient_name: string
          score_pct: number
          user_id: string
          verification_code: string
        }
        Insert: {
          checkpoints_total?: number
          course_slug: string
          course_title: string
          id?: string
          issued_at?: string
          lessons_total?: number
          path_id: string
          recipient_name: string
          score_pct: number
          user_id: string
          verification_code: string
        }
        Update: {
          checkpoints_total?: number
          course_slug?: string
          course_title?: string
          id?: string
          issued_at?: string
          lessons_total?: number
          path_id?: string
          recipient_name?: string
          score_pct?: number
          user_id?: string
          verification_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "learn_certificates_path_id_fkey"
            columns: ["path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learn_certificates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learn_points: {
        Row: {
          created_at: string
          id: string
          points: number
          source: string
          source_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          points?: number
          source: string
          source_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points?: number
          source?: string
          source_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learn_points_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_paths: {
        Row: {
          created_at: string
          created_by: string | null
          domain: string | null
          icon: string | null
          id: string
          level: string | null
          outcomes: string[]
          exam_calc: Json
          exam_theory: Json
          pass_pct: number
          quiz: Json
          slug: string | null
          sort_order: number
          status: string
          summary: string | null
          title: string
          workspace_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          domain?: string | null
          icon?: string | null
          id?: string
          level?: string | null
          outcomes?: string[]
          exam_calc?: Json
          exam_theory?: Json
          pass_pct?: number
          quiz?: Json
          slug?: string | null
          sort_order?: number
          status?: string
          summary?: string | null
          title: string
          workspace_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          domain?: string | null
          icon?: string | null
          id?: string
          level?: string | null
          outcomes?: string[]
          exam_calc?: Json
          exam_theory?: Json
          pass_pct?: number
          quiz?: Json
          slug?: string | null
          sort_order?: number
          status?: string
          summary?: string | null
          title?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_paths_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_paths_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_blocks: {
        Row: {
          content: Json
          id: string
          kind: string
          lesson_id: string
          order: number | null
          slug: string | null
        }
        Insert: {
          content?: Json
          id?: string
          kind: string
          lesson_id: string
          order?: number | null
          slug?: string | null
        }
        Update: {
          content?: Json
          id?: string
          kind?: string
          lesson_id?: string
          order?: number | null
          slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_blocks_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_checkpoints: {
        Row: {
          attempts: number
          checkpoint_key: string
          correct: boolean
          id: string
          lesson_id: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          checkpoint_key: string
          correct?: boolean
          id?: string
          lesson_id: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          checkpoint_key?: string
          correct?: boolean
          id?: string
          lesson_id?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_checkpoints_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_checkpoints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          created_at: string
          domain: string | null
          id: string
          minutes: number | null
          objective: string | null
          objectives: string[]
          order: number | null
          path_id: string | null
          slug: string | null
          standard_id: string | null
          summary: string | null
          title: string
        }
        Insert: {
          created_at?: string
          domain?: string | null
          id?: string
          minutes?: number | null
          objective?: string | null
          objectives?: string[]
          order?: number | null
          path_id?: string | null
          slug?: string | null
          standard_id?: string | null
          summary?: string | null
          title: string
        }
        Update: {
          created_at?: string
          domain?: string | null
          id?: string
          minutes?: number | null
          objective?: string | null
          objectives?: string[]
          order?: number | null
          path_id?: string | null
          slug?: string | null
          standard_id?: string | null
          summary?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_path_id_fkey"
            columns: ["path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_standard_id_fkey"
            columns: ["standard_id"]
            isOneToOne: false
            referencedRelation: "standards"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_references: {
        Row: {
          lesson_id: string
          sort_order: number
          standard_id: string
        }
        Insert: {
          lesson_id: string
          sort_order?: number
          standard_id: string
        }
        Update: {
          lesson_id?: string
          sort_order?: number
          standard_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_references_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_references_standard_id_fkey"
            columns: ["standard_id"]
            isOneToOne: false
            referencedRelation: "standards"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          category: string
          created_at: string
          id: string
          key: string
          name: string
          params: Json
          slug: string
          sort_order: number
          source: string
          standard: string | null
          summary: string | null
          updated_at: string
          workspace_id: string | null
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          key: string
          name: string
          params?: Json
          slug: string
          sort_order?: number
          source?: string
          standard?: string | null
          summary?: string | null
          updated_at?: string
          workspace_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          key?: string
          name?: string
          params?: Json
          slug?: string
          sort_order?: number
          source?: string
          standard?: string | null
          summary?: string | null
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "materials_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      method_catalog: {
        Row: {
          abbrev: string | null
          category: string | null
          domain: string
          href: string | null
          id: string
          module_key: string | null
          name: string
          outputs: string[]
          sort_order: number
          standards: string[]
          status: string
          summary: string | null
        }
        Insert: {
          abbrev?: string | null
          category?: string | null
          domain: string
          href?: string | null
          id: string
          module_key?: string | null
          name: string
          outputs?: string[]
          sort_order?: number
          standards?: string[]
          status?: string
          summary?: string | null
        }
        Update: {
          abbrev?: string | null
          category?: string | null
          domain?: string
          href?: string | null
          id?: string
          module_key?: string | null
          name?: string
          outputs?: string[]
          sort_order?: number
          standards?: string[]
          status?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "method_catalog_domain_fkey"
            columns: ["domain"]
            isOneToOne: false
            referencedRelation: "method_domains"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "method_catalog_module_key_fkey"
            columns: ["module_key"]
            isOneToOne: false
            referencedRelation: "compute_modules"
            referencedColumns: ["key"]
          },
        ]
      }
      method_domains: {
        Row: {
          blurb: string | null
          icon: string | null
          key: string
          name: string
          sort_order: number
        }
        Insert: {
          blurb?: string | null
          icon?: string | null
          key: string
          name: string
          sort_order?: number
        }
        Update: {
          blurb?: string | null
          icon?: string | null
          key?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          email_enabled: boolean
          email_on_comments: boolean
          email_on_signoff: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          email_enabled?: boolean
          email_on_comments?: boolean
          email_on_signoff?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          email_enabled?: boolean
          email_on_comments?: boolean
          email_on_signoff?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          body: string
          created_at: string
          id: string
          kind: string
          link: string | null
          project_id: string | null
          read_at: string | null
          target_id: string | null
          target_type: string | null
          title: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          actor_id?: string | null
          body?: string
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          project_id?: string | null
          read_at?: string | null
          target_id?: string | null
          target_type?: string | null
          title: string
          user_id: string
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          body?: string
          created_at?: string
          id?: string
          kind?: string | null
          link?: string | null
          project_id?: string | null
          read_at?: string | null
          target_id?: string | null
          target_type?: string | null
          title?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      plots: {
        Row: {
          analysis_id: string
          created_at: string
          id: string
          kind: string | null
          spec: Json | null
          storage_path: string | null
        }
        Insert: {
          analysis_id: string
          created_at?: string
          id?: string
          kind?: string | null
          spec?: Json | null
          storage_path?: string | null
        }
        Update: {
          analysis_id?: string
          created_at?: string
          id?: string
          kind?: string | null
          spec?: Json | null
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plots_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          locale: string | null
          practice_category: string | null
          role_global: string
          unit_preferences: Json | null
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          locale?: string | null
          practice_category?: string | null
          role_global?: string
          unit_preferences?: Json | null
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          locale?: string | null
          practice_category?: string | null
          role_global?: string
          unit_preferences?: Json | null
        }
        Relationships: []
      }
      progress: {
        Row: {
          id: string
          lesson_id: string
          score: number | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          lesson_id: string
          score?: number | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          lesson_id?: string
          score?: number | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempt_answers: {
        Row: {
          answer: Json
          attempt_no: number
          correct: boolean
          created_at: string
          id: string
          path_id: string
          points_earned: number
          question_id: string
          question_type: string
          user_id: string
        }
        Insert: {
          answer: Json
          attempt_no: number
          correct?: boolean
          created_at?: string
          id?: string
          path_id: string
          points_earned?: number
          question_id: string
          question_type: string
          user_id: string
        }
        Update: {
          answer?: Json
          attempt_no?: number
          correct?: boolean
          created_at?: string
          id?: string
          path_id?: string
          points_earned?: number
          question_id?: string
          question_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempt_answers_path_id_fkey"
            columns: ["path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempt_answers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          project_id: string
          revoked_at: string | null
          role: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by?: string | null
          project_id: string
          revoked_at?: string | null
          role: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          project_id?: string
          revoked_at?: string | null
          role?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_invites_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_members: {
        Row: {
          created_at: string
          id: string
          invited_by: string | null
          project_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invited_by?: string | null
          project_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_by?: string | null
          project_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          client: string | null
          created_at: string
          created_by: string | null
          description: string | null
          domain_tags: string[] | null
          id: string
          location: string | null
          name: string
          slug: string | null
          sort_order: number
          standards: string[]
          status: string
          template_key: string | null
          workspace_id: string
        }
        Insert: {
          client?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          domain_tags?: string[] | null
          id?: string
          location?: string | null
          name: string
          slug?: string | null
          sort_order?: number
          standards?: string[]
          status?: string
          template_key?: string | null
          workspace_id: string
        }
        Update: {
          client?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          domain_tags?: string[] | null
          id?: string
          location?: string | null
          name?: string
          slug?: string | null
          sort_order?: number
          standards?: string[]
          status?: string
          template_key?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      provenance_records: {
        Row: {
          analysis_id: string | null
          created_at: string
          engine_version: string | null
          formula_id: string | null
          id: string
          input_hash: string
          module_key: string | null
          module_version: string | null
          result_id: string | null
          standard_citation: string | null
        }
        Insert: {
          analysis_id?: string | null
          created_at?: string
          engine_version?: string | null
          formula_id?: string | null
          id?: string
          input_hash: string
          module_key?: string | null
          module_version?: string | null
          result_id?: string | null
          standard_citation?: string | null
        }
        Update: {
          analysis_id?: string | null
          created_at?: string
          engine_version?: string | null
          formula_id?: string | null
          id?: string
          input_hash?: string
          module_key?: string | null
          module_version?: string | null
          result_id?: string | null
          standard_citation?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provenance_records_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provenance_records_formula_id_fkey"
            columns: ["formula_id"]
            isOneToOne: false
            referencedRelation: "formulas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provenance_records_result_id_fkey"
            columns: ["result_id"]
            isOneToOne: false
            referencedRelation: "analysis_results"
            referencedColumns: ["id"]
          },
        ]
      }
      report_sections: {
        Row: {
          content: Json
          id: string
          kind: string
          order: number
          report_id: string
        }
        Insert: {
          content?: Json
          id?: string
          kind: string
          order: number
          report_id: string
        }
        Update: {
          content?: Json
          id?: string
          kind?: string
          order?: number
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_sections_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_reviewers: {
        Row: {
          report_id: string
          reviewed_at: string
          reviewer_id: string
        }
        Insert: {
          report_id: string
          reviewed_at?: string
          reviewer_id: string
        }
        Update: {
          report_id?: string
          reviewed_at?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_reviewers_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_reviewers_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          archived_at: string | null
          created_at: string
          created_by: string | null
          id: string
          project_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          sealed_at: string | null
          share_token: string | null
          slug: string | null
          sort_order: number
          status: string
          template_key: string | null
          title: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          project_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sealed_at?: string | null
          share_token?: string | null
          slug?: string | null
          sort_order?: number
          status?: string
          template_key?: string | null
          title: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          project_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sealed_at?: string | null
          share_token?: string | null
          slug?: string | null
          sort_order?: number
          status?: string
          template_key?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      standard_clauses: {
        Row: {
          clause_ref: string | null
          domain: string | null
          heading: string | null
          id: string
          page: number | null
          standard_id: string
          text: string | null
        }
        Insert: {
          clause_ref?: string | null
          domain?: string | null
          heading?: string | null
          id?: string
          page?: number | null
          standard_id: string
          text?: string | null
        }
        Update: {
          clause_ref?: string | null
          domain?: string | null
          heading?: string | null
          id?: string
          page?: number | null
          standard_id?: string
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "standard_clauses_standard_id_fkey"
            columns: ["standard_id"]
            isOneToOne: false
            referencedRelation: "standards"
            referencedColumns: ["id"]
          },
        ]
      }
      standards: {
        Row: {
          code: string
          domain: string | null
          edition_year: number | null
          family: string
          id: string
          kind: string
          license_note: string | null
          publisher: string | null
          region: string | null
          slug: string | null
          sort_order: number
          source_url: string | null
          title: string | null
        }
        Insert: {
          code: string
          domain?: string | null
          edition_year?: number | null
          family: string
          id?: string
          kind?: string
          license_note?: string | null
          publisher?: string | null
          region?: string | null
          slug?: string | null
          sort_order?: number
          source_url?: string | null
          title?: string | null
        }
        Update: {
          code?: string
          domain?: string | null
          edition_year?: number | null
          family?: string
          id?: string
          kind?: string
          license_note?: string | null
          publisher?: string | null
          region?: string | null
          slug?: string | null
          sort_order?: number
          source_url?: string | null
          title?: string | null
        }
        Relationships: []
      }
      track_certificates: {
        Row: {
          courses: Json
          exam_score_pct: number
          id: string
          issued_at: string
          recipient_name: string
          track_slug: string
          track_title: string
          user_id: string
          verification_code: string
        }
        Insert: {
          courses?: Json
          exam_score_pct: number
          id?: string
          issued_at?: string
          recipient_name: string
          track_slug: string
          track_title: string
          user_id: string
          verification_code: string
        }
        Update: {
          courses?: Json
          exam_score_pct?: number
          id?: string
          issued_at?: string
          recipient_name?: string
          track_slug?: string
          track_title?: string
          user_id?: string
          verification_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "track_certificates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      track_exam_attempts: {
        Row: {
          answers: Json
          attempt_no: number
          created_at: string
          expires_at: string
          id: string
          passed: boolean
          per_course: Json
          questions: Json
          score_pct: number | null
          started_at: string
          status: string
          submitted_at: string | null
          track_slug: string
          updated_at: string
          user_id: string
        }
        Insert: {
          answers?: Json
          attempt_no: number
          created_at?: string
          expires_at: string
          id?: string
          passed?: boolean
          per_course?: Json
          questions?: Json
          score_pct?: number | null
          started_at?: string
          status?: string
          submitted_at?: string | null
          track_slug: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: Json
          attempt_no?: number
          created_at?: string
          expires_at?: string
          id?: string
          passed?: boolean
          per_course?: Json
          questions?: Json
          score_pct?: number | null
          started_at?: string
          status?: string
          submitted_at?: string | null
          track_slug?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_deliveries: {
        Row: {
          attempts: number
          created_at: string
          endpoint_id: string
          error: string | null
          event: string
          id: string
          payload: Json
          response_status: number | null
          status: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          endpoint_id: string
          error?: string | null
          event: string
          id?: string
          payload?: Json
          response_status?: number | null
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          endpoint_id?: string
          error?: string | null
          event?: string
          id?: string
          payload?: Json
          response_status?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "webhook_endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_endpoints: {
        Row: {
          active: boolean
          created_at: string
          events: string[]
          id: string
          secret: string
          url: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          events?: string[]
          id?: string
          secret: string
          url: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          events?: string[]
          id?: string
          secret?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      workspaces: {
        Row: {
          branding: Json | null
          created_at: string
          id: string
          name: string
          owner_id: string
          type: string
        }
        Insert: {
          branding?: Json | null
          created_at?: string
          id?: string
          name: string
          owner_id: string
          type?: string
        }
        Update: {
          branding?: Json | null
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bump_api_key_usage: {
        Args: { p_key_id: string; p_window: string }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
