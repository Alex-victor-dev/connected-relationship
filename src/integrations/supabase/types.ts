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
      activity_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string
          entity_type: string
          id: string
          relationship_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id: string
          entity_type: string
          id?: string
          relationship_id: string
          visibility?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string
          entity_type?: string
          id?: string
          relationship_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          relationship_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          relationship_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          relationship_id?: string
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
            foreignKeyName: "comments_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      complaints: {
        Row: {
          area_id: string | null
          author_id: string
          created_at: string
          description: string
          id: string
          priority: string
          relationship_id: string
          status: string
          suggested_action: string | null
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          author_id: string
          created_at?: string
          description?: string
          id?: string
          priority?: string
          relationship_id: string
          status?: string
          suggested_action?: string | null
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          area_id?: string | null
          author_id?: string
          created_at?: string
          description?: string
          id?: string
          priority?: string
          relationship_id?: string
          status?: string
          suggested_action?: string | null
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaints_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "relationship_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_avatars: {
        Row: {
          accessory: string
          hair: string
          hair_color: string
          outfit: string
          outfit_color: string
          owner_id: string
          relationship_id: string
          skin: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accessory?: string
          hair?: string
          hair_color?: string
          outfit?: string
          outfit_color?: string
          owner_id: string
          relationship_id: string
          skin?: string
          updated_at?: string
        }
        Update: {
          accessory?: string
          hair?: string
          hair_color?: string
          outfit?: string
          outfit_color?: string
          owner_id?: string
          relationship_id?: string
          skin?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_avatars_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_avatars_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_decor_layout: {
        Row: {
          item_key: string
          relationship_id: string
          updated_at: string
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          item_key: string
          relationship_id: string
          updated_at?: string
          x: number
          y: number
        }
        Update: {
          item_key?: string
          relationship_id?: string
          updated_at?: string
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "couple_decor_layout_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_fridge_notes: {
        Row: {
          author_id: string
          body: string
          color: string
          created_at: string
          id: string
          magnet: string
          relationship_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          color?: string
          created_at?: string
          id?: string
          magnet?: string
          relationship_id: string
        }
        Update: {
          author_id?: string
          body?: string
          color?: string
          created_at?: string
          id?: string
          magnet?: string
          relationship_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_fridge_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_fridge_notes_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_furniture_upgrades: {
        Row: {
          cost: number
          created_at: string
          instance_id: string
          level: number
          relationship_id: string
          upgraded_by: string
        }
        ComputedFields: never
        Insert: {
          cost: number
          created_at?: string
          instance_id: string
          level: number
          relationship_id: string
          upgraded_by: string
        }
        Update: {
          cost?: number
          created_at?: string
          instance_id?: string
          level?: number
          relationship_id?: string
          upgraded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_furniture_upgrades_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_memories: {
        Row: {
          author_id: string
          category: string
          created_at: string
          description: string
          id: string
          journey_id: string | null
          location: string
          memory_date: string
          relationship_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          journey_id?: string | null
          location?: string
          memory_date: string
          relationship_id: string
          title: string
        }
        Update: {
          author_id?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          journey_id?: string | null
          location?: string
          memory_date?: string
          relationship_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_memories_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_memories_journey_id_fkey"
            columns: ["journey_id"]
            isOneToOne: false
            referencedRelation: "mystery_journeys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_memories_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_memory_media: {
        Row: {
          caption: string
          created_at: string
          created_by: string
          id: string
          is_cover: boolean
          media_type: string
          memory_id: string
          path: string
          position: number
          relationship_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          created_by: string
          id?: string
          is_cover?: boolean
          media_type?: string
          memory_id: string
          path: string
          position?: number
          relationship_id: string
        }
        Update: {
          caption?: string
          created_at?: string
          created_by?: string
          id?: string
          is_cover?: boolean
          media_type?: string
          memory_id?: string
          path?: string
          position?: number
          relationship_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_memory_media_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_memory_media_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "couple_memories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_memory_media_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_mission_claims: {
        Row: {
          claimed_by: string
          coins: number
          created_at: string
          id: string
          mission_key: string
          period: string
          relationship_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_by: string
          coins: number
          created_at?: string
          id?: string
          mission_key: string
          period: string
          relationship_id: string
        }
        Update: {
          claimed_by?: string
          coins?: number
          created_at?: string
          id?: string
          mission_key?: string
          period?: string
          relationship_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_mission_claims_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_purchases: {
        Row: {
          confirmed_at: string | null
          confirmed_by: string | null
          cost: number
          created_at: string
          id: string
          item_key: string
          proposed_by: string
          relationship_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          cost: number
          created_at?: string
          id?: string
          item_key: string
          proposed_by: string
          relationship_id: string
          status?: string
        }
        Update: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          cost?: number
          created_at?: string
          id?: string
          item_key?: string
          proposed_by?: string
          relationship_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_purchases_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_resales: {
        Row: {
          answered_at: string | null
          answered_by: string | null
          created_at: string
          id: string
          item_key: string
          proposed_by: string
          purchase_id: string
          refund: number
          relationship_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          answered_by?: string | null
          created_at?: string
          id?: string
          item_key: string
          proposed_by: string
          purchase_id: string
          refund: number
          relationship_id: string
          status?: string
        }
        Update: {
          answered_at?: string | null
          answered_by?: string | null
          created_at?: string
          id?: string
          item_key?: string
          proposed_by?: string
          purchase_id?: string
          refund?: number
          relationship_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_resales_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "couple_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_resales_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_room_events: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          relationship_id: string
          responded_at: string | null
          response: string | null
          sender_id: string
          spot: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind: string
          relationship_id: string
          responded_at?: string | null
          response?: string | null
          sender_id: string
          spot?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          relationship_id?: string
          responded_at?: string | null
          response?: string | null
          sender_id?: string
          spot?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "couple_room_events_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_room_events_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_room_finishes: {
        Row: {
          finishes: NonNullable<Json>
          relationship_id: string
          scene: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          finishes?: NonNullable<Json>
          relationship_id: string
          scene: string
          updated_at?: string
          updated_by?: string
        }
        Update: {
          finishes?: NonNullable<Json>
          relationship_id?: string
          scene?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_room_finishes_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_room_layout_3d: {
        Row: {
          positions: NonNullable<Json>
          relationship_id: string
          scene: string
          updated_at: string
          updated_by: string
          version: number
        }
        ComputedFields: never
        Insert: {
          positions?: NonNullable<Json>
          relationship_id: string
          scene: string
          updated_at?: string
          updated_by: string
          version?: number
        }
        Update: {
          positions?: NonNullable<Json>
          relationship_id?: string
          scene?: string
          updated_at?: string
          updated_by?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "couple_room_layout_3d_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_room_state: {
        Row: {
          owner_id: string
          relationship_id: string
          spot: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          owner_id: string
          relationship_id: string
          spot?: string
          updated_at?: string
        }
        Update: {
          owner_id?: string
          relationship_id?: string
          spot?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_room_state_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_room_state_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations: {
        Row: {
          area_id: string
          created_at: string
          evaluator_id: string
          id: string
          notes: string | null
          relationship_id: string
          score: number
        }
        ComputedFields: never
        Insert: {
          area_id: string
          created_at?: string
          evaluator_id: string
          id?: string
          notes?: string | null
          relationship_id: string
          score: number
        }
        Update: {
          area_id?: string
          created_at?: string
          evaluator_id?: string
          id?: string
          notes?: string | null
          relationship_id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "relationship_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_evaluator_id_fkey"
            columns: ["evaluator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      improvement_action_members: {
        Row: {
          action_id: string
          responsibility: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_id: string
          responsibility?: string
          user_id: string
        }
        Update: {
          action_id?: string
          responsibility?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "improvement_action_members_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: false
            referencedRelation: "improvement_actions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "improvement_action_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      improvement_actions: {
        Row: {
          area_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          description: string
          due_date: string | null
          id: string
          problem: string
          relationship_id: string
          result: string | null
          source_id: string | null
          source_type: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          description?: string
          due_date?: string | null
          id?: string
          problem?: string
          relationship_id: string
          result?: string | null
          source_id?: string | null
          source_type?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          area_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          description?: string
          due_date?: string | null
          id?: string
          problem?: string
          relationship_id?: string
          result?: string | null
          source_id?: string | null
          source_type?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "improvement_actions_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "relationship_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "improvement_actions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "improvement_actions_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_boxes: {
        Row: {
          box: number
          game_id: string
          suggestion_id: string
        }
        ComputedFields: never
        Insert: {
          box: number
          game_id: string
          suggestion_id: string
        }
        Update: {
          box?: number
          game_id?: string
          suggestion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mystery_boxes_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "mystery_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_boxes_suggestion_id_fkey"
            columns: ["suggestion_id"]
            isOneToOne: true
            referencedRelation: "mystery_suggestions"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_games: {
        Row: {
          chosen_box: number | null
          created_at: string
          emoji: string
          id: string
          organizer_id: string
          partner_id: string
          question: string
          relationship_id: string
          revealed_name: string | null
          status: string
          target: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chosen_box?: number | null
          created_at?: string
          emoji?: string
          id?: string
          organizer_id: string
          partner_id: string
          question: string
          relationship_id: string
          revealed_name?: string | null
          status?: string
          target: number
          updated_at?: string
        }
        Update: {
          chosen_box?: number | null
          created_at?: string
          emoji?: string
          id?: string
          organizer_id?: string
          partner_id?: string
          question?: string
          relationship_id?: string
          revealed_name?: string | null
          status?: string
          target?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mystery_games_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_games_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_games_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_journey_step_attachments: {
        Row: {
          created_at: string
          id: string
          journey_id: string
          media_type: string
          path: string
          position: number
          step_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          journey_id: string
          media_type?: string
          path: string
          position?: number
          step_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          journey_id?: string
          media_type?: string
          path?: string
          position?: number
          step_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mystery_journey_step_attachments_journey_id_fkey"
            columns: ["journey_id"]
            isOneToOne: false
            referencedRelation: "mystery_journeys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_journey_step_attachments_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "mystery_journey_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_journey_step_hints: {
        Row: {
          body: string
          created_at: string
          id: string
          journey_id: string
          position: number
          revealed_at: string | null
          step_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          journey_id: string
          position?: number
          revealed_at?: string | null
          step_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          journey_id?: string
          position?: number
          revealed_at?: string | null
          step_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mystery_journey_step_hints_journey_id_fkey"
            columns: ["journey_id"]
            isOneToOne: false
            referencedRelation: "mystery_journeys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_journey_step_hints_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "mystery_journey_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_journey_step_submissions: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          journey_id: string
          media_type: string
          path: string | null
          status: string
          step_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body?: string
          created_at?: string
          id?: string
          journey_id: string
          media_type?: string
          path?: string | null
          status?: string
          step_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          journey_id?: string
          media_type?: string
          path?: string | null
          status?: string
          step_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mystery_journey_step_submissions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_journey_step_submissions_journey_id_fkey"
            columns: ["journey_id"]
            isOneToOne: false
            referencedRelation: "mystery_journeys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_journey_step_submissions_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "mystery_journey_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_journey_steps: {
        Row: {
          completed_at: string | null
          completion_message: string
          completion_type: string
          created_at: string
          decline_note: string
          depends_on_step_id: string | null
          id: string
          instruction: string
          journey_id: string
          position: number
          release_type: string
          released_at: string | null
          requires_approval: boolean
          revealed_at: string | null
          scheduled_for: string | null
          show_countdown: boolean
          started_at: string | null
          status: string
          submitted_at: string | null
          title: string
          updated_at: string
          mj_step_doc: Json | null
        }
        ComputedFields: "mj_step_doc"
        Insert: {
          completed_at?: string | null
          completion_message?: string
          completion_type?: string
          created_at?: string
          decline_note?: string
          depends_on_step_id?: string | null
          id?: string
          instruction: string
          journey_id: string
          position: number
          release_type?: string
          released_at?: string | null
          requires_approval?: boolean
          revealed_at?: string | null
          scheduled_for?: string | null
          show_countdown?: boolean
          started_at?: string | null
          status?: string
          submitted_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          completion_message?: string
          completion_type?: string
          created_at?: string
          decline_note?: string
          depends_on_step_id?: string | null
          id?: string
          instruction?: string
          journey_id?: string
          position?: number
          release_type?: string
          released_at?: string | null
          requires_approval?: boolean
          revealed_at?: string | null
          scheduled_for?: string | null
          show_countdown?: boolean
          started_at?: string | null
          status?: string
          submitted_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mystery_journey_steps_depends_on_step_id_fkey"
            columns: ["depends_on_step_id"]
            isOneToOne: false
            referencedRelation: "mystery_journey_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_journey_steps_journey_id_fkey"
            columns: ["journey_id"]
            isOneToOne: false
            referencedRelation: "mystery_journeys"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_journeys: {
        Row: {
          celebration_message: string
          celebration_title: string
          created_at: string
          id: string
          objective_type: string
          organizer_id: string
          partner_id: string
          relationship_id: string
          revealed_at: string | null
          status: string
          title_secret: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          celebration_message?: string
          celebration_title?: string
          created_at?: string
          id?: string
          objective_type?: string
          organizer_id: string
          partner_id: string
          relationship_id: string
          revealed_at?: string | null
          status?: string
          title_secret: string
          updated_at?: string
        }
        Update: {
          celebration_message?: string
          celebration_title?: string
          created_at?: string
          id?: string
          objective_type?: string
          organizer_id?: string
          partner_id?: string
          relationship_id?: string
          revealed_at?: string | null
          status?: string
          title_secret?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mystery_journeys_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_journeys_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_journeys_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_suggestions: {
        Row: {
          author_id: string
          created_at: string
          game_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          game_id: string
          id?: string
          name: string
        }
        Update: {
          author_id?: string
          created_at?: string
          game_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "mystery_suggestions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mystery_suggestions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "mystery_games"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          read_at: string | null
          recipient_id: string
          relationship_id: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          read_at?: string | null
          recipient_id: string
          relationship_id?: string | null
          title: string
          type: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          read_at?: string | null
          recipient_id?: string
          relationship_id?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id: string
          name?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      regression_alerts: {
        Row: {
          area_id: string
          created_at: string
          evaluation_id: string
          evaluator_id: string
          id: string
          new_score: number
          previous_score: number
          relationship_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          created_at?: string
          evaluation_id: string
          evaluator_id: string
          id?: string
          new_score: number
          previous_score: number
          relationship_id: string
          status?: string
        }
        Update: {
          area_id?: string
          created_at?: string
          evaluation_id?: string
          evaluator_id?: string
          id?: string
          new_score?: number
          previous_score?: number
          relationship_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "regression_alerts_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "relationship_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regression_alerts_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regression_alerts_evaluator_id_fkey"
            columns: ["evaluator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regression_alerts_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      relationship_areas: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          position: number
          relationship_id: string
          target_level: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          position?: number
          relationship_id: string
          target_level?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          position?: number
          relationship_id?: string
          target_level?: number
        }
        Relationships: [
          {
            foreignKeyName: "relationship_areas_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      relationship_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          expires_at: string
          id: string
          invited_by: string
          relationship_id: string
          status: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          expires_at: string
          id?: string
          invited_by: string
          relationship_id: string
          status?: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string
          relationship_id?: string
          status?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "relationship_invites_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_invites_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      relationship_members: {
        Row: {
          id: string
          joined_at: string
          left_at: string | null
          relationship_id: string
          role: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          joined_at?: string
          left_at?: string | null
          relationship_id: string
          role?: string
          status?: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          left_at?: string | null
          relationship_id?: string
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "relationship_members_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      relationship_stage_requests: {
        Row: {
          answered_at: string | null
          answered_by: string | null
          created_at: string
          event_date: string
          id: string
          journey_id: string | null
          relationship_id: string
          requested_by: string
          status: string
          target_stage: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          answered_by?: string | null
          created_at?: string
          event_date: string
          id?: string
          journey_id?: string | null
          relationship_id: string
          requested_by: string
          status?: string
          target_stage: string
        }
        Update: {
          answered_at?: string | null
          answered_by?: string | null
          created_at?: string
          event_date?: string
          id?: string
          journey_id?: string | null
          relationship_id?: string
          requested_by?: string
          status?: string
          target_stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "relationship_stage_requests_answered_by_fkey"
            columns: ["answered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_stage_requests_journey_id_fkey"
            columns: ["journey_id"]
            isOneToOne: false
            referencedRelation: "mystery_journeys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_stage_requests_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_stage_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      relationships: {
        Row: {
          created_at: string
          created_by: string
          ended_at: string | null
          ended_by: string | null
          id: string
          name: string | null
          share_individual_scores: boolean
          stage: string
          stage_changed_at: string | null
          status: string
          subscription_plan: string
          subscription_started_at: string | null
          subscription_valid_until: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          ended_at?: string | null
          ended_by?: string | null
          id?: string
          name?: string | null
          share_individual_scores?: boolean
          stage?: string
          stage_changed_at?: string | null
          status?: string
          subscription_plan?: string
          subscription_started_at?: string | null
          subscription_valid_until?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          ended_at?: string | null
          ended_by?: string | null
          id?: string
          name?: string | null
          share_individual_scores?: boolean
          stage?: string
          stage_changed_at?: string | null
          status?: string
          subscription_plan?: string
          subscription_started_at?: string | null
          subscription_valid_until?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "relationships_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestion_approvals: {
        Row: {
          created_at: string
          suggestion_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          suggestion_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          suggestion_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestion_approvals_suggestion_id_fkey"
            columns: ["suggestion_id"]
            isOneToOne: false
            referencedRelation: "suggestions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestion_approvals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestions: {
        Row: {
          area_id: string | null
          author_id: string
          created_at: string
          description: string
          expected_benefit: string | null
          id: string
          relationship_id: string
          source_complaint_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          author_id: string
          created_at?: string
          description?: string
          expected_benefit?: string | null
          id?: string
          relationship_id: string
          source_complaint_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          area_id?: string | null
          author_id?: string
          created_at?: string
          description?: string
          expected_benefit?: string | null
          id?: string
          relationship_id?: string
          source_complaint_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestions_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "relationship_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestions_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestions_source_complaint_id_fkey"
            columns: ["source_complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      surprise_exchanges: {
        Row: {
          completed: number[]
          created_at: string
          current_slot: number | null
          guest_id: string
          guest_opened: boolean
          guest_ready: boolean
          guest_sent: boolean
          host_id: string
          host_opened: boolean
          host_ready: boolean
          host_sent: boolean
          id: string
          phase: string
          proposed_by: string | null
          relationship_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed?: number[]
          created_at?: string
          current_slot?: number | null
          guest_id: string
          guest_opened?: boolean
          guest_ready?: boolean
          guest_sent?: boolean
          host_id: string
          host_opened?: boolean
          host_ready?: boolean
          host_sent?: boolean
          id?: string
          phase?: string
          proposed_by?: string | null
          relationship_id: string
          updated_at?: string
        }
        Update: {
          completed?: number[]
          created_at?: string
          current_slot?: number | null
          guest_id?: string
          guest_opened?: boolean
          guest_ready?: boolean
          guest_sent?: boolean
          host_id?: string
          host_opened?: boolean
          host_ready?: boolean
          host_sent?: boolean
          id?: string
          phase?: string
          proposed_by?: string | null
          relationship_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "surprise_exchanges_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surprise_exchanges_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surprise_exchanges_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      surprise_gifts: {
        Row: {
          message: string
          name: string
          owner_id: string
          photo_path: string | null
          reaction: string
          relationship_id: string
          slot: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          message?: string
          name?: string
          owner_id: string
          photo_path?: string | null
          reaction?: string
          relationship_id: string
          slot: number
          updated_at?: string
        }
        Update: {
          message?: string
          name?: string
          owner_id?: string
          photo_path?: string | null
          reaction?: string
          relationship_id?: string
          slot?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "surprise_gifts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surprise_gifts_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      surprise_robot_styles: {
        Row: {
          accessory: string
          nickname: string
          owner_id: string
          relationship_id: string
          skin: string
          slot: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accessory?: string
          nickname?: string
          owner_id: string
          relationship_id: string
          skin?: string
          slot: number
          updated_at?: string
        }
        Update: {
          accessory?: string
          nickname?: string
          owner_id?: string
          relationship_id?: string
          skin?: string
          slot?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "surprise_robot_styles_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surprise_robot_styles_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      user_access: {
        Row: {
          approved_via_invite: boolean
          status: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_via_invite?: boolean
          status?: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          approved_via_invite?: boolean
          status?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
      vip_payment_orders: {
        Row: {
          created_at: string
          days: number
          granted_until: string | null
          id: string
          method: string
          mp_attempt: number
          mp_checkout_started: boolean
          mp_checkout_url: string | null
          mp_payment_id: string | null
          mp_preference_id: string | null
          pix_key: string
          plan_key: string
          price_cents: number
          receipt_path: string | null
          relationship_id: string
          requested_by: string
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          revoked_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days: number
          granted_until?: string | null
          id?: string
          method?: string
          mp_attempt?: number
          mp_checkout_started?: boolean
          mp_checkout_url?: string | null
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          pix_key: string
          plan_key: string
          price_cents: number
          receipt_path?: string | null
          relationship_id: string
          requested_by: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          revoked_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          days?: number
          granted_until?: string | null
          id?: string
          method?: string
          mp_attempt?: number
          mp_checkout_started?: boolean
          mp_checkout_url?: string | null
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          pix_key?: string
          plan_key?: string
          price_cents?: number
          receipt_path?: string | null
          relationship_id?: string
          requested_by?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          revoked_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "vip_payment_orders_plan_key_fkey"
            columns: ["plan_key"]
            isOneToOne: false
            referencedRelation: "vip_payment_plans"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "vip_payment_orders_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "relationships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vip_payment_orders_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vip_payment_orders_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vip_payment_plans: {
        Row: {
          card_url: string
          days: number
          enabled: boolean
          key: string
          name: string
          price_cents: number
        }
        ComputedFields: never
        Insert: {
          card_url?: string
          days: number
          enabled?: boolean
          key: string
          name: string
          price_cents: number
        }
        Update: {
          card_url?: string
          days?: number
          enabled?: boolean
          key?: string
          name?: string
          price_cents?: number
        }
        Relationships: []
      }
      vip_payment_settings: {
        Row: {
          id: boolean
          pix_key: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          pix_key?: string
        }
        Update: {
          id?: boolean
          pix_key?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: { Args: { _token: string }; Returns: string }
      add_journey_attachment: {
        Args: { _journey: string; _path: string; _step: string; _type: string }
        Returns: string
      }
      add_journey_hint: {
        Args: { _body: string; _step: string }
        Returns: string
      }
      admin_grant_vip: {
        Args: { _days: number; _rel: string }
        Returns: string
      }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          id: string
          is_admin: boolean
          name: string
          status: string
        }[]
      }
      admin_set_user_status: {
        Args: { _status: string; _user_id: string }
        Returns: undefined
      }
      answer_couple_purchase: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      answer_couple_resale: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      answer_relationship_stage: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      can_access_entity: {
        Args: { _id: string; _type: string }
        Returns: boolean
      }
      can_see_evaluation: {
        Args: { _area: string; _evaluator: string; _rel: string }
        Returns: boolean
      }
      can_view_surprise_photo: { Args: { _name: string }; Returns: boolean }
      cancel_invite: { Args: { _invite_id: string }; Returns: undefined }
      cancel_vip_payment: { Args: { _id: string }; Returns: undefined }
      choose_mystery_box: {
        Args: { _box: number; _id: string }
        Returns: undefined
      }
      claim_couple_mission: {
        Args: { _key: string; _rel: string }
        Returns: number
      }
      confirm_card_vip_payment: {
        Args: {
          _cents: number
          _currency: string
          _id: string
          _payment: string
          _status: string
        }
        Returns: boolean
      }
      couple_balance: { Args: { _rel: string }; Returns: number }
      create_card_vip_payment: {
        Args: { _plan: string; _rel: string }
        Returns: string
      }
      create_invite: { Args: { _ttl_hours?: number }; Returns: Json }
      create_mystery_game: {
        Args: {
          _emoji: string
          _question: string
          _rel: string
          _target: number
        }
        Returns: string
      }
      create_mystery_journey: {
        Args: { _objective: string; _rel: string; _title: string }
        Returns: string
      }
      create_relationship: { Args: { _name: string }; Returns: string }
      create_vip_payment: {
        Args: { _plan: string; _rel: string }
        Returns: string
      }
      current_relationship_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      decline_invite: { Args: { _token: string }; Returns: undefined }
      end_relationship: { Args: { _confirmation: string }; Returns: undefined }
      furniture_upgrade_cost: {
        Args: { _instance: string; _level: number }
        Returns: number
      }
      get_invite_info: { Args: { _token: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved: { Args: { _uid: string }; Returns: boolean }
      is_couple_vip: { Args: { _rel: string }; Returns: boolean }
      is_member: { Args: { _rel: string; _uid: string }; Returns: boolean }
      is_pix_available: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_surprise_member: { Args: { _id: string }; Returns: boolean }
      journey_action: {
        Args: {
          _journey: string
          _message?: string
          _op: string
          _release_overdue?: boolean
          _title?: string
        }
        Returns: undefined
      }
      journey_media_access: {
        Args: { _name: string; _write: boolean }
        Returns: boolean
      }
      journey_participant_action: {
        Args: {
          _body?: string
          _hint?: string
          _op: string
          _paths?: string[]
          _step: string
        }
        Returns: undefined
      }
      journey_participant_view: { Args: { _rel: string }; Returns: Json }
      journey_step_action: {
        Args: { _at?: string; _op: string; _step: string }
        Returns: undefined
      }
      mj_lock: {
        Args: { _journey: string; _role: string }
        Returns: {
          celebration_message: string
          celebration_title: string
          created_at: string
          id: string
          objective_type: string
          organizer_id: string
          partner_id: string
          relationship_id: string
          revealed_at: string | null
          status: string
          title_secret: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "mystery_journeys"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mj_notify: {
        Args: { _msg: string; _rel: string; _title: string; _to: string }
        Returns: undefined
      }
      mj_release_due: { Args: { _journey: string }; Returns: number }
      mj_release_ready: { Args: { _journey: string }; Returns: number }
      mj_ring: {
        Args: { _organizer: string; _partner: string }
        Returns: undefined
      }
      mj_step_doc: {
        Args: {
          s: Omit<
            Database["public"]["Tables"]["mystery_journey_steps"]["Row"],
            Database["public"]["Tables"]["mystery_journey_steps"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      mystery_can_read: { Args: { _game: string }; Returns: boolean }
      mystery_can_write: { Args: { _game: string }; Returns: boolean }
      mystery_game_action: {
        Args: { _id: string; _op: string }
        Returns: undefined
      }
      mystery_result_action: {
        Args: { _id: string; _op: string }
        Returns: undefined
      }
      notify_members: {
        Args: {
          _except: string
          _link: string
          _msg: string
          _rel: string
          _title: string
          _type: string
        }
        Returns: undefined
      }
      process_scheduled_journey_steps: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      propose_couple_purchase: {
        Args: { _item: string; _rel: string }
        Returns: string
      }
      propose_couple_resale: {
        Args: { _item: string; _rel: string }
        Returns: string
      }
      request_relationship_stage: {
        Args: { _date: string; _journey?: string; _rel: string; _stage: string }
        Returns: string
      }
      require_approved: { Args: Record<PropertyKey, never>; Returns: undefined }
      reserve_vip_card_checkout: { Args: { _id: string }; Returns: number }
      respond_room_invite: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      review_vip_payment: {
        Args: { _approve: boolean; _id: string; _note?: string }
        Returns: string
      }
      save_couple_layout_3d: {
        Args: {
          _expected: number
          _positions: Json
          _rel: string
          _scene: string
        }
        Returns: number
      }
      save_journey_step: {
        Args: { _data: Json; _journey: string; _step: string }
        Returns: string
      }
      seed_default_areas: { Args: { _rel: string }; Returns: undefined }
      send_mystery_boxes: {
        Args: { _id: string; _order: string[] }
        Returns: undefined
      }
      shares_relationship: {
        Args: { _a: string; _b: string }
        Returns: boolean
      }
      shop_item_cost: { Args: { _item: string }; Returns: number }
      submit_vip_receipt: {
        Args: { _id: string; _path: string }
        Returns: undefined
      }
      surprise_common_slots: {
        Args: { _a: string; _b: string; _rel: string }
        Returns: number[]
      }
      surprise_exchange_action: {
        Args: { _id: string; _op: string; _slot?: number }
        Returns: string
      }
      surprise_exchange_state: { Args: { _id: string }; Returns: Json }
      upgrade_couple_furniture: {
        Args: { _instance: string; _level: number; _rel: string }
        Returns: number
      }
      vip_months: { Args: { _rel: string }; Returns: number }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
