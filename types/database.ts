export type Shift = {
  id: string;
  shift_date: string;
  work_hours: number;
  target_minutes: number;
  task_name: string | null;
  is_day_off: boolean;
  created_at: string;
};

export type ShiftInsert = {
  id?: string;
  shift_date?: string;
  work_hours: number;
  target_minutes?: number;
  task_name?: string | null;
  is_day_off?: boolean;
  created_at?: string;
};

export type ShiftUpdate = {
  id?: string;
  shift_date?: string;
  work_hours?: number;
  target_minutes?: number;
  task_name?: string | null;
  is_day_off?: boolean;
  created_at?: string;
};

export type VideoTake = {
  id: string;
  shift_id: string;
  task_name: string;
  duration_seconds: number;
  created_at: string;
};

export type VideoTakeInsert = {
  id?: string;
  shift_id: string;
  task_name: string;
  duration_seconds: number;
  created_at?: string;
};

export type VideoTakeUpdate = {
  id?: string;
  shift_id?: string;
  task_name?: string;
  duration_seconds?: number;
  created_at?: string;
};

export type ShiftWithTakes = Shift & {
  video_takes: VideoTake[];
};

export type Database = {
  public: {
    Tables: {
      shifts: {
        Row: Shift;
        Insert: ShiftInsert;
        Update: ShiftUpdate;
        Relationships: [];
      };
      video_takes: {
        Row: VideoTake;
        Insert: VideoTakeInsert;
        Update: VideoTakeUpdate;
        Relationships: [
          {
            foreignKeyName: "video_takes_shift_id_fkey";
            columns: ["shift_id"];
            isOneToOne: false;
            referencedRelation: "shifts";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
