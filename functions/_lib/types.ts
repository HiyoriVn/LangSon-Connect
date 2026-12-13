export const USER_ROLES = ['user', 'editor', 'moderator', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];
export type UserStatus = 'active' | 'suspended';

export interface AiBinding {
  run(model: string, inputs: Record<string, unknown>): Promise<unknown>;
}

export interface Env {
  DB?: D1Database;
  ASSETS: Fetcher;
  LIVELIHOOD_VIDEO_PAUSED?: string;
  MEDIA_KV?: KVNamespace;
  MEDIA?: R2Bucket;
  AI?: AiBinding;
  APP_ENV?: string;
  APP_ORIGIN?: string;
  ASSISTANT_ENABLED?: string;
  ASSISTANT_AI_SYNTHESIS_ENABLED?: string;
  AI_PROVIDER?: string;
  ASSISTANT_DAILY_QUOTA?: string;
  WORKERS_AI_ENABLED?: string;
  WORKERS_AI_DAILY_NEURON_LIMIT?: string;
  TRANSLATION_ENABLED?: string;
  TRANSLATION_PROVIDER?: string;
  TRANSLATION_MODEL?: string;
  TRANSLATION_API_KEY?: string;
  TRANSLATION_API_URL?: string;
  TRANSLATION_DAILY_QUOTA?: string;
  TRANSLATION_DAILY_CHAR_LIMIT?: string;
  TRANSLATION_MONTHLY_CHAR_LIMIT?: string;
  MESSAGING_ENABLED?: string;
  MEDIA_PROVIDER?: string;
  MEDIA_UPLOADS_PAUSED?: string;
  MEDIA_DELIVERY_PAUSED?: string;
  MEDIA_USER_QUOTA_BYTES?: string;
  MEDIA_GLOBAL_QUOTA_BYTES?: string;
  MEDIA_MONTHLY_BANDWIDTH_BYTES?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
}

export interface DbUser {
  id: string;
  username: string;
  phone: string;
  phone_verified: number;
  password_hash: string;
  role: UserRole;
  status: UserStatus;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  id: string;
  username: string;
  phone: string;
  phoneVerified: boolean;
  role: UserRole;
  status: UserStatus;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: PublicUser;
  dbUser: DbUser;
  sessionId: string;
}

export type ApiContext = EventContext<Env, string, Record<string, unknown>>;
