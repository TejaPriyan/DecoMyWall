export type ThemeKey =
  | "warm-paper"
  | "midnight-lantern"
  | "botanical-pine"
  | "coral-dusk"
  | "lavender-twilight";

export type LayoutKey = "memory_wall" | "wish_tree" | "constellation";

export type WallViewMode = LayoutKey | "list";

export type CoverKey =
  | "woven-ribbon"
  | "lantern-garland"
  | "night-constellation"
  | "pressed-leaves";

export type GiftCategory =
  | "shining"
  | "sweets"
  | "gifts"
  | "keepsakes"
  | "lights";

export type TopperKey =
  | "star"
  | "ribbon-bow"
  | "crescent"
  | "crown"
  | "sparkle-heart"
  | "snow-globe";

export type MessageFontKey =
  | "handwritten"
  | "rounded"
  | "diary"
  | "storybook"
  | "neat";

export type PaperStyleKey =
  | "cream-lined"
  | "strawberry-polka"
  | "mint-grid"
  | "starry-night"
  | "peach-gingham";

export type GiftPlacement = "hang" | "floor";

export type OrnamentVariant =
  | "crystal-bunny"
  | "sparkle-bear"
  | "golden-heart"
  | "shooting-star"
  | "fairy-jar"
  | "velvet-choco-box"
  | "strawberry-choco"
  | "truffle-box"
  | "matcha-choco"
  | "chocolate-bonbon"
  | "strawberry-cupcake"
  | "hot-cocoa"
  | "caramel-macaron"
  | "candy-lollipop"
  | "ribbon-gift-box"
  | "crimson-gift-box"
  | "emerald-gift-box"
  | "blush-gift-box"
  | "starlight-gift-box"
  | "honey-gift-box"
  | "lavender-gift-box"
  | "plush-teddy"
  | "snowglobe"
  | "knitted-mitten"
  | "love-letter"
  | "mini-polaroid"
  | "lantern"
  | "crescent"
  | "folded-note"
  | "star-charm"
  | "botanical-leaf"
  | "woven-medallion";

export type VisibilityMode =
  | "gifts_only"
  | "link_can_view"
  | "creator_only"
  | "recipient_reveal";

export type ApprovalMode = "immediate" | "creator_approval";

export type ModerationStatus = "published" | "pending" | "hidden" | "removed";

export type WallStatus = "active" | "closed" | "archived";

export type ContributionType =
  | "memory"
  | "wish"
  | "both"
  | "open_when"
  | "plan";

export type MediaStatus = "attached" | "orphaned";

export type AllowedImageMimeType = "image/jpeg" | "image/png" | "image/webp";

export type InviteRole = "contributor" | "recipient_reveal";

export type ReportStatus = "open" | "reviewed" | "dismissed" | "actioned";

export type ReportReason =
  | "spam"
  | "inappropriate"
  | "privacy"
  | "harassment"
  | "other";

export interface Profile {
  id: string;
  display_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Wall {
  id: string;
  creator_id: string;
  recipient_display_name: string;
  title: string | null;
  relationship_note: string | null;
  campaign_year: number;
  theme_key: ThemeKey;
  layout_key: LayoutKey;
  cover_key: CoverKey;
  topper_key?: TopperKey;
  prompt_memory: string | null;
  prompt_wish: string | null;
  random_slug: string;
  visibility_mode: VisibilityMode;
  approval_mode: ApprovalMode;
  allow_photos: boolean;
  allow_anonymous: boolean;
  hide_sender_names_from_visitors?: boolean;
  pin_hash: string | null;
  pin_salt: string | null;
  reveal_at: string | null;
  submissions_close_at: string | null;
  status: WallStatus;
  created_at: string;
  updated_at: string;
}

export interface WallSummary {
  id: string;
  recipient_display_name: string;
  title: string | null;
  relationship_note: string | null;
  campaign_year: number;
  theme_key: ThemeKey;
  layout_key: LayoutKey;
  cover_key: CoverKey;
  topper_key?: TopperKey;
  prompt_memory: string | null;
  prompt_wish: string | null;
  random_slug: string;
  visibility_mode: VisibilityMode;
  approval_mode: ApprovalMode;
  allow_photos: boolean;
  allow_anonymous: boolean;
  hide_sender_names_from_visitors?: boolean;
  has_pin: boolean;
  reveal_at: string | null;
  submissions_close_at: string | null;
  status: WallStatus;
  created_at: string;
  updated_at: string;
  published_count: number;
  pending_count: number;
  hidden_count: number;
  open_reports_count: number;
  total_count: number;
  is_revealed: boolean;
  is_accepting_contributions: boolean;
}

export interface PublicWallDTO {
  id: string;
  recipient_display_name: string;
  title: string | null;
  relationship_note: string | null;
  campaign_year: number;
  theme_key: ThemeKey;
  layout_key: LayoutKey;
  cover_key: CoverKey;
  topper_key?: TopperKey;
  prompt_memory: string | null;
  prompt_wish: string | null;
  random_slug: string;
  visibility_mode: VisibilityMode;
  approval_mode: ApprovalMode;
  allow_photos: boolean;
  allow_anonymous: boolean;
  hide_sender_names_from_visitors?: boolean;
  has_pin: boolean;
  reveal_at: string | null;
  submissions_close_at: string | null;
  status: WallStatus;
  is_accepting_contributions: boolean;
  is_revealed: boolean;
  created_at: string;
}

export interface Contribution {
  id: string;
  wall_id: string;
  contributor_profile_id: string | null;
  display_name: string | null;
  is_anonymous: boolean;
  contribution_type: ContributionType;
  memory_text: string | null;
  wish_text: string | null;
  shared_plan_text: string | null;
  open_when_prompt: string | null;
  open_when_text: string | null;
  open_when_reveal_at: string | null;
  memory_month: number | null;
  memory_date_label: string | null;
  ornament_variant: OrnamentVariant;
  message_font?: MessageFontKey;
  paper_style?: PaperStyleKey;
  moderation_status: ModerationStatus;
  scheduled_reveal_at: string | null;
  guest_edit_token_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContributionMedia {
  id: string;
  contribution_id: string;
  wall_id: string;
  storage_path: string;
  thumb_storage_path: string;
  mime_type: AllowedImageMimeType;
  file_size: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  sort_order: number;
  status: MediaStatus;
  created_at: string;
}

export interface PublicMediaDTO {
  id: string;
  url: string;
  thumb_url: string;
  mime_type: AllowedImageMimeType;
  width: number | null;
  height: number | null;
  alt_text: string;
  sort_order: number;
}

export interface PublicContributionDTO {
  id: string;
  wall_id: string;
  display_name: string | null;
  is_anonymous: boolean;
  contribution_type: ContributionType;
  memory_text: string | null;
  wish_text: string | null;
  shared_plan_text: string | null;
  open_when_prompt: string | null;
  open_when_text: string | null;
  open_when_reveal_at: string | null;
  is_open_when_locked: boolean;
  is_sealed?: boolean;
  memory_month: number | null;
  memory_date_label: string | null;
  ornament_variant: OrnamentVariant;
  message_font?: MessageFontKey;
  paper_style?: PaperStyleKey;
  media: PublicMediaDTO[];
  created_at: string;
}

export interface CreatorContributionDTO extends PublicContributionDTO {
  moderation_status: ModerationStatus;
  scheduled_reveal_at: string | null;
  updated_at: string;
}

export interface WallInvite {
  id: string;
  wall_id: string;
  token_hash: string;
  role: InviteRole;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface WallInviteSummary {
  id: string;
  wall_id: string;
  role: InviteRole;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
  is_active: boolean;
}

export interface Report {
  id: string;
  wall_id: string;
  contribution_id: string;
  reason: ReportReason | string;
  details: string | null;
  status: ReportStatus;
  created_at: string;
}

export interface ReportWithContribution extends Report {
  contribution_excerpt?: string | null;
  contribution_display_name?: string | null;
  contribution_status?: ModerationStatus | null;
}

export interface CreateWallInput {
  recipient_display_name: string;
  title?: string | null;
  relationship_note?: string | null;
  campaign_year?: number;
  theme_key?: ThemeKey;
  layout_key?: LayoutKey;
  cover_key?: CoverKey;
  topper_key?: TopperKey;
  prompt_memory?: string | null;
  prompt_wish?: string | null;
  visibility_mode?: VisibilityMode;
  approval_mode?: ApprovalMode;
  allow_photos?: boolean;
  allow_anonymous?: boolean;
  hide_sender_names_from_visitors?: boolean;
  pin?: string | null;
  reveal_at?: string | null;
  submissions_close_at?: string | null;
}

export interface UpdateWallInput {
  recipient_display_name?: string;
  title?: string | null;
  relationship_note?: string | null;
  theme_key?: ThemeKey;
  layout_key?: LayoutKey;
  cover_key?: CoverKey;
  topper_key?: TopperKey;
  prompt_memory?: string | null;
  prompt_wish?: string | null;
  visibility_mode?: VisibilityMode;
  approval_mode?: ApprovalMode;
  allow_photos?: boolean;
  allow_anonymous?: boolean;
  hide_sender_names_from_visitors?: boolean;
  pin?: string | null;
  clear_pin?: boolean;
  reveal_at?: string | null;
  submissions_close_at?: string | null;
  status?: WallStatus;
  regenerate_slug?: boolean;
}

export interface GuestContributionInput {
  display_name?: string | null;
  is_anonymous?: boolean;
  contribution_type?: ContributionType;
  memory_text?: string | null;
  wish_text?: string | null;
  shared_plan_text?: string | null;
  open_when_prompt?: string | null;
  open_when_text?: string | null;
  open_when_reveal_at?: string | null;
  memory_month?: number | null;
  memory_date_label?: string | null;
  ornament_variant?: OrnamentVariant;
  message_font?: MessageFontKey;
  paper_style?: PaperStyleKey;
  consent_accepted: boolean;
  turnstile_token?: string | null;
}

export type WallAccessState =
  | "ok"
  | "requires_pin"
  | "unrevealed"
  | "creator_only"
  | "closed"
  | "not_found";

export interface WallContributionCounts {
  total: number;
  memories: number;
  wishes: number;
  plans: number;
  openWhen: number;
  photos: number;
}

export interface WallAccessResponse {
  access: WallAccessState;
  requiresPin: boolean;
  isCreator: boolean;
  isRecipientRevealView: boolean;
  isRevealed: boolean;
  revealAt: string | null;
  wall: PublicWallDTO;
  contributions: PublicContributionDTO[];
  counts?: WallContributionCounts;
  message?: string;
}

export interface ConfigHealthResponse {
  ok: boolean;
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
  turnstileConfigured: boolean;
  pinSecretConfigured: boolean;
  missingEnv: string[];
  timestamp: string;
  region?: string;
  databaseOk?: boolean;
  storageOk?: boolean;
  latencyMs?: number;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  missingEnv?: string[];
  details?: Record<string, string[]>;
  retryAfterSeconds?: number;
}

export interface CreateWallsResponse {
  walls: WallSummary[];
}

export interface SubmitContributionResponse {
  contribution: PublicContributionDTO;
  moderationStatus: "published" | "pending";
  message: string;
}
