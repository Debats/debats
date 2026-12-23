export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      argument_statements: {
        Row: {
          argument_id: string
          created_at: string
          created_by: string
          id: string
          statement_id: string
        }
        Insert: {
          argument_id: string
          created_at?: string
          created_by: string
          id?: string
          statement_id: string
        }
        Update: {
          argument_id?: string
          created_at?: string
          created_by?: string
          id?: string
          statement_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "argument_statements_argument_id_fkey"
            columns: ["argument_id"]
            isOneToOne: false
            referencedRelation: "arguments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "argument_statements_argument_id_fkey"
            columns: ["argument_id"]
            isOneToOne: false
            referencedRelation: "v_argument_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "argument_statements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "argument_statements_statement_id_fkey"
            columns: ["statement_id"]
            isOneToOne: false
            referencedRelation: "statements"
            referencedColumns: ["id"]
          },
        ]
      }
      arguments: {
        Row: {
          created_at: string
          created_by: string
          deleted_at: string | null
          description: string
          id: string
          slug: string
          title: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          created_at?: string
          created_by: string
          deleted_at?: string | null
          description?: string
          id?: string
          slug: string
          title: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          description?: string
          id?: string
          slug?: string
          title?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "arguments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arguments_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      chantier_messages: {
        Row: {
          chantier_id: string
          created_at: string
          event_id: string | null
          id: string
          role: string
          text: string
        }
        Insert: {
          chantier_id: string
          created_at?: string
          event_id?: string | null
          id?: string
          role: string
          text: string
        }
        Update: {
          chantier_id?: string
          created_at?: string
          event_id?: string | null
          id?: string
          role?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "chantier_messages_chantier_id_fkey"
            columns: ["chantier_id"]
            isOneToOne: false
            referencedRelation: "chantiers"
            referencedColumns: ["id"]
          },
        ]
      }
      chantier_lessons: {
        Row: {
          chantier_id: string
          created_at: string
          id: string
          settled_at: string | null
          settled_by: string | null
          status: string
          text: string
          title: string
        }
        Insert: {
          chantier_id: string
          created_at?: string
          id?: string
          settled_at?: string | null
          settled_by?: string | null
          status?: string
          text: string
          title: string
        }
        Update: {
          chantier_id?: string
          created_at?: string
          id?: string
          settled_at?: string | null
          settled_by?: string | null
          status?: string
          text?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "chantier_lessons_chantier_id_fkey"
            columns: ["chantier_id"]
            isOneToOne: false
            referencedRelation: "chantiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chantier_lessons_settled_by_fkey"
            columns: ["settled_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      chantier_sources: {
        Row: {
          chantier_id: string
          created_at: string
          id: string
          note: string
          updated_at: string
          url: string
        }
        Insert: {
          chantier_id: string
          created_at?: string
          id?: string
          note: string
          updated_at?: string
          url: string
        }
        Update: {
          chantier_id?: string
          created_at?: string
          id?: string
          note?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "chantier_sources_chantier_id_fkey"
            columns: ["chantier_id"]
            isOneToOne: false
            referencedRelation: "chantiers"
            referencedColumns: ["id"]
          },
        ]
      }
      chantier_unheard_notices: {
        Row: {
          chantier_id: string
          created_at: string
          draft_id: string | null
          id: string
          text: string
        }
        Insert: {
          chantier_id: string
          created_at?: string
          draft_id?: string | null
          id?: string
          text: string
        }
        Update: {
          chantier_id?: string
          created_at?: string
          draft_id?: string | null
          id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "chantier_unheard_notices_chantier_id_fkey"
            columns: ["chantier_id"]
            isOneToOne: false
            referencedRelation: "chantiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chantier_unheard_notices_draft_id_fkey"
            columns: ["draft_id"]
            isOneToOne: false
            referencedRelation: "draft_statements"
            referencedColumns: ["id"]
          },
        ]
      }
      chantiers: {
        Row: {
          brief: string
          cap_cents: number | null
          context_tokens: number | null
          created_at: string
          created_by: string
          earlier_spent_cents: number
          id: string
          last_event_at: string | null
          past_session_ids: Json
          sections: Json
          session_id: string | null
          spent_cents: number | null
          status: string
          title: string | null
          updated_at: string
          updated_by: string
        }
        Insert: {
          brief: string
          cap_cents?: number | null
          context_tokens?: number | null
          created_at?: string
          created_by: string
          earlier_spent_cents?: number
          id?: string
          last_event_at?: string | null
          past_session_ids?: Json
          sections?: Json
          session_id?: string | null
          spent_cents?: number | null
          status?: string
          title?: string | null
          updated_at?: string
          updated_by: string
        }
        Update: {
          brief?: string
          cap_cents?: number | null
          context_tokens?: number | null
          created_at?: string
          created_by?: string
          earlier_spent_cents?: number
          id?: string
          last_event_at?: string | null
          past_session_ids?: Json
          sections?: Json
          session_id?: string | null
          spent_cents?: number | null
          status?: string
          title?: string | null
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "chantiers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chantiers_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      confirmations: {
        Row: {
          created_at: string
          created_by: string
          entity_id: string
          entity_type: string
        }
        Insert: {
          created_at: string
          created_by: string
          entity_id: string
          entity_type: string
        }
        Update: {
          created_at?: string
          created_by?: string
          entity_id?: string
          entity_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "confirmations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      contributors: {
        Row: {
          created_at: string | null
          id: string
          reputation: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id: string
          reputation?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          reputation?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      domain_events: {
        Row: {
          actor_id: string | null
          id: number
          metadata: Json
          occurred_at: string
          payload: Json
          revision: number
          stream_id: string
          stream_type: string
          type: string
        }
        Insert: {
          actor_id?: string | null
          id?: number
          metadata?: Json
          occurred_at?: string
          payload?: Json
          revision: number
          stream_id: string
          stream_type: string
          type: string
        }
        Update: {
          actor_id?: string | null
          id?: number
          metadata?: Json
          occurred_at?: string
          payload?: Json
          revision?: number
          stream_id?: string
          stream_type?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      draft_statements: {
        Row: {
          affiliations: Json
          ai_notes: string | null
          arguments: Json
          chantier_id: string | null
          section: string | null
          created_at: string
          date: string
          deed: string | null
          document_name: string | null
          id: string
          joint_declaration: Json | null
          occupations: Json
          organisation_data: Json | null
          organisation_name: string | null
          origin: string
          position_data: Json | null
          position_title: string
          public_figure_data: Json | null
          public_figure_name: string | null
          quote: string | null
          rejection_note: string | null
          source_name: string
          source_url: string
          statement_type: Database["public"]["Enums"]["statement_type"]
          status: string
          subject_data: Json | null
          subject_title: string
          updated_at: string
          validation: Json | null
          vote_choice: Database["public"]["Enums"]["vote_choice"] | null
          voted_text: string | null
        }
        Insert: {
          affiliations?: Json
          ai_notes?: string | null
          arguments?: Json
          chantier_id?: string | null
          section?: string | null
          created_at?: string
          date: string
          deed?: string | null
          document_name?: string | null
          id?: string
          joint_declaration?: Json | null
          occupations?: Json
          organisation_data?: Json | null
          organisation_name?: string | null
          origin: string
          position_data?: Json | null
          position_title: string
          public_figure_data?: Json | null
          public_figure_name?: string | null
          quote?: string | null
          rejection_note?: string | null
          source_name: string
          source_url: string
          statement_type?: Database["public"]["Enums"]["statement_type"]
          status?: string
          subject_data?: Json | null
          subject_title: string
          updated_at?: string
          validation?: Json | null
          vote_choice?: Database["public"]["Enums"]["vote_choice"] | null
          voted_text?: string | null
        }
        Update: {
          affiliations?: Json
          ai_notes?: string | null
          arguments?: Json
          chantier_id?: string | null
          section?: string | null
          created_at?: string
          date?: string
          deed?: string | null
          document_name?: string | null
          id?: string
          joint_declaration?: Json | null
          occupations?: Json
          organisation_data?: Json | null
          organisation_name?: string | null
          origin?: string
          position_data?: Json | null
          position_title?: string
          public_figure_data?: Json | null
          public_figure_name?: string | null
          quote?: string | null
          rejection_note?: string | null
          source_name?: string
          source_url?: string
          statement_type?: Database["public"]["Enums"]["statement_type"]
          status?: string
          subject_data?: Json | null
          subject_title?: string
          updated_at?: string
          validation?: Json | null
          vote_choice?: Database["public"]["Enums"]["vote_choice"] | null
          voted_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "draft_statements_chantier_id_fkey"
            columns: ["chantier_id"]
            isOneToOne: false
            referencedRelation: "chantiers"
            referencedColumns: ["id"]
          },
        ]
      }
      flags: {
        Row: {
          answer: string | null
          comment: string
          created_at: string
          created_by: string
          entity_id: string
          entity_type: string
          id: string
          reason: string
          status: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          answer?: string | null
          comment: string
          created_at: string
          created_by: string
          entity_id: string
          entity_type: string
          id: string
          reason: string
          status?: string
          updated_at: string
          updated_by: string
        }
        Update: {
          answer?: string | null
          comment?: string
          created_at?: string
          created_by?: string
          entity_id?: string
          entity_type?: string
          id?: string
          reason?: string
          status?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "flags_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flags_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string | null
          id: string
          invitee_email: string
          invitee_id: string | null
          invitee_name: string
          inviter_id: string
          sent_at: string
          status: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          invitee_email: string
          invitee_id?: string | null
          invitee_name: string
          inviter_id: string
          sent_at?: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          invitee_email?: string
          invitee_id?: string | null
          invitee_name?: string
          inviter_id?: string
          sent_at?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invitee_id_fkey"
            columns: ["invitee_id"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      joint_declaration_positions: {
        Row: {
          created_at: string
          created_by: string
          joint_declaration_id: string
          position_id: string
          quote: string
          rank: number
          subject_id: string
        }
        Insert: {
          created_at: string
          created_by: string
          joint_declaration_id: string
          position_id: string
          quote: string
          rank: number
          subject_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          joint_declaration_id?: string
          position_id?: string
          quote?: string
          rank?: number
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "joint_declaration_positions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_positions_joint_declaration_id_fkey"
            columns: ["joint_declaration_id"]
            isOneToOne: false
            referencedRelation: "joint_declarations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_positions_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_positions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_positions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "v_subject_activity_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_positions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "v_subject_index_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      joint_declaration_signatories: {
        Row: {
          created_at: string
          created_by: string
          id: string
          joint_declaration_id: string
          organisation_id: string | null
          public_figure_id: string | null
        }
        Insert: {
          created_at: string
          created_by: string
          id?: string
          joint_declaration_id: string
          organisation_id?: string | null
          public_figure_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          joint_declaration_id?: string
          organisation_id?: string | null
          public_figure_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "joint_declaration_signatories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_signatories_joint_declaration_id_fkey"
            columns: ["joint_declaration_id"]
            isOneToOne: false
            referencedRelation: "joint_declarations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_signatories_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_signatories_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "v_organisation_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_signatories_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "public_figures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_signatories_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "v_public_figure_activity_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declaration_signatories_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "v_public_figure_index_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      joint_declarations: {
        Row: {
          created_at: string
          created_by: string
          declared_at: string
          id: string
          presentation: string | null
          slug: string
          source_name: string
          source_url: string
          title: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          created_at: string
          created_by: string
          declared_at: string
          id: string
          presentation?: string | null
          slug: string
          source_name: string
          source_url: string
          title: string
          updated_at: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          declared_at?: string
          id?: string
          presentation?: string | null
          slug?: string
          source_name?: string
          source_url?: string
          title?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "joint_declarations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "joint_declarations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      occupation_families: {
        Row: {
          created_at: string
          created_by: string
          description: string
          id: string
          name: string
          position: number
          slug: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          id?: string
          name: string
          position?: number
          slug: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          name?: string
          position?: number
          slug?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "occupation_families_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occupation_families_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      occupations: {
        Row: {
          created_at: string
          created_by: string
          description: string
          family_id: string
          id: string
          name: string
          slug: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          family_id: string
          id?: string
          name: string
          slug: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          family_id?: string
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "occupations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occupations_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "occupation_families"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "occupations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      organisation_memberships: {
        Row: {
          created_at: string
          created_by: string
          ended_on: string | null
          id: string
          organisation_id: string
          public_figure_id: string
          role: string | null
          started_on: string | null
          updated_at: string
          updated_by: string
        }
        Insert: {
          created_at?: string
          created_by: string
          ended_on?: string | null
          id?: string
          organisation_id: string
          public_figure_id: string
          role?: string | null
          started_on?: string | null
          updated_at?: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          ended_on?: string | null
          id?: string
          organisation_id?: string
          public_figure_id?: string
          role?: string | null
          started_on?: string | null
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "organisation_memberships_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_memberships_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_memberships_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "v_organisation_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_memberships_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "public_figures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_memberships_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "v_public_figure_activity_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_memberships_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      organisations: {
        Row: {
          acronym: string | null
          created_at: string
          created_by: string
          deleted_at: string | null
          id: string
          name: string
          notoriety_sources: string[]
          organisation_type: string
          presentation: string
          slug: string
          updated_at: string
          updated_by: string
          website_url: string | null
          wikipedia_url: string | null
        }
        Insert: {
          acronym?: string | null
          created_at?: string
          created_by: string
          deleted_at?: string | null
          id?: string
          name: string
          notoriety_sources?: string[]
          organisation_type: string
          presentation: string
          slug: string
          updated_at?: string
          updated_by: string
          website_url?: string | null
          wikipedia_url?: string | null
        }
        Update: {
          acronym?: string | null
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          id?: string
          name?: string
          notoriety_sources?: string[]
          organisation_type?: string
          presentation?: string
          slug?: string
          updated_at?: string
          updated_by?: string
          website_url?: string | null
          wikipedia_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organisations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      position_former_addresses: {
        Row: {
          created_at: string
          created_by: string
          position_id: string
          slug: string
          subject_id: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          created_at: string
          created_by: string
          position_id: string
          slug: string
          subject_id: string
          updated_at: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          position_id?: string
          slug?: string
          subject_id?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "position_former_addresses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "position_former_addresses_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "position_former_addresses_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "position_former_addresses_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      position_judgements: {
        Row: {
          compatible: boolean
          created_at: string
          created_by: string
          position_id_1: string
          position_id_2: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          compatible: boolean
          created_at: string
          created_by: string
          position_id_1: string
          position_id_2: string
          updated_at: string
          updated_by: string
        }
        Update: {
          compatible?: boolean
          created_at?: string
          created_by?: string
          position_id_1?: string
          position_id_2?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "position_judgements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "position_judgements_position_id_1_fkey"
            columns: ["position_id_1"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "position_judgements_position_id_2_fkey"
            columns: ["position_id_2"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "position_judgements_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      positions: {
        Row: {
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          description: string
          id: string
          slug: string
          subject_id: string
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          description: string
          id?: string
          slug: string
          subject_id: string
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          description?: string
          id?: string
          slug?: string
          subject_id?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "positions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "positions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "positions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "v_subject_activity_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "positions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "v_subject_index_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      public_figure_occupations: {
        Row: {
          created_at: string
          created_by: string
          is_current: boolean
          occupation_id: string
          public_figure_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          is_current?: boolean
          occupation_id: string
          public_figure_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          is_current?: boolean
          occupation_id?: string
          public_figure_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_figure_occupations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_figure_occupations_occupation_id_fkey"
            columns: ["occupation_id"]
            isOneToOne: false
            referencedRelation: "occupations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_figure_occupations_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "public_figures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_figure_occupations_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "v_public_figure_activity_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      public_figures: {
        Row: {
          created_at: string | null
          created_by: string
          deleted_at: string | null
          id: string
          name: string
          notoriety_sources: string[] | null
          presentation: string
          slug: string
          updated_at: string | null
          website_url: string | null
          wikipedia_url: string | null
        }
        Insert: {
          created_at?: string | null
          created_by: string
          deleted_at?: string | null
          id?: string
          name: string
          notoriety_sources?: string[] | null
          presentation: string
          slug: string
          updated_at?: string | null
          website_url?: string | null
          wikipedia_url?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string
          deleted_at?: string | null
          id?: string
          name?: string
          notoriety_sources?: string[] | null
          presentation?: string
          slug?: string
          updated_at?: string | null
          website_url?: string | null
          wikipedia_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_figures_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      related_subjects: {
        Row: {
          created_at: string
          created_by: string
          subject_id_1: string
          subject_id_2: string
        }
        Insert: {
          created_at?: string
          created_by: string
          subject_id_1: string
          subject_id_2: string
        }
        Update: {
          created_at?: string
          created_by?: string
          subject_id_1?: string
          subject_id_2?: string
        }
        Relationships: [
          {
            foreignKeyName: "related_subjects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "related_subjects_subject_id_1_fkey"
            columns: ["subject_id_1"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "related_subjects_subject_id_1_fkey"
            columns: ["subject_id_1"]
            isOneToOne: false
            referencedRelation: "v_subject_activity_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "related_subjects_subject_id_1_fkey"
            columns: ["subject_id_1"]
            isOneToOne: false
            referencedRelation: "v_subject_index_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "related_subjects_subject_id_2_fkey"
            columns: ["subject_id_2"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "related_subjects_subject_id_2_fkey"
            columns: ["subject_id_2"]
            isOneToOne: false
            referencedRelation: "v_subject_activity_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "related_subjects_subject_id_2_fkey"
            columns: ["subject_id_2"]
            isOneToOne: false
            referencedRelation: "v_subject_index_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      reputation_events: {
        Row: {
          action: string
          amount: number
          contributor_id: string
          created_at: string | null
          id: string
          related_entity_id: string | null
          related_entity_type: string | null
        }
        Insert: {
          action: string
          amount: number
          contributor_id: string
          created_at?: string | null
          id?: string
          related_entity_id?: string | null
          related_entity_type?: string | null
        }
        Update: {
          action?: string
          amount?: number
          contributor_id?: string
          created_at?: string | null
          id?: string
          related_entity_id?: string | null
          related_entity_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reputation_events_contributor_id_fkey"
            columns: ["contributor_id"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      statements: {
        Row: {
          created_at: string | null
          created_by: string | null
          deed: string | null
          deleted_at: string | null
          document_name: string | null
          id: string
          joint_declaration_id: string | null
          organisation_id: string | null
          position_id: string
          public_figure_id: string | null
          quote: string | null
          source_name: string
          source_url: string
          stated_at: string
          statement_type: Database["public"]["Enums"]["statement_type"]
          updated_at: string | null
          vote_choice: Database["public"]["Enums"]["vote_choice"] | null
          voted_text: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          deed?: string | null
          deleted_at?: string | null
          document_name?: string | null
          id?: string
          joint_declaration_id?: string | null
          organisation_id?: string | null
          position_id: string
          public_figure_id?: string | null
          quote?: string | null
          source_name: string
          source_url: string
          stated_at: string
          statement_type?: Database["public"]["Enums"]["statement_type"]
          updated_at?: string | null
          vote_choice?: Database["public"]["Enums"]["vote_choice"] | null
          voted_text?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          deed?: string | null
          deleted_at?: string | null
          document_name?: string | null
          id?: string
          joint_declaration_id?: string | null
          organisation_id?: string | null
          position_id?: string
          public_figure_id?: string | null
          quote?: string | null
          source_name?: string
          source_url?: string
          stated_at?: string
          statement_type?: Database["public"]["Enums"]["statement_type"]
          updated_at?: string | null
          vote_choice?: Database["public"]["Enums"]["vote_choice"] | null
          voted_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "statements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statements_joint_declaration_id_fkey"
            columns: ["joint_declaration_id"]
            isOneToOne: false
            referencedRelation: "joint_declarations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statements_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statements_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "v_organisation_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statements_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statements_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "public_figures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statements_public_figure_id_fkey"
            columns: ["public_figure_id"]
            isOneToOne: false
            referencedRelation: "v_public_figure_activity_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_themes: {
        Row: {
          created_at: string
          created_by: string
          is_primary: boolean
          subject_id: string
          theme_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          is_primary?: boolean
          subject_id: string
          theme_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          is_primary?: boolean
          subject_id?: string
          theme_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subject_themes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subject_themes_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subject_themes_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "v_subject_activity_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subject_themes_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "v_subject_index_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subject_themes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subject_themes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "v_subject_index_summary"
            referencedColumns: ["theme_id"]
          },
        ]
      }
      subjects: {
        Row: {
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          id: string
          merged_into_id: string | null
          picture_url: string | null
          presentation: string
          problem: string
          slug: string
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          id?: string
          merged_into_id?: string | null
          picture_url?: string | null
          presentation: string
          problem: string
          slug: string
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          id?: string
          merged_into_id?: string | null
          picture_url?: string | null
          presentation?: string
          problem?: string
          slug?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subjects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      themes: {
        Row: {
          created_at: string
          created_by: string
          description: string
          id: string
          name: string
          slug: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description: string
          id?: string
          name: string
          slug: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "themes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "themes_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      feed_statements: {
        Row: {
          created_at: string | null
          created_by: string | null
          deed: string | null
          deleted_at: string | null
          document_name: string | null
          id: string | null
          joint_declaration_id: string | null
          organisation_id: string | null
          position_id: string | null
          public_figure_id: string | null
          quote: string | null
          source_name: string | null
          source_url: string | null
          stated_at: string | null
          statement_type: Database["public"]["Enums"]["statement_type"] | null
          updated_at: string | null
          vote_choice: Database["public"]["Enums"]["vote_choice"] | null
          voted_text: string | null
        }
        Relationships: []
      }
      v_argument_summary: {
        Row: {
          description: string | null
          id: string | null
          slug: string | null
          statements_count: number | null
          subjects_count: number | null
          title: string | null
        }
        Relationships: []
      }
      v_organisation_summary: {
        Row: {
          acronym: string | null
          id: string | null
          members_count: number | null
          name: string | null
          organisation_type: string | null
          presentation: string | null
          slug: string | null
          statements_count: number | null
          subjects_count: number | null
        }
        Relationships: []
      }
      v_public_figure_activity_summary: {
        Row: {
          id: string | null
          latest_statement_at: string | null
          name: string | null
          presentation: string | null
          slug: string | null
          statements_count: number | null
          subjects_count: number | null
        }
        Relationships: []
      }
      v_public_figure_index_summary: {
        Row: {
          affiliations: Json | null
          id: string | null
          latest_statement_at: string | null
          name: string | null
          occupations: Json | null
          presentation: string | null
          slug: string | null
          statements_count: number | null
          subjects_count: number | null
        }
        Relationships: []
      }
      v_subject_activity_summary: {
        Row: {
          created_at: string | null
          created_by: string | null
          figures: Json | null
          id: string | null
          latest_statement_at: string | null
          picture_url: string | null
          positions_count: number | null
          presentation: string | null
          problem: string | null
          public_figures_count: number | null
          slug: string | null
          statements_count: number | null
          title: string | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subjects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
      v_subject_index_summary: {
        Row: {
          created_at: string | null
          created_by: string | null
          figures: Json | null
          id: string | null
          latest_statement_at: string | null
          picture_url: string | null
          positions_count: number | null
          presentation: string | null
          problem: string | null
          public_figures_count: number | null
          slug: string | null
          statements_count: number | null
          theme_description: string | null
          theme_id: string | null
          theme_name: string | null
          theme_slug: string | null
          title: string | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subjects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "contributors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      get_figure_agreements: {
        Args: { p_limit: number; p_min_subjects: number }
        Returns: {
          a_id: string
          a_name: string
          a_slug: string
          agreed_subjects: number
          b_id: string
          b_name: string
          b_slug: string
          common_subjects: number
          examples: Json
        }[]
      }
      get_home_debates: {
        Args: { p_recent_since: string }
        Returns: {
          created_at: string
          id: string
          positions: Json
          problem: string
          recent_statements_count: number
          slug: string
          statements_count: number
          theme_name: string | null
          theme_slug: string | null
          title: string
          voices: number
        }[]
      }
      get_moved_statements: {
        Args: never
        Returns: {
          created_at: string
          figure_id: string
          figure_name: string
          figure_slug: string
          position_id: string
          position_title: string
          stated_at: string
          subject_id: string
          subject_slug: string
          subject_title: string
        }[]
      }
      get_feed_entries: {
        Args: {
          p_author_kind?: string
          p_declaration_slug?: string
          p_gather_days?: boolean
          p_limit?: number
          p_offset?: number
          p_order?: string
          p_shown?: number
          p_statement_type?: Database['public']['Enums']['statement_type']
          p_theme_slug?: string
        }
        Returns: {
          declaration_id: string | null
          size: number
          statement_ids: string[]
          statements: number
          total: number
        }[]
      }
      get_statement_to_review: {
        Args: { p_skip?: number; p_viewer?: string | null }
        Returns: string | null
      }
      get_statements_to_review: {
        Args: { p_limit?: number; p_offset?: number; p_viewer?: string | null }
        Returns: {
          id: string
          total: number
        }[]
      }
      get_site_figures: {
        Args: never
        Returns: {
          organisations: number
          positions: number
          public_figures: number
          sources: number
          statements: number
          subjects: number
        }[]
      }
      get_subject_arguments_summary: {
        Args: { p_authors_limit?: number; p_subject_id: string }
        Returns: {
          argument_id: string
          authors: Json
          description: string
          positions: Json
          slug: string
          statements_count: number
          title: string
          total_authors_count: number
        }[]
      }
      get_subject_positions_summary: {
        Args: {
          p_author_kind?: string
          p_authors_limit?: number
          p_subject_id: string
        }
        Returns: {
          figures: Json
          latest_statement: Json
          organisations: Json
          position_description: string
          position_id: string
          position_slug: string
          position_title: string
          total_figures_count: number
          total_organisations_count: number
        }[]
      }
      get_user_id_by_email: { Args: { target_email: string }; Returns: string }
      contributor_display_names: {
        Args: { p_ids: string[] }
        Returns: {
          display_name: string | null
          id: string
        }[]
      }
      get_review_marks: {
        Args: { p_entity_ids: string[]; p_viewer?: string }
        Returns: {
          confirmations: number
          confirmed_by_viewer: boolean
          entity_id: string
          flagged_by_viewer: boolean
          open_flags: number
        }[]
      }
      search_site: {
        Args: { p_kinds?: string[]; p_per_kind?: number; p_query: string }
        Returns: {
          author_kind: string
          detail: string
          excerpt: string
          id: string
          kind: string
          score: number
          slug: string
          subject_slug: string
          title: string
        }[]
      }
    }
    Enums: {
      statement_type: "declaration" | "vote" | "program" | "act"
      vote_choice: "pour" | "contre" | "abstention"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      statement_type: ["declaration", "vote", "program", "act"],
      vote_choice: ["pour", "contre", "abstention"],
    },
  },
} as const

