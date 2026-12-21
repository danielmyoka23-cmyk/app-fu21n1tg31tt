-- ============================================================
-- Privilege hardening: RLS is row-level only, so column-level
-- authority (role, verification, moderation flags) must be
-- enforced with BEFORE triggers.
-- ============================================================

-- 1. Profiles: block self-promotion to owner, self-verification,
--    self-reactivation and email tampering.
CREATE OR REPLACE FUNCTION public.guard_profile_privileges()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  NEW.role := OLD.role;
  NEW.is_verified := OLD.is_verified;
  NEW.verification_state := OLD.verification_state;
  NEW.account_status := OLD.account_status;
  NEW.status_reason := OLD.status_reason;
  NEW.email_verified := OLD.email_verified;
  NEW.email := OLD.email;
  NEW.created_at := OLD.created_at;

  IF pg_trigger_depth() <= 1 THEN
    NEW.followers_count := OLD.followers_count;
    NEW.following_count := OLD.following_count;
    NEW.posts_count := OLD.posts_count;
    NEW.likes_received := OLD.likes_received;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_privileges ON public.profiles;
CREATE TRIGGER profiles_guard_privileges
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_privileges();

-- 2. Posts: authors cannot undo an owner removal or rewrite counters.
CREATE OR REPLACE FUNCTION public.guard_post_moderation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  NEW.is_removed := OLD.is_removed;
  NEW.removed_reason := OLD.removed_reason;
  NEW.author_id := OLD.author_id;
  NEW.created_at := OLD.created_at;

  IF pg_trigger_depth() <= 1 THEN
    NEW.like_count := OLD.like_count;
    NEW.comment_count := OLD.comment_count;
    NEW.share_count := OLD.share_count;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS posts_guard_moderation ON public.posts;
CREATE TRIGGER posts_guard_moderation
BEFORE UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.guard_post_moderation();

-- 3. Comments: same protection.
CREATE OR REPLACE FUNCTION public.guard_comment_moderation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  NEW.is_removed := OLD.is_removed;
  NEW.removed_reason := OLD.removed_reason;
  NEW.author_id := OLD.author_id;
  NEW.post_id := OLD.post_id;
  NEW.created_at := OLD.created_at;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS comments_guard_moderation ON public.comments;
CREATE TRIGGER comments_guard_moderation
BEFORE UPDATE ON public.comments
FOR EACH ROW EXECUTE FUNCTION public.guard_comment_moderation();

-- 4. Stories: same protection, plus expiry cannot be extended.
CREATE OR REPLACE FUNCTION public.guard_story_moderation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  NEW.is_removed := OLD.is_removed;
  NEW.removed_reason := OLD.removed_reason;
  NEW.author_id := OLD.author_id;
  NEW.expires_at := OLD.expires_at;
  NEW.created_at := OLD.created_at;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stories_guard_moderation ON public.stories;
CREATE TRIGGER stories_guard_moderation
BEFORE UPDATE ON public.stories
FOR EACH ROW EXECUTE FUNCTION public.guard_story_moderation();

-- 5. Verification requests: a student may only file a pending request.
CREATE OR REPLACE FUNCTION public.guard_verification_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  NEW.status := 'pending';
  NEW.rejection_reason := NULL;
  NEW.reviewed_at := NULL;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS verification_guard_insert ON public.verification_requests;
CREATE TRIGGER verification_guard_insert
BEFORE INSERT ON public.verification_requests
FOR EACH ROW EXECUTE FUNCTION public.guard_verification_insert();

-- 6. Reports: a student may only file a pending report.
CREATE OR REPLACE FUNCTION public.guard_report_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  NEW.status := 'pending';
  NEW.resolution_note := NULL;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reports_guard_insert ON public.reports;
CREATE TRIGGER reports_guard_insert
BEFORE INSERT ON public.reports
FOR EACH ROW EXECUTE FUNCTION public.guard_report_insert();

-- 7. Follows: status is derived from the target's privacy, and only
--    the account owner may accept or decline a request.
CREATE OR REPLACE FUNCTION public.guard_follow_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  target_private boolean;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  SELECT is_private INTO target_private FROM public.profiles WHERE id = NEW.following_id;
  NEW.status := CASE WHEN COALESCE(target_private, false) THEN 'pending'::public.follow_status ELSE 'accepted'::public.follow_status END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS follows_guard_insert ON public.follows;
CREATE TRIGGER follows_guard_insert
BEFORE INSERT ON public.follows
FOR EACH ROW EXECUTE FUNCTION public.guard_follow_insert();

CREATE OR REPLACE FUNCTION public.guard_follow_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status AND auth.uid() <> OLD.following_id THEN
    NEW.status := OLD.status;
  END IF;

  NEW.follower_id := OLD.follower_id;
  NEW.following_id := OLD.following_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS follows_guard_update ON public.follows;
CREATE TRIGGER follows_guard_update
BEFORE UPDATE ON public.follows
FOR EACH ROW EXECUTE FUNCTION public.guard_follow_update();

-- 8. Messages: sent content is immutable; only seen_at may change.
CREATE OR REPLACE FUNCTION public.guard_message_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.is_owner(auth.uid()) THEN
    RETURN NEW;
  END IF;

  NEW.content := OLD.content;
  NEW.sender_id := OLD.sender_id;
  NEW.conversation_id := OLD.conversation_id;
  NEW.created_at := OLD.created_at;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_guard_update ON public.messages;
CREATE TRIGGER messages_guard_update
BEFORE UPDATE ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.guard_message_update();
