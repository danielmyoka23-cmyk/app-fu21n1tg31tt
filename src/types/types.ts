export type UserRole = 'user' | 'owner';
export type AccountStatus = 'active' | 'suspended' | 'blocked';
export type MediaKind = 'image' | 'video' | 'text';
export type FollowStatus = 'pending' | 'accepted';
export type VerificationState = 'none' | 'pending' | 'approved' | 'rejected';
export type ReportStatus = 'pending' | 'under_review' | 'resolved' | 'rejected';
export type ReportTarget = 'user' | 'post' | 'story' | 'comment' | 'message';
export type AnnouncementStatus = 'draft' | 'published';
export type AdStatus = 'draft' | 'scheduled' | 'active' | 'paused' | 'expired';
export type AdPlacement = 'home_feed' | 'discovery';
export type AdMediaKind = 'image' | 'video';

export interface College {
  id: string;
  name: string;
  short_name: string | null;
  region: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string | null;
  username: string;
  college_id: string | null;
  bio: string;
  avatar_url: string | null;
  role: UserRole;
  is_verified: boolean;
  verification_state: VerificationState;
  account_status: AccountStatus;
  status_reason: string | null;
  is_private: boolean;
  email_verified: boolean;
  followers_count: number;
  following_count: number;
  posts_count: number;
  likes_received: number;
  is_online: boolean;
  last_active_at: string;
  notify_likes: boolean;
  notify_comments: boolean;
  notify_follows: boolean;
  notify_messages: boolean;
  notify_announcements: boolean;
  created_at: string;
  college?: Pick<College, 'name' | 'short_name'> | null;
}

export interface Post {
  id: string;
  author_id: string;
  content: string;
  media_url: string | null;
  media_type: MediaKind;
  thumbnail_url: string | null;
  thumbnail_version: number;
  like_count: number;
  comment_count: number;
  share_count: number;
  view_count: number;
  is_removed: boolean;
  removed_reason: string | null;
  is_anonymous: boolean;
  is_mine?: boolean;
  music_track_id: string | null;
  music_start_seconds: number;
  music_duration_seconds: number;
  music_volume: number;
  created_at: string;
  updated_at: string;
  author?: Profile | null;
  music?: MusicTrack | null;
  liked?: boolean;
  saved?: boolean;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  audio_url: string;
  duration_seconds: number;
  genre: string;
  license: string;
  is_active: boolean;
  is_user_upload?: boolean;
  owner_id?: string | null;
  file_size?: number | null;
  created_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  content: string;
  is_removed: boolean;
  created_at: string;
  author?: Profile | null;
  replies?: Comment[];
}

export interface Story {
  id: string;
  author_id: string;
  media_url: string;
  media_type: MediaKind;
  caption: string;
  is_removed: boolean;
  music_track_id: string | null;
  music_start_seconds: number;
  music_duration_seconds: number;
  music_volume: number;
  created_at: string;
  expires_at: string;
  author?: Profile | null;
  music?: MusicTrack | null;
  viewed?: boolean;
}

export interface VideoViewer {
  id: string;
  username: string;
  avatar_url: string | null;
  is_verified: boolean;
  viewed_at: string;
}

export interface StoryGroup {
  author: Profile;
  stories: Story[];
  allViewed: boolean;
}

export interface Conversation {
  id: string;
  user1_id: string;
  user2_id: string;
  last_message_at: string;
  created_at: string;
  user1_deleted_at: string | null;
  user2_deleted_at: string | null;
  partner?: Profile | null;
  last_message?: string | null;
  unread_count?: number;
}

export type ChatAttachmentType = 'image' | 'video' | 'document' | 'audio';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  seen_at: string | null;
  created_at: string;
  reply_to_id: string | null;
  attachment_url: string | null;
  attachment_type: ChatAttachmentType | null;
  attachment_name: string | null;
  attachment_size: number | null;
  attachment_mime: string | null;
  attachment_duration_ms: number | null;
  attachment_waveform: number[] | null;
  deleted_for_everyone_at: string | null;
  is_forwarded: boolean;
  reply_to?: {
    id: string;
    content: string;
    sender_id: string;
    sender_name?: string;
  } | null;
}

export interface Advertisement {
  id: string;
  title: string;
  sponsor_name: string;
  description: string;
  media_url: string | null;
  media_type: AdMediaKind;
  link_url: string | null;
  placement: AdPlacement;
  start_date: string;
  end_date: string;
  status: AdStatus;
  impression_count: number;
  click_count: number;
  created_at: string;
  updated_at: string;
}

export type NotificationType =
  | 'like'
  | 'comment'
  | 'reply'
  | 'follow'
  | 'follow_request'
  | 'follow_accepted'
  | 'mention'
  | 'message'
  | 'verification'
  | 'announcement'
  | 'competition_new'
  | 'competition_entry_approved'
  | 'competition_entry_rejected'
  | 'competition_closing'
  | 'competition_result'
  | 'competition_winner';

export interface AppNotification {
  id: string;
  user_id: string;
  actor_id: string | null;
  type: NotificationType;
  entity_id: string | null;
  content: string;
  is_read: boolean;
  created_at: string;
  actor?: Profile | null;
}

export interface VerificationRequest {
  id: string;
  user_id: string;
  full_name: string;
  student_id: string;
  reason: string;
  document_url: string | null;
  status: VerificationState;
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  user?: Profile | null;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: ReportTarget;
  target_id: string;
  target_label: string;
  reason: string;
  details: string;
  status: ReportStatus;
  resolution_note: string | null;
  created_at: string;
  resolved_at: string | null;
  reporter?: Profile | null;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  target_college_id: string | null;
  status: AnnouncementStatus;
  published_at: string;
  created_at: string;
  college?: Pick<College, 'name'> | null;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  actor_name: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  created_at: string;
}

export interface PlatformSettings {
  id: number;
  site_name: string;
  tagline: string;
  logo_url: string | null;
  registration_open: boolean;
  maintenance_mode: boolean;
  auto_hide_reported: boolean;
  max_post_length: number;
  community_guidelines: string;
  support_email: string;
  updated_at: string;
}

export interface AdminStats {
  total_users: number;
  active_users: number;
  online_users: number;
  verified_users: number;
  unverified_users: number;
  total_colleges: number;
  active_colleges: number;
  total_posts: number;
  image_posts: number;
  video_posts: number;
  text_posts: number;
  total_stories: number;
  total_comments: number;
  total_likes: number;
  total_chats: number;
  total_messages: number;
  total_reports: number;
  open_reports: number;
  pending_verifications: number;
  suspended_users: number;
  blocked_users: number;
  new_users_7d: number;
  new_posts_7d: number;
}

export interface TimeseriesPoint {
  day: string;
  users: number;
  posts: number;
  likes: number;
  comments: number;
  messages: number;
}

export interface CollegeDistribution {
  college_id: string;
  college_name: string;
  students: number;
  posts: number;
}

export interface ActivityBreakdown {
  dau: number;
  wau: number;
  mau: number;
  story_views: number;
  story_reactions: number;
  verification_pending: number;
  verification_approved: number;
  verification_rejected: number;
  reports_pending: number;
  reports_review: number;
  reports_resolved: number;
  reports_rejected: number;
}

export interface PageResult<T> {
  items: T[];
  nextCursor: string | null;
}

export type CompetitionStatus = 'draft' | 'active' | 'closed' | 'archived';
export type CompetitionEntryStatus = 'pending' | 'approved' | 'rejected';
export type CompetitionReportStatus = 'pending' | 'under_review' | 'resolved' | 'rejected';

export interface CompetitionCategory {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Competition {
  id: string;
  title: string;
  description: string;
  rules: string;
  cover_image_url: string | null;
  category_id: string | null;
  start_at: string;
  end_at: string;
  status: CompetitionStatus;
  is_featured: boolean;
  allow_multiple_entries: boolean;
  participation_open: boolean;
  winners_published: boolean;
  winner_entry_ids: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
  category?: CompetitionCategory | null;
  entry_count?: number;
}

export interface CompetitionEntry {
  id: string;
  competition_id: string;
  user_id: string;
  media_type: 'image' | 'video';
  media_url: string;
  thumbnail_url: string | null;
  caption: string;
  description: string;
  status: CompetitionEntryStatus;
  rejection_reason: string | null;
  like_count: number;
  is_removed: boolean;
  created_at: string;
  author?: Profile | null;
  competition?: Pick<Competition, 'id' | 'title' | 'status' | 'start_at' | 'end_at'> | null;
  liked?: boolean;
}

export interface CompetitionLeaderboardRow {
  entry_id: string;
  user_id: string;
  username: string;
  avatar_url: string | null;
  college_name: string | null;
  college_short_name: string | null;
  media_type: 'image' | 'video';
  media_url: string;
  thumbnail_url: string | null;
  caption: string;
  like_count: number;
  rank_position: number;
  is_winner: boolean;
}

export interface CompetitionEntryReport {
  id: string;
  entry_id: string;
  reporter_id: string;
  reason: string;
  details: string;
  status: CompetitionReportStatus;
  created_at: string;
  reporter?: Profile | null;
  entry?: CompetitionEntry | null;
}
