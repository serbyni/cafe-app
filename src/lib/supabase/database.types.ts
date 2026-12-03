// GENERATED from the Supabase database — do not edit by hand.
// Regenerate after every migration: `npm run db:types` (see README → Data access layer).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      cafe_members: {
        Row: {
          cafe_id: string;
          created_at: string;
          role: string;
          user_id: string;
        };
        Insert: {
          cafe_id: string;
          created_at?: string;
          role: string;
          user_id: string;
        };
        Update: {
          cafe_id?: string;
          created_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cafe_members_cafe_id_fkey";
            columns: ["cafe_id"];
            isOneToOne: false;
            referencedRelation: "cafes";
            referencedColumns: ["id"];
          },
        ];
      };
      cafes: {
        Row: {
          address: string | null;
          agreed_at: string;
          city: string | null;
          contact_email: string | null;
          country_code: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          default_locale: string;
          dpa_version: string;
          facebook_url: string | null;
          id: string;
          instagram_url: string | null;
          latitude: number | null;
          longitude: number | null;
          name: string;
          phone: string | null;
          slug: string;
          status: string;
          terms_version: string;
          theme: Json;
          timezone: string;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          agreed_at: string;
          city?: string | null;
          contact_email?: string | null;
          country_code: string;
          created_at?: string;
          created_by?: string | null;
          currency: string;
          default_locale?: string;
          dpa_version: string;
          facebook_url?: string | null;
          id?: string;
          instagram_url?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          name: string;
          phone?: string | null;
          slug: string;
          status?: string;
          terms_version: string;
          theme?: Json;
          timezone: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          agreed_at?: string;
          city?: string | null;
          contact_email?: string | null;
          country_code?: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          default_locale?: string;
          dpa_version?: string;
          facebook_url?: string | null;
          id?: string;
          instagram_url?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          name?: string;
          phone?: string | null;
          slug?: string;
          status?: string;
          terms_version?: string;
          theme?: Json;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_approve_owner: { Args: { p_user_id: string }; Returns: undefined };
      admin_decline_owner: {
        Args: { p_reason: string; p_user_id: string };
        Returns: undefined;
      };
      admin_delete_business_type: { Args: { p_id: string }; Returns: undefined };
      admin_get_owner: {
        Args: { p_user_id: string };
        Returns: {
          business_name: string;
          business_type: string;
          city: string;
          country: string;
          country_code: string;
          created_at: string;
          decided_at: string;
          decided_by_email: string;
          email: string;
          email_confirmed: boolean;
          formatted_address: string;
          full_name: string;
          latitude: number;
          locale: string;
          location_source: string;
          longitude: number;
          phone: string;
          postal_code: string;
          region: string;
          rejection_reason: string;
          signup_provider: string;
          status: string;
          street: string;
          submitted_at: string;
          user_id: string;
        }[];
      };
      admin_get_cafe: {
        Args: { p_slug: string };
        Returns: {
          address: string;
          agreed_at: string;
          city: string;
          contact_email: string;
          country_code: string;
          created_at: string;
          currency: string;
          default_locale: string;
          dpa_version: string;
          facebook_url: string;
          id: string;
          instagram_url: string;
          latitude: number;
          longitude: number;
          members_count: number;
          name: string;
          owner_email: string;
          owner_name: string;
          owner_phone: string;
          owner_user_id: string;
          phone: string;
          slug: string;
          status: string;
          terms_version: string;
          theme: Json;
          timezone: string;
          updated_at: string;
        }[];
      };
      admin_list_business_types: {
        Args: never;
        Returns: {
          icon: string;
          id: string;
          is_active: boolean;
          name: Json;
          owners_count: number;
          slug: string;
          sort_order: number;
          updated_at: string;
        }[];
      };
      admin_list_cafes: {
        Args: never;
        Returns: {
          city: string;
          country_code: string;
          created_at: string;
          id: string;
          name: string;
          owner_email: string;
          owner_name: string;
          owner_user_id: string;
          slug: string;
          status: string;
        }[];
      };
      admin_list_owners: {
        Args: { p_status?: string };
        Returns: {
          business_name: string;
          business_type: string;
          city: string;
          country_code: string;
          created_at: string;
          decided_at: string;
          email: string;
          full_name: string;
          phone: string;
          signup_provider: string;
          status: string;
          submitted_at: string;
          user_id: string;
        }[];
      };
      admin_owner_stats: {
        Args: never;
        Returns: {
          approved: number;
          pending: number;
          rejected: number;
          total: number;
        }[];
      };
      admin_reorder_business_types: {
        Args: { p_ids: string[] };
        Returns: undefined;
      };
      admin_save_business_type: {
        Args: {
          p_icon: string;
          p_id: string;
          p_is_active: boolean;
          p_name: Json;
          p_slug: string;
        };
        Returns: string;
      };
      check_slug: { Args: { p_slug: string }; Returns: Json };
      complete_owner_profile: {
        Args: {
          p_business_name: string;
          p_business_type: string;
          p_full_name: string;
          p_locale: string;
          p_location: Json;
          p_phone: string;
          p_terms_version: string;
        };
        Returns: string;
      };
      email_claim_deliveries: {
        Args: { p_lease_seconds?: number; p_limit?: number };
        Returns: {
          attempts: number;
          business_address: string;
          business_name: string;
          cafe_name: string;
          cafe_slug: string;
          decided_at: string;
          delivery_id: string;
          event_at: string;
          locale: string;
          reason: string;
          recipient_email: string;
          recipient_name: string;
          submitted_at: string;
          template: string;
        }[];
      };
      email_complete_delivery: {
        Args: {
          p_delivery_id: string;
          p_error?: string;
          p_provider_message_id?: string;
        };
        Returns: undefined;
      };
      get_my_onboarding: { Args: never; Returns: Json };
      get_public_menu: { Args: { p_slug: string }; Returns: Json };
      get_public_ordering: { Args: { p_slug: string }; Returns: Json };
      get_public_order: { Args: { p_slug: string; p_token: string }; Returns: Json };
      place_order: {
        Args: {
          p_customer_email?: string | null;
          p_customer_name: string;
          p_items: Json;
          p_locale: string;
          p_note: string;
          p_slug: string;
          p_table_code: string | null;
          p_table_id?: string | null;
          p_lat?: number | null;
          p_lng?: number | null;
          p_accuracy?: number | null;
          p_promo_code?: string | null;
          p_customer_token?: string | null;
          p_voucher_id?: string | null;
        };
        Returns: Json;
      };
      get_public_tables: { Args: { p_slug: string }; Returns: Json };
      call_waiter: {
        Args: { p_note?: string; p_reason: string; p_slug: string; p_token: string };
        Returns: Json;
      };
      get_public_waiter_call: { Args: { p_slug: string; p_token: string }; Returns: Json };
      move_order_table: {
        Args: {
          p_slug: string;
          p_token: string;
          p_table_id: string;
          p_lat?: number | null;
          p_lng?: number | null;
          p_accuracy?: number | null;
        };
        Returns: Json;
      };
      save_my_push_subscription: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string; p_slug: string };
        Returns: undefined;
      };
      delete_my_push_subscription: { Args: { p_endpoint: string }; Returns: undefined };
      save_order_push_subscription: {
        Args: {
          p_auth: string;
          p_endpoint: string;
          p_p256dh: string;
          p_slug: string;
          p_token: string;
        };
        Returns: undefined;
      };
      push_new_order_targets: { Args: { p_slug: string; p_token: string }; Returns: Json };
      push_order_update_targets: { Args: { p_order_id: string }; Returns: Json };
      push_drop_subscription: { Args: { p_endpoint: string; p_gone: boolean }; Returns: undefined };
      receipt_order: { Args: { p_order_id: string }; Returns: Json };
      get_public_table: {
        Args: { p_code: string; p_slug: string };
        Returns: { label: string }[];
      };
      get_public_cafe: {
        Args: { p_slug: string };
        Returns: {
          address: string;
          city: string;
          contact_email: string;
          country_code: string;
          currency: string;
          default_locale: string;
          facebook_url: string;
          instagram_url: string;
          latitude: number;
          locales: string[];
          longitude: number;
          name: string;
          phone: string;
          slug: string;
          status: string;
          theme: Json;
          website: Json;
          opening_hours: Json | null;
        }[];
      };
      get_my_owner: {
        Args: never;
        Returns: {
          cafe_slug: string;
          status: string;
        }[];
      };
      get_my_owner_status: { Args: never; Returns: string };
      get_my_profile: {
        Args: never;
        Returns: {
          email: string;
          full_name: string;
          phone: string;
        }[];
      };
      grant_platform_admin: { Args: { p_user_id: string }; Returns: undefined };
      is_cafe_member: { Args: { p_cafe_id: string }; Returns: boolean };
      is_platform_admin: { Args: never; Returns: boolean };
      list_business_types: {
        Args: never;
        Returns: {
          icon: string;
          name: Json;
          slug: string;
        }[];
      };
      mark_my_notifications_read: {
        Args: { p_ids?: string[] };
        Returns: undefined;
      };
      my_notifications: {
        Args: { p_limit?: number };
        Returns: {
          created_at: string;
          data: Json;
          id: string;
          read_at: string;
          type: string;
        }[];
      };
      my_unread_notification_count: { Args: never; Returns: number };
      provision_cafe: {
        Args: {
          p_address: string;
          p_city: string;
          p_country_code: string;
          p_currency: string;
          p_dpa_version: string;
          p_email: string;
          p_facebook?: string;
          p_instagram?: string;
          p_locale: string;
          p_name: string;
          p_phone: string;
          p_slug: string;
          p_terms_version: string;
          p_theme: Json;
          p_timezone: string;
        };
        Returns: string;
      };
      reserve_slug: { Args: { p_slug: string }; Returns: Json };
      save_onboarding: {
        Args: { p_data: Json; p_step: number };
        Returns: undefined;
      };
      update_my_cafe: {
        Args: {
          p_address: string;
          p_city: string;
          p_country_code: string;
          p_currency: string;
          p_email: string;
          p_facebook?: string;
          p_instagram?: string;
          p_locale: string;
          p_name: string;
          p_phone: string;
          p_seed: string;
          p_slug: string;
          p_timezone: string;
        };
        Returns: undefined;
      };
      update_my_profile: {
        Args: { p_full_name: string; p_phone: string };
        Returns: undefined;
      };
      check_promo_code: {
        Args: {
          p_code: string;
          p_items: Json;
          p_slug: string;
          p_token?: string;
        };
        Returns: Json;
      };
      verify_customer_code: {
        Args: { p_code: string; p_email: string; p_slug: string };
        Returns: Json;
      };
      get_customer_me: {
        Args: { p_slug: string; p_token: string };
        Returns: Json;
      };
      customer_sign_out: { Args: { p_token: string }; Returns: undefined };
      get_public_marketing: { Args: { p_slug: string }; Returns: Json };
      get_my_rewards: {
        Args: { p_slug: string; p_token: string };
        Returns: Json;
      };
      redeem_reward: {
        Args: { p_reward: string; p_slug: string; p_token: string };
        Returns: string;
      };
      leave_cafe_program: {
        Args: { p_slug: string; p_token: string };
        Returns: undefined;
      };
      check_voucher: {
        Args: {
          p_items: Json;
          p_slug: string;
          p_token: string;
          p_voucher: string;
        };
        Returns: Json;
      };
      get_public_occasion: { Args: { p_slug: string }; Returns: Json };
      get_wheel: {
        Args: { p_order_token?: string; p_slug: string; p_token: string };
        Returns: Json;
      };
      spin_wheel: {
        Args: {
          p_order_token?: string;
          p_slug: string;
          p_source: string;
          p_token: string;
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
};

type PublicSchema = Database["public"];
export type DbFunctions = PublicSchema["Functions"];
export type DbFunctionName = keyof DbFunctions;
export type DbArgs<F extends DbFunctionName> = DbFunctions[F]["Args"];
export type DbReturns<F extends DbFunctionName> = DbFunctions[F]["Returns"];
