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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      wordcloud_participants: {
        Row: {
          created_at: string
          id: string
          name: string
          name_normalized: string
          participant_token: string
          removed: boolean
          round_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          name_normalized: string
          participant_token: string
          removed?: boolean
          round_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          name_normalized?: string
          participant_token?: string
          removed?: boolean
          round_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wordcloud_participants_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "wordcloud_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      wordcloud_rounds: {
        Row: {
          admission_open: boolean
          anonymous: boolean
          code: string
          created_at: string
          expires_at: string
          filter_enabled: boolean
          hidden_words: string[]
          host_token: string
          id: string
          phase: string
          question: string
          question_ends_at: string | null
          question_minutes: number
          question_number: number
          share_words: boolean
          spotlight: string | null
          word_aliases: Json
          word_limit: number
        }
        Insert: {
          admission_open?: boolean
          anonymous?: boolean
          code: string
          created_at?: string
          expires_at: string
          filter_enabled?: boolean
          hidden_words?: string[]
          host_token: string
          id?: string
          phase?: string
          question: string
          question_ends_at?: string | null
          question_minutes?: number
          question_number?: number
          share_words?: boolean
          spotlight?: string | null
          word_aliases?: Json
          word_limit?: number
        }
        Update: {
          admission_open?: boolean
          anonymous?: boolean
          code?: string
          created_at?: string
          expires_at?: string
          filter_enabled?: boolean
          hidden_words?: string[]
          host_token?: string
          id?: string
          phase?: string
          question?: string
          question_ends_at?: string | null
          question_minutes?: number
          question_number?: number
          share_words?: boolean
          spotlight?: string | null
          word_aliases?: Json
          word_limit?: number
        }
        Relationships: []
      }
      wordcloud_submissions: {
        Row: {
          blocked: boolean
          created_at: string
          id: string
          participant_id: string
          question_number: number
          removed: boolean
          round_id: string
          text: string
        }
        Insert: {
          blocked?: boolean
          created_at?: string
          id?: string
          participant_id: string
          question_number?: number
          removed?: boolean
          round_id: string
          text: string
        }
        Update: {
          blocked?: boolean
          created_at?: string
          id?: string
          participant_id?: string
          question_number?: number
          removed?: boolean
          round_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "wordcloud_submissions_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "wordcloud_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wordcloud_submissions_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "wordcloud_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      wordcloud_votes: {
        Row: {
          created_at: string
          id: string
          participant_id: string
          question_number: number
          round_id: string
          word: string
        }
        Insert: {
          created_at?: string
          id?: string
          participant_id: string
          question_number?: number
          round_id: string
          word: string
        }
        Update: {
          created_at?: string
          id?: string
          participant_id?: string
          question_number?: number
          round_id?: string
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "wordcloud_votes_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "wordcloud_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wordcloud_votes_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "wordcloud_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
