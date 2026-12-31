export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          actor: string | null;
          created_at: string;
          household_id: string | null;
          id: number;
          meta: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string | null;
          created_at?: string;
          household_id?: string | null;
          id?: never;
          meta?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          actor?: string | null;
          created_at?: string;
          household_id?: string | null;
          id?: never;
          meta?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_log_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      devices: {
        Row: {
          code_expires_at: string | null;
          created_at: string;
          household_id: string;
          id: string;
          last_seen_at: string | null;
          name: string;
          pair_code: string | null;
          paired_at: string | null;
          paired_by: string | null;
          revoked_at: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          code_expires_at?: string | null;
          created_at?: string;
          household_id: string;
          id?: string;
          last_seen_at?: string | null;
          name?: string;
          pair_code?: string | null;
          paired_at?: string | null;
          paired_by?: string | null;
          revoked_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          code_expires_at?: string | null;
          created_at?: string;
          household_id?: string;
          id?: string;
          last_seen_at?: string | null;
          name?: string;
          pair_code?: string | null;
          paired_at?: string | null;
          paired_by?: string | null;
          revoked_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'devices_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      fridge_looks: {
        Row: {
          custom_magnets: Json;
          body_colour: string | null;
          door_aspect: number;
          door_style: string;
          handle_colour: string | null;
          household_id: string;
          magnets: Json;
          note_text: string | null;
          note_x: number | null;
          note_y: number | null;
          updated_at: string;
          updated_by: string | null;
          widgets: Json;
        };
        ComputedFields: never;
        Insert: {
          custom_magnets?: Json;
          body_colour?: string | null;
          door_aspect?: number;
          door_style?: string;
          handle_colour?: string | null;
          household_id: string;
          magnets?: Json;
          note_text?: string | null;
          note_x?: number | null;
          note_y?: number | null;
          updated_at?: string;
          updated_by?: string | null;
          widgets?: Json;
        };
        Update: {
          custom_magnets?: Json;
          body_colour?: string | null;
          door_aspect?: number;
          door_style?: string;
          handle_colour?: string | null;
          household_id?: string;
          magnets?: Json;
          note_text?: string | null;
          note_x?: number | null;
          note_y?: number | null;
          updated_at?: string;
          updated_by?: string | null;
          widgets?: Json;
        };
        Relationships: [
          {
            foreignKeyName: 'fridge_looks_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: true;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      household_invites: {
        Row: {
          code: string;
          created_by: string;
          expires_at: string;
          household_id: string;
          used_at: string | null;
          used_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_by: string;
          expires_at?: string;
          household_id: string;
          used_at?: string | null;
          used_by?: string | null;
        };
        Update: {
          code?: string;
          created_by?: string;
          expires_at?: string;
          household_id?: string;
          used_at?: string | null;
          used_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'household_invites_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      household_members: {
        Row: {
          household_id: string;
          joined_at: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          household_id: string;
          joined_at?: string;
          role?: string;
          user_id: string;
        };
        Update: {
          household_id?: string;
          joined_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'household_members_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      household_people: {
        Row: {
          allergies: string[];
          avoided_foods: string[];
          created_at: string;
          created_by: string | null;
          diets: string[];
          display_name: string;
          household_id: string;
          id: string;
          safety_confirmed_at: string | null;
          tastes: NonNullable<Json>;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          allergies?: string[];
          avoided_foods?: string[];
          created_at?: string;
          created_by?: string | null;
          diets?: string[];
          display_name: string;
          household_id: string;
          id?: string;
          safety_confirmed_at?: string | null;
          tastes?: NonNullable<Json>;
          user_id?: string | null;
        };
        Update: {
          allergies?: string[];
          avoided_foods?: string[];
          created_at?: string;
          created_by?: string | null;
          diets?: string[];
          display_name?: string;
          household_id?: string;
          id?: string;
          safety_confirmed_at?: string | null;
          tastes?: NonNullable<Json>;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'household_people_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      households: {
        Row: {
          auto_add_low_stock: boolean;
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          auto_add_low_stock?: boolean;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          auto_add_low_stock?: boolean;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      items: {
        Row: {
          archived_at: string | null;
          calories_per_100: number | null;
          category: string | null;
          created_at: string;
          dimension: string;
          display_unit: string;
          expiry_date: string | null;
          household_id: string;
          icon: string | null;
          id: string;
          last_price_cents: number | null;
          location: string | null;
          low_threshold: number;
          name: string;
          price_is_estimate: boolean;
          unit_price_cents: number | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          calories_per_100?: number | null;
          category?: string | null;
          created_at?: string;
          dimension: string;
          display_unit: string;
          expiry_date?: string | null;
          household_id: string;
          icon?: string | null;
          id?: string;
          last_price_cents?: number | null;
          location?: string | null;
          low_threshold?: number;
          name: string;
          price_is_estimate?: boolean;
          unit_price_cents?: number | null;
        };
        Update: {
          archived_at?: string | null;
          calories_per_100?: number | null;
          category?: string | null;
          created_at?: string;
          dimension?: string;
          display_unit?: string;
          expiry_date?: string | null;
          household_id?: string;
          icon?: string | null;
          id?: string;
          last_price_cents?: number | null;
          location?: string | null;
          low_threshold?: number;
          name?: string;
          price_is_estimate?: boolean;
          unit_price_cents?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'items_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      person_health: {
        Row: {
          daily_calorie_goal: number | null;
          health_conditions: string[];
          health_goals: string[];
          household_id: string;
          person_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          daily_calorie_goal?: number | null;
          health_conditions?: string[];
          health_goals?: string[];
          household_id: string;
          person_id: string;
          updated_at?: string;
        };
        Update: {
          daily_calorie_goal?: number | null;
          health_conditions?: string[];
          health_goals?: string[];
          household_id?: string;
          person_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'person_health_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'person_health_person_id_fkey';
            columns: ['person_id'];
            isOneToOne: true;
            referencedRelation: 'household_people';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          onboarded_at: string | null;
          show_calories: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string;
          id: string;
          onboarded_at?: string | null;
          show_calories?: boolean;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          onboarded_at?: string | null;
          show_calories?: boolean;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          created_at: string;
          id: string;
          platform: string;
          token: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          platform: string;
          token: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          platform?: string;
          token?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      recipe_batches: {
        Row: {
          created_at: string;
          household_id: string;
          id: string;
          model: string;
          prompt_version: number;
          recipes: NonNullable<Json>;
          stock_key: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          household_id: string;
          id?: string;
          model: string;
          prompt_version: number;
          recipes: NonNullable<Json>;
          stock_key: string;
        };
        Update: {
          created_at?: string;
          household_id?: string;
          id?: string;
          model?: string;
          prompt_version?: number;
          recipes?: NonNullable<Json>;
          stock_key?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recipe_batches_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
      shopping_items: {
        Row: {
          created_at: string;
          done_at: string | null;
          household_id: string;
          id: string;
          item_id: string | null;
          name: string;
          quantity_text: string | null;
          source: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          done_at?: string | null;
          household_id: string;
          id?: string;
          item_id?: string | null;
          name: string;
          quantity_text?: string | null;
          source?: string;
        };
        Update: {
          created_at?: string;
          done_at?: string | null;
          household_id?: string;
          id?: string;
          item_id?: string | null;
          name?: string;
          quantity_text?: string | null;
          source?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shopping_items_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shopping_items_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shopping_items_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'stock_balances';
            referencedColumns: ['item_id'];
          },
        ];
      };
      stock_ledger: {
        Row: {
          created_at: string;
          created_by: string;
          delta: number;
          household_id: string;
          id: string;
          item_id: string;
          reason: string;
          ref_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          delta: number;
          household_id: string;
          id?: string;
          item_id: string;
          reason: string;
          ref_id?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          delta?: number;
          household_id?: string;
          id?: string;
          item_id?: string;
          reason?: string;
          ref_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'stock_ledger_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_ledger_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_ledger_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'stock_balances';
            referencedColumns: ['item_id'];
          },
        ];
      };
    };
    Views: {
      stock_balances: {
        Row: {
          balance: number | null;
          household_id: string | null;
          item_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'items_household_id_fkey';
            columns: ['household_id'];
            isOneToOne: false;
            referencedRelation: 'households';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      add_item: {
        Args: {
          p_calories_per_100?: number;
          p_category: string;
          p_dimension: string;
          p_display_unit: string;
          p_expiry?: string;
          p_household: string;
          p_item_id: string;
          p_low_threshold: number;
          p_name: string;
          p_quantity: number;
        };
        Returns: string;
      };
      can_manage_health: {
        Args: { hid: string; pid: string };
        Returns: boolean;
      };
      claim_device: { Args: { p_code: string }; Returns: string };
      confirm_scan: {
        Args: { p_household: string; p_lines: Json; p_reason: string };
        Returns: number;
      };
      cook_recipe: {
        Args: { p_cook_id: string; p_household: string; p_lines: Json };
        Returns: number;
      };
      create_device_code: {
        Args: { p_household: string; p_name?: string };
        Returns: {
          code: string;
          device_id: string;
          expires_at: string;
        }[];
      };
      create_household: { Args: { p_display_name: string }; Returns: string };
      create_invite: { Args: { p_household: string }; Returns: string };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      device_heartbeat: { Args: Record<PropertyKey, never>; Returns: undefined };
      is_anonymous_caller: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_household_member: { Args: { hid: string }; Returns: boolean };
      is_household_owner: { Args: { hid: string }; Returns: boolean };
      is_household_person: { Args: { hid: string }; Returns: boolean };
      join_household: {
        Args: { p_code: string; p_display_name: string };
        Returns: string;
      };
      post_ledger: {
        Args: { p_entries: Json; p_household: string };
        Returns: undefined;
      };
      record_stock_change: {
        Args: {
          p_delta: number;
          p_entry_id: string;
          p_expiry?: string;
          p_item: string;
          p_reason: string;
          p_set_expiry?: boolean;
        };
        Returns: number;
      };
      remove_item: {
        Args: { p_entry_id: string; p_item: string; p_reason: string };
        Returns: undefined;
      };
      rename_item: { Args: { p_item: string; p_name: string }; Returns: string };
      revoke_device: { Args: { p_device: string }; Returns: undefined };
      sync_low_stock: { Args: { p_item: string }; Returns: undefined };
      undo_stock_take: { Args: { p_entry_id: string; p_item: string }; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
