export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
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
      artwork_translations: {
        Row: {
          alt: string;
          artist_note: string;
          artwork_id: string;
          category: string;
          description: string;
          inspiration: string;
          locale: Database["public"]["Enums"]["locale"];
          medium: string;
          slug: string;
          story: string;
          title: string;
          tools: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: string;
          artist_note?: string;
          artwork_id: string;
          category?: string;
          description?: string;
          inspiration?: string;
          locale: Database["public"]["Enums"]["locale"];
          medium?: string;
          slug: string;
          story?: string;
          title?: string;
          tools?: string;
        };
        Update: {
          alt?: string;
          artist_note?: string;
          artwork_id?: string;
          category?: string;
          description?: string;
          inspiration?: string;
          locale?: Database["public"]["Enums"]["locale"];
          medium?: string;
          slug?: string;
          story?: string;
          title?: string;
          tools?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artwork_translations_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
        ];
      };
      artworks: {
        Row: {
          collection_id: string | null;
          created_at: string;
          dimensions: string | null;
          downloads_enabled: boolean;
          id: string;
          plate_no: number;
          published_at: string | null;
          ratio: Database["public"]["Enums"]["ratio"];
          room: Database["public"]["Enums"]["room"];
          show_artist_note: boolean;
          show_inspiration: boolean;
          show_process: boolean;
          sort: number;
          status: Database["public"]["Enums"]["publish_status"];
          updated_at: string;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          collection_id?: string | null;
          created_at?: string;
          dimensions?: string | null;
          downloads_enabled?: boolean;
          id?: string;
          plate_no?: number;
          published_at?: string | null;
          ratio?: Database["public"]["Enums"]["ratio"];
          room: Database["public"]["Enums"]["room"];
          show_artist_note?: boolean;
          show_inspiration?: boolean;
          show_process?: boolean;
          sort?: number;
          status?: Database["public"]["Enums"]["publish_status"];
          updated_at?: string;
          year?: number | null;
        };
        Update: {
          collection_id?: string | null;
          created_at?: string;
          dimensions?: string | null;
          downloads_enabled?: boolean;
          id?: string;
          plate_no?: number;
          published_at?: string | null;
          ratio?: Database["public"]["Enums"]["ratio"];
          room?: Database["public"]["Enums"]["room"];
          show_artist_note?: boolean;
          show_inspiration?: boolean;
          show_process?: boolean;
          sort?: number;
          status?: Database["public"]["Enums"]["publish_status"];
          updated_at?: string;
          year?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "artworks_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
        ];
      };
      collection_translations: {
        Row: {
          collection_id: string;
          description: string;
          locale: Database["public"]["Enums"]["locale"];
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          collection_id: string;
          description?: string;
          locale: Database["public"]["Enums"]["locale"];
          name?: string;
          slug: string;
        };
        Update: {
          collection_id?: string;
          description?: string;
          locale?: Database["public"]["Enums"]["locale"];
          name?: string;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collection_translations_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
        ];
      };
      collections: {
        Row: {
          cover_artwork_id: string | null;
          created_at: string;
          display_order: number;
          id: string;
          published: boolean;
          room: Database["public"]["Enums"]["room"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cover_artwork_id?: string | null;
          created_at?: string;
          display_order?: number;
          id?: string;
          published?: boolean;
          room: Database["public"]["Enums"]["room"];
          updated_at?: string;
        };
        Update: {
          cover_artwork_id?: string | null;
          created_at?: string;
          display_order?: number;
          id?: string;
          published?: boolean;
          room?: Database["public"]["Enums"]["room"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collections_cover_artwork_id_fkey";
            columns: ["cover_artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
        ];
      };
      downloads: {
        Row: {
          artwork_id: string;
          enabled: boolean;
          kind: Database["public"]["Enums"]["download_kind"];
          path: string;
        };
        ComputedFields: never;
        Insert: {
          artwork_id: string;
          enabled?: boolean;
          kind: Database["public"]["Enums"]["download_kind"];
          path: string;
        };
        Update: {
          artwork_id?: string;
          enabled?: boolean;
          kind?: Database["public"]["Enums"]["download_kind"];
          path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "downloads_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: {
          artwork_id: string | null;
          collection_id: string | null;
          created_at: string;
          day: string | null;
          download_kind: Database["public"]["Enums"]["download_kind"] | null;
          id: number;
          kind: Database["public"]["Enums"]["event_kind"];
          session_hash: string;
          sketch_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          artwork_id?: string | null;
          collection_id?: string | null;
          created_at?: string;
          day?: never;
          download_kind?: Database["public"]["Enums"]["download_kind"] | null;
          id?: never;
          kind: Database["public"]["Enums"]["event_kind"];
          session_hash: string;
          sketch_id?: string | null;
        };
        Update: {
          artwork_id?: string | null;
          collection_id?: string | null;
          created_at?: string;
          day?: never;
          download_kind?: Database["public"]["Enums"]["download_kind"] | null;
          id?: never;
          kind?: Database["public"]["Enums"]["event_kind"];
          session_hash?: string;
          sketch_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "events_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_sketch_id_fkey";
            columns: ["sketch_id"];
            isOneToOne: false;
            referencedRelation: "sketches";
            referencedColumns: ["id"];
          },
        ];
      };
      image_translations: {
        Row: {
          alt: string;
          caption: string;
          image_id: string;
          locale: Database["public"]["Enums"]["locale"];
        };
        ComputedFields: never;
        Insert: {
          alt?: string;
          caption?: string;
          image_id: string;
          locale: Database["public"]["Enums"]["locale"];
        };
        Update: {
          alt?: string;
          caption?: string;
          image_id?: string;
          locale?: Database["public"]["Enums"]["locale"];
        };
        Relationships: [
          {
            foreignKeyName: "image_translations_image_id_fkey";
            columns: ["image_id"];
            isOneToOne: false;
            referencedRelation: "images";
            referencedColumns: ["id"];
          },
        ];
      };
      images: {
        Row: {
          artwork_id: string | null;
          created_at: string;
          height: number | null;
          id: string;
          kind: Database["public"]["Enums"]["image_kind"];
          original_path: string | null;
          sketch_id: string | null;
          sort: number;
          variants: NonNullable<Json>;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          artwork_id?: string | null;
          created_at?: string;
          height?: number | null;
          id?: string;
          kind: Database["public"]["Enums"]["image_kind"];
          original_path?: string | null;
          sketch_id?: string | null;
          sort?: number;
          variants?: NonNullable<Json>;
          width?: number | null;
        };
        Update: {
          artwork_id?: string | null;
          created_at?: string;
          height?: number | null;
          id?: string;
          kind?: Database["public"]["Enums"]["image_kind"];
          original_path?: string | null;
          sketch_id?: string | null;
          sort?: number;
          variants?: NonNullable<Json>;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "images_artwork_id_fkey";
            columns: ["artwork_id"];
            isOneToOne: false;
            referencedRelation: "artworks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "images_sketch_id_fkey";
            columns: ["sketch_id"];
            isOneToOne: false;
            referencedRelation: "sketches";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          ip_hash: string | null;
          locale: Database["public"]["Enums"]["locale"];
          message: string;
          name: string;
          project_type: string;
          read_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          ip_hash?: string | null;
          locale?: Database["public"]["Enums"]["locale"];
          message: string;
          name: string;
          project_type?: string;
          read_at?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          ip_hash?: string | null;
          locale?: Database["public"]["Enums"]["locale"];
          message?: string;
          name?: string;
          project_type?: string;
          read_at?: string | null;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          artist_name: string;
          created_at: string;
          default_locale: Database["public"]["Enums"]["locale"];
          email: string | null;
          id: boolean;
          instagram: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          artist_name: string;
          created_at?: string;
          default_locale?: Database["public"]["Enums"]["locale"];
          email?: string | null;
          id?: boolean;
          instagram?: string | null;
          updated_at?: string;
        };
        Update: {
          artist_name?: string;
          created_at?: string;
          default_locale?: Database["public"]["Enums"]["locale"];
          email?: string | null;
          id?: boolean;
          instagram?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      settings_translations: {
        Row: {
          about_approach: string;
          about_artist: string;
          about_headline: string;
          about_obsessions: string[];
          available_for: string;
          contact_email: string;
          intro: string;
          locale: Database["public"]["Enums"]["locale"];
          site_description: string;
          site_title: string;
          tagline: string;
        };
        ComputedFields: never;
        Insert: {
          about_approach?: string;
          about_artist?: string;
          about_headline?: string;
          about_obsessions?: string[];
          available_for?: string;
          contact_email?: string;
          intro?: string;
          locale: Database["public"]["Enums"]["locale"];
          site_description?: string;
          site_title?: string;
          tagline?: string;
        };
        Update: {
          about_approach?: string;
          about_artist?: string;
          about_headline?: string;
          about_obsessions?: string[];
          available_for?: string;
          contact_email?: string;
          intro?: string;
          locale?: Database["public"]["Enums"]["locale"];
          site_description?: string;
          site_title?: string;
          tagline?: string;
        };
        Relationships: [];
      };
      sketch_translations: {
        Row: {
          alt: string;
          caption: string;
          locale: Database["public"]["Enums"]["locale"];
          sketch_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: string;
          caption?: string;
          locale: Database["public"]["Enums"]["locale"];
          sketch_id: string;
        };
        Update: {
          alt?: string;
          caption?: string;
          locale?: Database["public"]["Enums"]["locale"];
          sketch_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sketch_translations_sketch_id_fkey";
            columns: ["sketch_id"];
            isOneToOne: false;
            referencedRelation: "sketches";
            referencedColumns: ["id"];
          },
        ];
      };
      sketches: {
        Row: {
          created_at: string;
          id: string;
          published: boolean;
          ratio: Database["public"]["Enums"]["ratio"];
          room: Database["public"]["Enums"]["room"];
          sort: number;
          tape: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          published?: boolean;
          ratio?: Database["public"]["Enums"]["ratio"];
          room: Database["public"]["Enums"]["room"];
          sort?: number;
          tape?: boolean;
        };
        Update: {
          created_at?: string;
          id?: string;
          published?: boolean;
          ratio?: Database["public"]["Enums"]["ratio"];
          room?: Database["public"]["Enums"]["room"];
          sort?: number;
          tape?: boolean;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      analytics_artwork_totals: {
        Args: { p_since?: string };
        Returns: {
          artwork_id: string;
          downloads: number;
          views: number;
        }[];
      };
      analytics_daily: {
        Args: { p_since?: string };
        Returns: {
          day: string;
          downloads: number;
          views: number;
        }[];
      };
      record_event: {
        Args: {
          p_artwork_id: string;
          p_download_kind?: Database["public"]["Enums"]["download_kind"];
          p_kind: Database["public"]["Enums"]["event_kind"];
          p_session_hash: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      download_kind: "phone" | "desktop" | "print";
      event_kind: "view" | "download";
      image_kind: "main" | "process" | "detail" | "sketch";
      locale: "en" | "es";
      publish_status: "draft" | "published";
      ratio: "3/4" | "1/1" | "4/3" | "2/3";
      room:
        | "petrol"
        | "mustard"
        | "burnt-orange"
        | "sage"
        | "dusty-sky"
        | "plum"
        | "deep-moss";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      download_kind: ["phone", "desktop", "print"],
      event_kind: ["view", "download"],
      image_kind: ["main", "process", "detail", "sketch"],
      locale: ["en", "es"],
      publish_status: ["draft", "published"],
      ratio: ["3/4", "1/1", "4/3", "2/3"],
      room: [
        "petrol",
        "mustard",
        "burnt-orange",
        "sage",
        "dusty-sky",
        "plum",
        "deep-moss",
      ],
    },
  },
} as const;
