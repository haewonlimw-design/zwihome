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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_emails: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      ai_search_usage: {
        Row: {
          created_at: string
          id: number
          key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          key: string
        }
        Update: {
          created_at?: string
          id?: number
          key?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          user_id?: string
        }
        Relationships: []
      }
      alert_deliveries: {
        Row: {
          alert_id: string
          created_at: string
          error: string | null
          id: string
          listing_id: string
          recipient: string
          status: string
        }
        ComputedFields: never
        Insert: {
          alert_id: string
          created_at?: string
          error?: string | null
          id?: string
          listing_id: string
          recipient: string
          status?: string
        }
        Update: {
          alert_id?: string
          created_at?: string
          error?: string | null
          id?: string
          listing_id?: string
          recipient?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "alert_deliveries_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "saved_alerts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alert_deliveries_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      banned_users: {
        Row: {
          created_at: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reason?: string
          user_id: string
        }
        Update: {
          created_at?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      blocked_users: {
        Row: {
          blocked_user_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_user_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          blocked_user_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_users_blocked_user_id_fkey"
            columns: ["blocked_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_users_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_email_log: {
        Row: {
          conversation_id: string
          created_at: string
          error: string | null
          id: string
          message_id: string
          recipient_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          error?: string | null
          id?: string
          message_id: string
          recipient_id: string
          status?: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          error?: string | null
          id?: string
          message_id?: string
          recipient_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_email_log_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_email_log_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_email_log_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_notices: {
        Row: {
          contact_email: string
          contact_name: string
          created_at: string
          description: string
          id: string
          status: string
          url: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string
          contact_name?: string
          created_at?: string
          description: string
          id?: string
          status?: string
          url?: string
        }
        Update: {
          contact_email?: string
          contact_name?: string
          created_at?: string
          description?: string
          id?: string
          status?: string
          url?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          listing_id: string
          owner_id: string
          renter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          listing_id: string
          owner_id: string
          renter_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          listing_id?: string
          owner_id?: string
          renter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_renter_id_fkey"
            columns: ["renter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_favorites: {
        Row: {
          created_at: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_favorites_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_translations: {
        Row: {
          description: string
          lang: string
          listing_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          lang: string
          listing_id: string
          title: string
        }
        Update: {
          description?: string
          lang?: string
          listing_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_translations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          anmeldung: string
          city: string
          contact_click_count: number
          created_at: string
          deposit: number
          description: string
          district: string
          external_contact: string | null
          favorite_count: number
          featured_granted_via: string | null
          featured_until: string | null
          furnished: boolean
          id: string
          language: string
          lat: number
          lng: number
          move_in: string
          move_out: string | null
          move_out_kind: string
          only_original_language: boolean
          owner_id: string
          photos: string[]
          price_unit: string
          rent_kalt: number | null
          rent_warm: number
          report_count: number
          room_type: string
          size_sqm: number | null
          status: string
          title: string
          view_count: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          anmeldung?: string
          city?: string
          contact_click_count?: number
          created_at?: string
          deposit?: number
          description?: string
          district: string
          external_contact?: string | null
          favorite_count?: number
          featured_granted_via?: string | null
          featured_until?: string | null
          furnished?: boolean
          id?: string
          language?: string
          lat: number
          lng: number
          move_in: string
          move_out?: string | null
          move_out_kind?: string
          only_original_language?: boolean
          owner_id: string
          photos?: string[]
          price_unit?: string
          rent_kalt?: number | null
          rent_warm: number
          report_count?: number
          room_type?: string
          size_sqm?: number | null
          status?: string
          title: string
          view_count?: number
          visibility?: string
        }
        Update: {
          anmeldung?: string
          city?: string
          contact_click_count?: number
          created_at?: string
          deposit?: number
          description?: string
          district?: string
          external_contact?: string | null
          favorite_count?: number
          featured_granted_via?: string | null
          featured_until?: string | null
          furnished?: boolean
          id?: string
          language?: string
          lat?: number
          lng?: number
          move_in?: string
          move_out?: string | null
          move_out_kind?: string
          only_original_language?: boolean
          owner_id?: string
          photos?: string[]
          price_unit?: string
          rent_kalt?: number | null
          rent_warm?: number
          report_count?: number
          room_type?: string
          size_sqm?: number | null
          status?: string
          title?: string
          view_count?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          flagged: boolean
          flagged_terms: string[]
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          flagged?: boolean
          flagged_terms?: string[]
          id?: string
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          flagged?: boolean
          flagged_terms?: string[]
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      page_visits: {
        Row: {
          day: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          visitor_id: string
        }
        Update: {
          day?: string
          visitor_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          chat_email_notifications: boolean
          created_at: string
          display_name: string
          id: string
          language: string
          verified_at: string | null
          verified_org: string | null
          verified_type: string
        }
        ComputedFields: never
        Insert: {
          chat_email_notifications?: boolean
          created_at?: string
          display_name?: string
          id: string
          language?: string
          verified_at?: string | null
          verified_org?: string | null
          verified_type?: string
        }
        Update: {
          chat_email_notifications?: boolean
          created_at?: string
          display_name?: string
          id?: string
          language?: string
          verified_at?: string | null
          verified_org?: string | null
          verified_type?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          listing_id: string | null
          message_id: string | null
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id?: string | null
          message_id?: string | null
          reason?: string
          reporter_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string | null
          message_id?: string | null
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_alerts: {
        Row: {
          anmeldung: string | null
          city: string | null
          created_at: string
          deposit: number | null
          district: string | null
          furnished: boolean
          id: string
          language: string
          last_notified_at: string | null
          max_rent: number | null
          min_rent: number | null
          move_in: string | null
          move_out: string | null
          rent_type: string
          room_type: string | null
          scope: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anmeldung?: string | null
          city?: string | null
          created_at?: string
          deposit?: number | null
          district?: string | null
          furnished?: boolean
          id?: string
          language?: string
          last_notified_at?: string | null
          max_rent?: number | null
          min_rent?: number | null
          move_in?: string | null
          move_out?: string | null
          rent_type?: string
          room_type?: string | null
          scope?: string
          user_id: string
        }
        Update: {
          anmeldung?: string | null
          city?: string | null
          created_at?: string
          deposit?: number | null
          district?: string | null
          furnished?: boolean
          id?: string
          language?: string
          last_notified_at?: string | null
          max_rent?: number | null
          min_rent?: number | null
          move_in?: string | null
          move_out?: string | null
          rent_type?: string
          room_type?: string | null
          scope?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_alerts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      server_credentials: {
        Row: {
          created_at: string
          name: string
          value_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          value_hash: string
        }
        Update: {
          created_at?: string
          name?: string
          value_hash?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_codes: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          email_domain: string
          expires_at: string
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          email_domain: string
          expires_at: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          email_domain?: string
          expires_at?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_daily_metrics: {
        Args: Record<PropertyKey, never>
        Returns: {
          alerts: number
          day: string
          listings: number
          signups: number
          visitors: number
        }[]
      }
      admin_members: {
        Args: { p_limit?: number }
        Returns: {
          alerts_count: number
          display_name: string
          email: string
          email_alerts: boolean
          id: string
          is_banned: boolean
          last_seen_at: string | null
          listings_count: number
          signed_up_at: string
        }[]
      }
      admin_search_people: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          display_name: string
          email: string
          id: string
          listings_count: number
          signed_up_at: string
        }[]
      }
      admin_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          alerts_total: number
          conversations_active: number
          conversations_total: number
          listings_active: number
          listings_expired: number
          listings_total: number
          messages_flagged: number
          messages_total: number
          reports_open: number
          signups_total: number
          visitors_28d: number
        }[]
      }
      admin_set_featured: {
        Args: { p_days?: number; p_listing_id: string }
        Returns: Json
      }
      admin_transfer_listing_ownership: {
        Args: {
          p_clear_external_contact?: boolean
          p_listing_id: string
          p_new_owner_id: string
        }
        Returns: Json
      }
      fraud_terms: { Args: { _body: string }; Returns: string[] }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_banned: { Args: { _user_id: string }; Returns: boolean }
      zwi_ai_search_take: {
        Args: { p_key: string; p_limit?: number; p_window?: string }
        Returns: boolean
      }
      zwi_ai_take: {
        Args: { p_limit?: number; p_window?: string }
        Returns: boolean
      }
      zwi_alert_context: {
        Args: { p_listing_id: string; p_secret: string }
        Returns: Json
      }
      zwi_alert_record: {
        Args: {
          p_alert_id: string
          p_error?: string | null
          p_listing_id: string
          p_notified?: boolean
          p_recipient: string
          p_secret: string
          p_status: string
        }
        Returns: string
      }
      zwi_alert_recent_listings: {
        Args: { p_hours?: number; p_limit?: number; p_secret: string }
        Returns: Json
      }
      zwi_chat_context: {
        Args: { p_message_id: string; p_secret: string; p_throttle_minutes?: number }
        Returns: Json
      }
      zwi_chat_log: {
        Args: {
          p_conversation_id: string
          p_error?: string | null
          p_message_id: string
          p_recipient_id: string
          p_secret: string
          p_status: string
        }
        Returns: string
      }
      use_launch_boost_pass: {
        Args: { p_listing_id: string }
        Returns: Json
      }
      zwi_launch_boost_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      zwi_listing_contact_click: {
        Args: { p_listing_id: string }
        Returns: number
      }
      zwi_listing_view: { Args: { p_listing_id: string }; Returns: number }
      zwi_server_ok: {
        Args: { p_name: string; p_secret: string }
        Returns: boolean
      }
      zwi_verification_cancel: { Args: { p_secret: string }; Returns: string }
      zwi_verification_confirm: {
        Args: { p_code_hash: string; p_secret: string }
        Returns: string
      }
      zwi_verification_request: {
        Args: {
          p_code_hash: string
          p_domain: string
          p_expires_at: string
          p_kind: string
          p_secret: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
