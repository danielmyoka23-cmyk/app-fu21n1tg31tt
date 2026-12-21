-- ============ ENUMS ============
CREATE TYPE public.user_role AS ENUM ('user', 'owner');
CREATE TYPE public.account_status AS ENUM ('active', 'suspended', 'blocked');
CREATE TYPE public.media_kind AS ENUM ('image', 'video', 'text');
CREATE TYPE public.follow_status AS ENUM ('pending', 'accepted');
CREATE TYPE public.verification_state AS ENUM ('none', 'pending', 'approved', 'rejected');
CREATE TYPE public.report_status AS ENUM ('pending', 'under_review', 'resolved', 'rejected');
CREATE TYPE public.report_target AS ENUM ('user', 'post', 'story', 'comment', 'message');
CREATE TYPE public.announcement_status AS ENUM ('draft', 'published');

-- ============ COLLEGES ============
CREATE TABLE public.colleges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  short_name text,
  region text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX colleges_name_unique ON public.colleges (lower(name));

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  username text NOT NULL,
  college_id uuid REFERENCES public.colleges(id) ON DELETE SET NULL,
  bio text NOT NULL DEFAULT '',
  avatar_url text,
  role public.user_role NOT NULL DEFAULT 'user',
  is_verified boolean NOT NULL DEFAULT false,
  verification_state public.verification_state NOT NULL DEFAULT 'none',
  account_status public.account_status NOT NULL DEFAULT 'active',
  status_reason text,
  is_private boolean NOT NULL DEFAULT false,
  email_verified boolean NOT NULL DEFAULT false,
  followers_count integer NOT NULL DEFAULT 0,
  following_count integer NOT NULL DEFAULT 0,
  posts_count integer NOT NULL DEFAULT 0,
  likes_received integer NOT NULL DEFAULT 0,
  is_online boolean NOT NULL DEFAULT false,
  last_active_at timestamptz NOT NULL DEFAULT now(),
  notify_likes boolean NOT NULL DEFAULT true,
  notify_comments boolean NOT NULL DEFAULT true,
  notify_follows boolean NOT NULL DEFAULT true,
  notify_messages boolean NOT NULL DEFAULT true,
  notify_announcements boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX profiles_username_unique ON public.profiles (lower(username));
CREATE UNIQUE INDEX profiles_email_unique ON public.profiles (lower(email));
CREATE INDEX profiles_college_idx ON public.profiles (college_id);

-- ============ POSTS ============
CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL DEFAULT '',
  media_url text,
  media_type public.media_kind NOT NULL DEFAULT 'text',
  like_count integer NOT NULL DEFAULT 0,
  comment_count integer NOT NULL DEFAULT 0,
  share_count integer NOT NULL DEFAULT 0,
  is_removed boolean NOT NULL DEFAULT false,
  removed_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX posts_author_idx ON public.posts (author_id, created_at DESC);
CREATE INDEX posts_created_idx ON public.posts (created_at DESC);

CREATE TABLE public.post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX post_likes_unique ON public.post_likes (post_id, user_id);

CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_removed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX comments_post_idx ON public.comments (post_id, created_at);

CREATE TABLE public.saves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX saves_unique ON public.saves (post_id, user_id);

-- ============ SOCIAL GRAPH ============
CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.follow_status NOT NULL DEFAULT 'accepted',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX follows_unique ON public.follows (follower_id, following_id);
CREATE INDEX follows_following_idx ON public.follows (following_id, status);

CREATE TABLE public.blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX blocks_unique ON public.blocks (blocker_id, blocked_id);

-- ============ STORIES ============
CREATE TABLE public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_url text NOT NULL,
  media_type public.media_kind NOT NULL DEFAULT 'image',
  caption text NOT NULL DEFAULT '',
  is_removed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours')
);
CREATE INDEX stories_author_idx ON public.stories (author_id, created_at DESC);
CREATE INDEX stories_expiry_idx ON public.stories (expires_at);

CREATE TABLE public.story_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX story_views_unique ON public.story_views (story_id, viewer_id);

CREATE TABLE public.story_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX story_reactions_unique ON public.story_reactions (story_id, user_id);

-- ============ MESSAGING ============
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user1_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  user2_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX conversations_pair_unique ON public.conversations (least(user1_id, user2_id), greatest(user1_id, user2_id));

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_conversation_idx ON public.messages (conversation_id, created_at DESC);

CREATE TABLE public.typing_indicators (
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);

-- ============ NOTIFICATIONS ============
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  entity_id uuid,
  content text NOT NULL DEFAULT '',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON public.notifications (user_id, created_at DESC);

-- ============ VERIFICATION ============
CREATE TABLE public.verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  student_id text NOT NULL,
  reason text NOT NULL,
  document_url text,
  status public.verification_state NOT NULL DEFAULT 'pending',
  rejection_reason text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX verification_requests_status_idx ON public.verification_requests (status, created_at DESC);

-- ============ REPORTS ============
CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type public.report_target NOT NULL,
  target_id uuid NOT NULL,
  target_label text NOT NULL DEFAULT '',
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  status public.report_status NOT NULL DEFAULT 'pending',
  resolution_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX reports_status_idx ON public.reports (status, created_at DESC);

-- ============ ANNOUNCEMENTS ============
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  target_college_id uuid REFERENCES public.colleges(id) ON DELETE SET NULL,
  status public.announcement_status NOT NULL DEFAULT 'published',
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ ACTIVITY LOGS ============
CREATE TABLE public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name text NOT NULL DEFAULT 'Owner',
  action text NOT NULL,
  target_type text NOT NULL DEFAULT '',
  target_id text NOT NULL DEFAULT '',
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_logs_created_idx ON public.activity_logs (created_at DESC);

-- ============ PLATFORM SETTINGS ============
CREATE TABLE public.platform_settings (
  id integer PRIMARY KEY DEFAULT 1,
  site_name text NOT NULL DEFAULT 'MY CHUO',
  tagline text NOT NULL DEFAULT 'Tanzania''s student social network',
  logo_url text,
  registration_open boolean NOT NULL DEFAULT true,
  maintenance_mode boolean NOT NULL DEFAULT false,
  auto_hide_reported boolean NOT NULL DEFAULT false,
  max_post_length integer NOT NULL DEFAULT 2000,
  community_guidelines text NOT NULL DEFAULT '',
  support_email text NOT NULL DEFAULT 'support@mychuo.co.tz',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_settings_single_row CHECK (id = 1)
);

-- ============ PRIVATE AUTH SUPPORT TABLES (service role only) ============
CREATE TABLE public.email_verifications (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  code text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.password_reset_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  code text NOT NULL,
  expires_at timestamptz NOT NULL,
  used boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ NEW USER TRIGGER ============
CREATE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, username, college_id, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'username', ''), split_part(NEW.email, '@', 1)),
    NULLIF(NEW.raw_user_meta_data->>'college_id', '')::uuid,
    'user'::public.user_role
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============ PRIVILEGE PROTECTION ============
CREATE FUNCTION public.protect_profile_privileges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;
  NEW.role := OLD.role;
  NEW.is_verified := OLD.is_verified;
  NEW.verification_state := OLD.verification_state;
  NEW.account_status := OLD.account_status;
  NEW.status_reason := OLD.status_reason;
  NEW.email_verified := OLD.email_verified;
  NEW.followers_count := OLD.followers_count;
  NEW.following_count := OLD.following_count;
  NEW.posts_count := OLD.posts_count;
  NEW.likes_received := OLD.likes_received;
  NEW.created_at := OLD.created_at;
  RETURN NEW;
END;
$$;

-- ============ COUNTER TRIGGERS ============
CREATE FUNCTION public.sync_post_like_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  pid uuid;
  author uuid;
BEGIN
  pid := COALESCE(NEW.post_id, OLD.post_id);
  UPDATE public.posts SET like_count = (SELECT count(*) FROM public.post_likes WHERE post_id = pid) WHERE id = pid;
  SELECT author_id INTO author FROM public.posts WHERE id = pid;
  IF author IS NOT NULL THEN
    UPDATE public.profiles SET likes_received = (SELECT count(*) FROM public.post_likes pl JOIN public.posts p ON p.id = pl.post_id WHERE p.author_id = author AND p.is_removed = false) WHERE id = author;
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER post_likes_counter AFTER INSERT OR DELETE ON public.post_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_post_like_count();

CREATE FUNCTION public.sync_comment_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  pid uuid;
BEGIN
  pid := COALESCE(NEW.post_id, OLD.post_id);
  UPDATE public.posts SET comment_count = (SELECT count(*) FROM public.comments WHERE post_id = pid AND is_removed = false) WHERE id = pid;
  RETURN NULL;
END;
$$;
CREATE TRIGGER comments_counter AFTER INSERT OR DELETE OR UPDATE OF is_removed ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.sync_comment_count();

CREATE FUNCTION public.sync_post_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  author uuid;
BEGIN
  author := COALESCE(NEW.author_id, OLD.author_id);
  UPDATE public.profiles SET posts_count = (SELECT count(*) FROM public.posts WHERE author_id = author AND is_removed = false) WHERE id = author;
  RETURN NULL;
END;
$$;
CREATE TRIGGER posts_counter AFTER INSERT OR DELETE OR UPDATE OF is_removed ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.sync_post_count();

CREATE FUNCTION public.sync_follow_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  f uuid;
  g uuid;
BEGIN
  f := COALESCE(NEW.follower_id, OLD.follower_id);
  g := COALESCE(NEW.following_id, OLD.following_id);
  UPDATE public.profiles SET following_count = (SELECT count(*) FROM public.follows WHERE follower_id = f AND status = 'accepted') WHERE id = f;
  UPDATE public.profiles SET followers_count = (SELECT count(*) FROM public.follows WHERE following_id = g AND status = 'accepted') WHERE id = g;
  RETURN NULL;
END;
$$;
CREATE TRIGGER follows_counter AFTER INSERT OR DELETE OR UPDATE OF status ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.sync_follow_counts();

-- ============ NOTIFICATION TRIGGERS ============
CREATE FUNCTION public.notify_on_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  author uuid;
  uname text;
BEGIN
  SELECT author_id INTO author FROM public.posts WHERE id = NEW.post_id;
  IF author IS NULL OR author = NEW.user_id THEN RETURN NULL; END IF;
  SELECT username INTO uname FROM public.profiles WHERE id = NEW.user_id;
  INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
  VALUES (author, NEW.user_id, 'like', NEW.post_id, COALESCE(uname, 'Someone') || ' liked your post');
  RETURN NULL;
END;
$$;
CREATE TRIGGER post_likes_notify AFTER INSERT ON public.post_likes
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_like();

CREATE FUNCTION public.notify_on_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  author uuid;
  parent_author uuid;
  uname text;
BEGIN
  SELECT username INTO uname FROM public.profiles WHERE id = NEW.author_id;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT author_id INTO parent_author FROM public.comments WHERE id = NEW.parent_id;
    IF parent_author IS NOT NULL AND parent_author <> NEW.author_id THEN
      INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
      VALUES (parent_author, NEW.author_id, 'reply', NEW.post_id, COALESCE(uname, 'Someone') || ' replied to your comment');
    END IF;
  END IF;
  SELECT author_id INTO author FROM public.posts WHERE id = NEW.post_id;
  IF author IS NOT NULL AND author <> NEW.author_id AND author IS DISTINCT FROM parent_author THEN
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
    VALUES (author, NEW.author_id, 'comment', NEW.post_id, COALESCE(uname, 'Someone') || ' commented on your post');
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER comments_notify AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_comment();

CREATE FUNCTION public.notify_on_follow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uname text;
BEGIN
  SELECT username INTO uname FROM public.profiles WHERE id = NEW.follower_id;
  IF NEW.status = 'pending' THEN
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
    VALUES (NEW.following_id, NEW.follower_id, 'follow_request', NEW.follower_id, COALESCE(uname, 'Someone') || ' requested to follow you');
  ELSE
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
    VALUES (NEW.following_id, NEW.follower_id, 'follow', NEW.follower_id, COALESCE(uname, 'Someone') || ' started following you');
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER follows_notify AFTER INSERT ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_follow();

CREATE FUNCTION public.notify_on_follow_accepted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  uname text;
BEGIN
  IF NEW.status = 'accepted' AND OLD.status = 'pending' THEN
    SELECT username INTO uname FROM public.profiles WHERE id = NEW.following_id;
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
    VALUES (NEW.follower_id, NEW.following_id, 'follow_accepted', NEW.following_id, COALESCE(uname, 'Someone') || ' accepted your follow request');
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER follows_accepted_notify AFTER UPDATE OF status ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_follow_accepted();

CREATE FUNCTION public.notify_on_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  recipient uuid;
  uname text;
BEGIN
  SELECT CASE WHEN user1_id = NEW.sender_id THEN user2_id ELSE user1_id END INTO recipient
  FROM public.conversations WHERE id = NEW.conversation_id;
  IF recipient IS NULL THEN RETURN NULL; END IF;
  SELECT username INTO uname FROM public.profiles WHERE id = NEW.sender_id;
  INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
  VALUES (recipient, NEW.sender_id, 'message', NEW.conversation_id, COALESCE(uname, 'Someone') || ' sent you a message');
  UPDATE public.conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  RETURN NULL;
END;
$$;
CREATE TRIGGER messages_notify AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_message();

CREATE FUNCTION public.notify_on_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
    VALUES (NEW.user_id, NULL, 'verification', NEW.id, 'Your verification request was approved. You are now verified.');
  ELSIF NEW.status = 'rejected' AND OLD.status <> 'rejected' THEN
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
    VALUES (NEW.user_id, NULL, 'verification', NEW.id, 'Your verification request was rejected. ' || COALESCE(NEW.rejection_reason, ''));
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER verification_notify AFTER UPDATE OF status ON public.verification_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_verification();

-- ============ MENTION NOTIFICATIONS ============
CREATE FUNCTION public.notify_on_mentions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  handle text;
  target uuid;
  uname text;
BEGIN
  SELECT username INTO uname FROM public.profiles WHERE id = NEW.author_id;
  FOR handle IN SELECT DISTINCT (regexp_matches(NEW.content, '@([a-zA-Z0-9_]{3,30})', 'g'))[1] LOOP
    SELECT id INTO target FROM public.profiles WHERE lower(username) = lower(handle) LIMIT 1;
    IF target IS NOT NULL AND target <> NEW.author_id THEN
      INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
      VALUES (target, NEW.author_id, 'mention', NEW.id, COALESCE(uname, 'Someone') || ' mentioned you in a post');
    END IF;
  END LOOP;
  RETURN NULL;
END;
$$;
CREATE TRIGGER posts_mentions AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_mentions();

-- ============ SEED: PLATFORM SETTINGS ============
INSERT INTO public.platform_settings (id, community_guidelines)
VALUES (1, 'MY CHUO is a space for Tanzanian students. Be respectful, no harassment, no hate speech, no explicit content, no spam. Report content that breaks these rules.');
