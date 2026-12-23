-- ============================================================
-- SECTION: SCHEMA
-- ============================================================

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS "public";


--
-- Name: SCHEMA "public"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA "public" IS 'standard public schema';


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";


--
-- Name: EXTENSION "pgcrypto"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "pgcrypto" IS 'cryptographic functions';


--
-- Name: supabase_vault; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";


--
-- Name: EXTENSION "supabase_vault"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "supabase_vault" IS 'Supabase Vault Extension';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: account_status; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'account_status'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."account_status" AS ENUM (
    'active',
    'suspended',
    'blocked'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: ad_media_kind; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'ad_media_kind'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."ad_media_kind" AS ENUM (
    'image',
    'video'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: ad_placement; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'ad_placement'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."ad_placement" AS ENUM (
    'home_feed',
    'discovery'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: ad_status; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'ad_status'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."ad_status" AS ENUM (
    'draft',
    'scheduled',
    'active',
    'paused',
    'expired'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: announcement_status; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'announcement_status'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."announcement_status" AS ENUM (
    'draft',
    'published'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: follow_status; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'follow_status'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."follow_status" AS ENUM (
    'pending',
    'accepted'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: media_kind; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'media_kind'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."media_kind" AS ENUM (
    'image',
    'video',
    'text'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: report_status; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'report_status'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."report_status" AS ENUM (
    'pending',
    'under_review',
    'resolved',
    'rejected'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: report_target; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'report_target'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."report_target" AS ENUM (
    'user',
    'post',
    'story',
    'comment',
    'message'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'user_role'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."user_role" AS ENUM (
    'user',
    'owner'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: verification_state; Type: TYPE; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'verification_state'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE TYPE "public"."verification_state" AS ENUM (
    'none',
    'pending',
    'approved',
    'rejected'
);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: admin_activity_breakdown(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."admin_activity_breakdown"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  SELECT jsonb_build_object(
    'dau', (SELECT count(DISTINCT author_id) FROM public.posts WHERE created_at > now() - interval '1 day'),
    'wau', (SELECT count(DISTINCT author_id) FROM public.posts WHERE created_at > now() - interval '7 days'),
    'mau', (SELECT count(DISTINCT author_id) FROM public.posts WHERE created_at > now() - interval '30 days'),
    'story_views', (SELECT count(*) FROM public.story_views),
    'story_reactions', (SELECT count(*) FROM public.story_reactions),
    'verification_pending', (SELECT count(*) FROM public.verification_requests WHERE status = 'pending'),
    'verification_approved', (SELECT count(*) FROM public.verification_requests WHERE status = 'approved'),
    'verification_rejected', (SELECT count(*) FROM public.verification_requests WHERE status = 'rejected'),
    'reports_pending', (SELECT count(*) FROM public.reports WHERE status = 'pending'),
    'reports_review', (SELECT count(*) FROM public.reports WHERE status = 'under_review'),
    'reports_resolved', (SELECT count(*) FROM public.reports WHERE status = 'resolved'),
    'reports_rejected', (SELECT count(*) FROM public.reports WHERE status = 'rejected')
  ) INTO result;
  RETURN result;
END;
$$;


--
-- Name: admin_college_distribution(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."admin_college_distribution"() RETURNS TABLE("college_id" "uuid", "college_name" "text", "students" bigint, "posts" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN QUERY
  SELECT c.id, c.name,
    (SELECT count(*) FROM public.profiles p WHERE p.college_id = c.id),
    (SELECT count(*) FROM public.posts po JOIN public.profiles p2 ON p2.id = po.author_id WHERE p2.college_id = c.id AND po.is_removed = false)
  FROM public.colleges c ORDER BY 3 DESC, c.name;
END;
$$;


--
-- Name: admin_stats(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."admin_stats"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM public.profiles WHERE role = 'user'),
    'active_users', (SELECT count(*) FROM public.profiles WHERE role = 'user' AND account_status = 'active'),
    'online_users', (SELECT count(*) FROM public.profiles WHERE is_online = true AND last_active_at > now() - interval '5 minutes'),
    'verified_users', (SELECT count(*) FROM public.profiles WHERE is_verified = true),
    'unverified_users', (SELECT count(*) FROM public.profiles WHERE is_verified = false AND role = 'user'),
    'total_colleges', (SELECT count(*) FROM public.colleges),
    'active_colleges', (SELECT count(*) FROM public.colleges WHERE is_active = true),
    'total_posts', (SELECT count(*) FROM public.posts WHERE is_removed = false),
    'image_posts', (SELECT count(*) FROM public.posts WHERE media_type = 'image' AND is_removed = false),
    'video_posts', (SELECT count(*) FROM public.posts WHERE media_type = 'video' AND is_removed = false),
    'text_posts', (SELECT count(*) FROM public.posts WHERE media_type = 'text' AND is_removed = false),
    'total_stories', (SELECT count(*) FROM public.stories WHERE is_removed = false AND expires_at > now()),
    'total_comments', (SELECT count(*) FROM public.comments WHERE is_removed = false),
    'total_likes', (SELECT count(*) FROM public.post_likes),
    'total_chats', (SELECT count(*) FROM public.conversations),
    'total_messages', (SELECT count(*) FROM public.messages),
    'total_reports', (SELECT count(*) FROM public.reports),
    'open_reports', (SELECT count(*) FROM public.reports WHERE status IN ('pending','under_review')),
    'pending_verifications', (SELECT count(*) FROM public.verification_requests WHERE status = 'pending'),
    'suspended_users', (SELECT count(*) FROM public.profiles WHERE account_status = 'suspended'),
    'blocked_users', (SELECT count(*) FROM public.profiles WHERE account_status = 'blocked'),
    'new_users_7d', (SELECT count(*) FROM public.profiles WHERE created_at > now() - interval '7 days'),
    'new_posts_7d', (SELECT count(*) FROM public.posts WHERE created_at > now() - interval '7 days')
  ) INTO result;
  RETURN result;
END;
$$;


--
-- Name: admin_timeseries(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."admin_timeseries"("p_days" integer DEFAULT 30) RETURNS TABLE("day" "date", "users" bigint, "posts" bigint, "likes" bigint, "comments" bigint, "messages" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  RETURN QUERY
  WITH days AS (
    SELECT generate_series((now() - (p_days || ' days')::interval)::date, now()::date, '1 day')::date AS d
  )
  SELECT d.d,
    (SELECT count(*) FROM public.profiles p WHERE p.created_at::date = d.d),
    (SELECT count(*) FROM public.posts po WHERE po.created_at::date = d.d),
    (SELECT count(*) FROM public.post_likes pl WHERE pl.created_at::date = d.d),
    (SELECT count(*) FROM public.comments c WHERE c.created_at::date = d.d),
    (SELECT count(*) FROM public.messages m WHERE m.created_at::date = d.d)
  FROM days d ORDER BY d.d;
END;
$$;


--
-- Name: can_read_chat_attachment("text"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."can_read_chat_attachment"("p_name" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1
    from public.messages m
    join public.conversations c on c.id = m.conversation_id
    where m.attachment_url = p_name
      and (c.user1_id = auth.uid() or c.user2_id = auth.uid())
  );
$$;


--
-- Name: can_view_profile("uuid", "uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."can_view_profile"("viewer" "uuid", "target" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT CASE
    WHEN viewer IS NULL THEN false
    WHEN viewer = target THEN true
    WHEN public.is_owner(viewer) THEN true
    WHEN public.is_blocked_between(viewer, target) THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = target AND (p.is_private = false OR public.is_following(viewer, target))
    )
  END;
$$;


--
-- Name: can_view_stories("uuid", "uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."can_view_stories"("viewer" "uuid", "author" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select case
    when viewer is null then false
    when viewer = author then true
    when public.is_owner(viewer) then true
    when public.is_blocked_between(viewer, author) then false
    else public.is_following(viewer, author)
  end;
$$;


--
-- Name: competition_leaderboard("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."competition_leaderboard"("p_competition_id" "uuid") RETURNS TABLE("entry_id" "uuid", "user_id" "uuid", "username" "text", "avatar_url" "text", "college_name" "text", "college_short_name" "text", "media_type" "text", "media_url" "text", "thumbnail_url" "text", "caption" "text", "like_count" integer, "rank_position" bigint, "is_winner" boolean)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select
    e.id,
    e.user_id,
    p.username,
    p.avatar_url,
    c.name,
    c.short_name,
    e.media_type,
    e.media_url,
    e.thumbnail_url,
    e.caption,
    e.like_count,
    rank() over (order by e.like_count desc, e.created_at asc),
    e.id = any(coalesce(comp.winner_entry_ids, '{}'))
  from public.competition_entries e
  join public.profiles p on p.id = e.user_id
  left join public.colleges c on c.id = p.college_id
  join public.competitions comp on comp.id = e.competition_id
  where e.competition_id = p_competition_id
    and e.status = 'approved'
    and e.is_removed = false
  order by e.like_count desc, e.created_at asc;
$$;


--
-- Name: delete_conversation("uuid", boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."delete_conversation"("p_conversation" "uuid", "p_for_everyone" boolean DEFAULT false) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  conv public.conversations;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into conv from public.conversations where id = p_conversation;
  if conv.id is null then
    raise exception 'Conversation not found';
  end if;
  if auth.uid() <> conv.user1_id and auth.uid() <> conv.user2_id then
    raise exception 'Not authorized';
  end if;

  if p_for_everyone then
    delete from public.typing_indicators where conversation_id = p_conversation;
    delete from public.messages where conversation_id = p_conversation;
    delete from public.conversations where id = p_conversation;
  else
    if conv.user1_id = auth.uid() then
      update public.conversations set user1_deleted_at = now() where id = p_conversation;
    else
      update public.conversations set user2_deleted_at = now() where id = p_conversation;
    end if;
  end if;
end;
$$;


--
-- Name: delete_messages("uuid"[], boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."delete_messages"("p_ids" "uuid"[], "p_for_everyone" boolean DEFAULT false) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_message public.messages;
  v_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if p_ids is null or array_length(p_ids, 1) is null then
    return 0;
  end if;

  for v_message in
    select * from public.messages where id = any(p_ids) order by created_at
  loop
    if not public.is_conversation_participant(v_message.conversation_id, auth.uid()) then
      raise exception 'Not authorized';
    end if;

    if p_for_everyone then
      if v_message.sender_id <> auth.uid() then
        raise exception 'You can only delete your own messages for everyone';
      end if;
      if v_message.created_at < now() - interval '60 minutes' then
        raise exception 'This message is too old to delete for everyone';
      end if;
      update public.messages
        set deleted_for_everyone_at = now(),
            content = '',
            attachment_url = null,
            attachment_type = null,
            attachment_name = null,
            attachment_size = null,
            attachment_mime = null,
            attachment_duration_ms = null,
            attachment_waveform = null,
            reply_to_id = null
        where id = v_message.id;
    else
      insert into public.message_deletions (message_id, user_id, conversation_id)
      values (v_message.id, auth.uid(), v_message.conversation_id)
      on conflict (message_id, user_id) do nothing;
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;


--
-- Name: fetch_video_viewers("uuid", integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."fetch_video_viewers"("p_post_id" "uuid", "p_limit" integer DEFAULT 30, "p_offset" integer DEFAULT 0) RETURNS TABLE("id" "uuid", "username" "text", "avatar_url" "text", "is_verified" boolean, "viewed_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_author uuid;
begin
  select po.author_id into v_author from public.posts po where po.id = p_post_id;
  if v_author is null then
    raise exception 'Post not found';
  end if;
  if auth.uid() is distinct from v_author and not public.is_owner(auth.uid()) then
    raise exception 'Not authorized';
  end if;

  return query
  select pr.id, pr.username, pr.avatar_url, pr.is_verified, vv.last_viewed_at
  from public.video_views vv
  join public.profiles pr on pr.id = vv.viewer_id
  where vv.post_id = p_post_id
    and pr.account_status = 'active'
  order by vv.last_viewed_at desc
  limit greatest(1, least(p_limit, 100))
  offset greatest(0, p_offset);
end;
$$;


--
-- Name: forward_messages("uuid"[], "uuid"[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."forward_messages"("p_ids" "uuid"[], "p_conversations" "uuid"[]) RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_source public.messages;
  v_target uuid;
  v_other uuid;
  v_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if p_ids is null or p_conversations is null then
    return 0;
  end if;

  foreach v_target in array p_conversations loop
    if not public.is_conversation_participant(v_target, auth.uid()) then
      raise exception 'You are not part of this conversation';
    end if;

    select case when c.user1_id = auth.uid() then c.user2_id else c.user1_id end
      into v_other
      from public.conversations c
      where c.id = v_target;

    if exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = v_other)
         or (b.blocker_id = v_other and b.blocked_id = auth.uid())
    ) then
      raise exception 'You cannot forward messages to this contact';
    end if;

    for v_source in
      select * from public.messages where id = any(p_ids) order by created_at
    loop
      if not public.is_conversation_participant(v_source.conversation_id, auth.uid()) then
        raise exception 'Not authorized';
      end if;
      if v_source.deleted_for_everyone_at is not null then
        continue;
      end if;

      insert into public.messages (
        conversation_id, sender_id, content, attachment_url, attachment_type,
        attachment_name, attachment_size, attachment_mime,
        attachment_duration_ms, attachment_waveform, is_forwarded
      ) values (
        v_target, auth.uid(), v_source.content, v_source.attachment_url, v_source.attachment_type,
        v_source.attachment_name, v_source.attachment_size, v_source.attachment_mime,
        v_source.attachment_duration_ms, v_source.attachment_waveform, true
      );

      v_count := v_count + 1;
    end loop;
  end loop;

  return v_count;
end;
$$;


--
-- Name: get_or_create_conversation("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."get_or_create_conversation"("p_other" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  cid uuid;
  me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF me = p_other THEN RAISE EXCEPTION 'Cannot message yourself'; END IF;
  IF NOT (public.is_following(me, p_other) OR public.is_following(p_other, me)) THEN
    RAISE EXCEPTION 'You can only message students you follow or who follow you';
  END IF;
  SELECT id INTO cid FROM public.conversations
  WHERE (user1_id = me AND user2_id = p_other) OR (user1_id = p_other AND user2_id = me)
  LIMIT 1;
  IF cid IS NULL THEN
    INSERT INTO public.conversations (user1_id, user2_id) VALUES (me, p_other) RETURNING id INTO cid;
  END IF;
  RETURN cid;
END;
$$;


--
-- Name: get_user_role("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."get_user_role"("uid" "uuid") RETURNS "public"."user_role"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$ SELECT role FROM public.profiles WHERE id = uid; $$;


--
-- Name: guard_comment_moderation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_comment_moderation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: guard_follow_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_follow_insert"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: guard_follow_update(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_follow_update"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: guard_message_update(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_message_update"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: guard_post_moderation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_post_moderation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: guard_profile_privileges(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_profile_privileges"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: guard_report_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_report_insert"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: guard_story_moderation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_story_moderation"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: guard_verification_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."guard_verification_insert"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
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


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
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


--
-- Name: increment_share("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."increment_share"("p_post_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  UPDATE public.posts SET share_count = share_count + 1 WHERE id = p_post_id;
END;
$$;


--
-- Name: is_active_user("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."is_active_user"("uid" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid AND account_status = 'active' AND email_verified = true); $$;


--
-- Name: is_blocked_between("uuid", "uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."is_blocked_between"("a" "uuid", "b" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$ SELECT EXISTS (SELECT 1 FROM public.blocks WHERE (blocker_id = a AND blocked_id = b) OR (blocker_id = b AND blocked_id = a)); $$;


--
-- Name: is_competition_owner(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."is_competition_owner"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner'
  );
$$;


--
-- Name: is_conversation_participant("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."is_conversation_participant"("p_conversation" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1
    from public.conversations c
    where c.id = p_conversation
      and (c.user1_id = auth.uid() or c.user2_id = auth.uid())
  );
$$;


--
-- Name: is_conversation_participant("uuid", "uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."is_conversation_participant"("conv" "uuid", "uid" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$ SELECT EXISTS (SELECT 1 FROM public.conversations WHERE id = conv AND (user1_id = uid OR user2_id = uid)); $$;


--
-- Name: is_following("uuid", "uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."is_following"("follower" "uuid", "target" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$ SELECT EXISTS (SELECT 1 FROM public.follows WHERE follower_id = follower AND following_id = target AND status = 'accepted'); $$;


--
-- Name: is_owner("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."is_owner"("uid" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid AND role = 'owner'); $$;


--
-- Name: log_activity("text", "text", "text", "text"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."log_activity"("p_action" "text", "p_target_type" "text" DEFAULT ''::"text", "p_target_id" "text" DEFAULT ''::"text", "p_details" "text" DEFAULT ''::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  uname text;
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT username INTO uname FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.activity_logs (actor_id, actor_name, action, target_type, target_id, details)
  VALUES (auth.uid(), COALESCE(uname, 'Owner'), p_action, p_target_type, p_target_id, p_details);
END;
$$;


--
-- Name: mark_conversation_seen("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."mark_conversation_seen"("p_conversation" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  IF NOT public.is_conversation_participant(p_conversation, auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE public.messages SET seen_at = now()
  WHERE conversation_id = p_conversation AND sender_id <> auth.uid() AND seen_at IS NULL;
END;
$$;


--
-- Name: notify_on_announcement_publish(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_announcement_publish"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if new.status = 'published' and coalesce(old.status::text, '') <> 'published' then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    select p.id, null, 'announcement', new.id, new.title
    from public.profiles p
    where p.account_status = 'active'
      and p.notify_announcements = true
      and (new.target_college_id is null or p.college_id = new.target_college_id)
      and not exists (
        select 1 from public.notifications n
        where n.user_id = p.id and n.type = 'announcement' and n.entity_id = new.id
      );
  end if;
  return null;
end;
$$;


--
-- Name: notify_on_comment(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_comment"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  post_author uuid;
  parent_author uuid;
  uname text;
  pref boolean;
begin
  select username into uname from public.profiles where id = NEW.author_id;

  if NEW.parent_id is not null then
    select author_id into parent_author from public.comments where id = NEW.parent_id;
    if parent_author is not null and parent_author <> NEW.author_id then
      select notify_comments into pref from public.profiles where id = parent_author;
      if coalesce(pref, true) then
        insert into public.notifications (user_id, actor_id, type, entity_id, content)
        values (parent_author, NEW.author_id, 'reply', NEW.post_id,
                coalesce(uname, 'Someone') || ' replied to your comment');
      end if;
    end if;
  end if;

  select author_id into post_author from public.posts where id = NEW.post_id;
  if post_author is not null and post_author <> NEW.author_id
     and post_author is distinct from parent_author then
    select notify_comments into pref from public.profiles where id = post_author;
    if coalesce(pref, true) then
      insert into public.notifications (user_id, actor_id, type, entity_id, content)
      values (post_author, NEW.author_id, 'comment', NEW.post_id,
              coalesce(uname, 'Someone') || ' commented on your post');
    end if;
  end if;

  return null;
end;
$$;


--
-- Name: notify_on_competition_entry_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_competition_entry_status"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    values (
      new.user_id,
      null,
      case when new.status = 'approved' then 'competition_entry_approved' else 'competition_entry_rejected' end,
      new.id,
      case when new.status = 'approved'
        then 'Your competition entry was approved and is now live'
        else 'Your competition entry was not approved'
      end
    );
  end if;
  return new;
end;
$$;


--
-- Name: notify_on_competition_publish(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_competition_publish"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if new.status = 'active' and old.status is distinct from 'active' then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    select p.id, new.created_by, 'competition_new', new.id,
      'New competition: ' || new.title
    from public.profiles p
    where p.account_status = 'active'
      and p.id <> new.created_by;
  end if;
  return new;
end;
$$;


--
-- Name: notify_on_competition_winners(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_competition_winners"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if new.winners_published and not old.winners_published then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    select e.user_id, null, 'competition_winner', new.id,
      'You are a winner in ' || new.title
    from public.competition_entries e
    where e.id = any(new.winner_entry_ids);
  end if;
  return new;
end;
$$;


--
-- Name: notify_on_follow(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_follow"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  uname text;
  pref boolean;
begin
  select notify_follows into pref from public.profiles where id = NEW.following_id;
  if coalesce(pref, true) = false then return null; end if;

  select username into uname from public.profiles where id = NEW.follower_id;

  if NEW.status = 'pending' then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    values (NEW.following_id, NEW.follower_id, 'follow_request', NEW.follower_id,
            coalesce(uname, 'Someone') || ' requested to follow you');
  else
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    values (NEW.following_id, NEW.follower_id, 'follow', NEW.follower_id,
            coalesce(uname, 'Someone') || ' started following you');
  end if;

  return null;
end;
$$;


--
-- Name: notify_on_follow_accepted(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_follow_accepted"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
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


--
-- Name: notify_on_like(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_like"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  post_author uuid;
  uname text;
  pref boolean;
begin
  select author_id into post_author from public.posts where id = NEW.post_id;
  if post_author is null or post_author = NEW.user_id then return null; end if;

  select notify_likes into pref from public.profiles where id = post_author;
  if coalesce(pref, true) = false then return null; end if;

  -- at most one unread like notification per actor per post
  if exists (
    select 1 from public.notifications
    where user_id = post_author and actor_id = NEW.user_id
      and type = 'like' and entity_id = NEW.post_id and is_read = false
  ) then
    return null;
  end if;

  select username into uname from public.profiles where id = NEW.user_id;
  insert into public.notifications (user_id, actor_id, type, entity_id, content)
  values (post_author, NEW.user_id, 'like', NEW.post_id,
          coalesce(uname, 'Someone') || ' liked your post');

  return null;
end;
$$;


--
-- Name: notify_on_mentions(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_mentions"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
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


--
-- Name: notify_on_message(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_message"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  recipient uuid;
  uname text;
  pref boolean;
  existing uuid;
begin
  select case when user1_id = NEW.sender_id then user2_id else user1_id end into recipient
  from public.conversations where id = NEW.conversation_id;
  if recipient is null then return null; end if;

  -- a new message revives a conversation the recipient had removed
  update public.conversations
  set user1_deleted_at = case when user1_id = recipient then null else user1_deleted_at end,
      user2_deleted_at = case when user2_id = recipient then null else user2_deleted_at end,
      last_message_at = NEW.created_at
  where id = NEW.conversation_id;

  select notify_messages into pref from public.profiles where id = recipient;
  if coalesce(pref, true) = false then return null; end if;

  select username into uname from public.profiles where id = NEW.sender_id;

  -- collapse unread message notifications from the same conversation
  select id into existing from public.notifications
  where user_id = recipient and type = 'message'
    and entity_id = NEW.conversation_id and is_read = false
  limit 1;

  if existing is not null then
    update public.notifications
    set content = coalesce(uname, 'Someone') || ' sent you a message',
        actor_id = NEW.sender_id,
        created_at = now()
    where id = existing;
  else
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    values (recipient, NEW.sender_id, 'message', NEW.conversation_id,
            coalesce(uname, 'Someone') || ' sent you a message');
  end if;

  return null;
end;
$$;


--
-- Name: notify_on_verification(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."notify_on_verification"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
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


--
-- Name: protect_profile_privileges(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."protect_profile_privileges"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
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


--
-- Name: publish_announcement("text", "text", "uuid", "public"."announcement_status"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."publish_announcement"("p_title" "text", "p_content" "text", "p_college_id" "uuid" DEFAULT NULL::"uuid", "p_status" "public"."announcement_status" DEFAULT 'published'::"public"."announcement_status") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  aid uuid;
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  INSERT INTO public.announcements (title, content, target_college_id, status, published_at)
  VALUES (p_title, p_content, p_college_id, p_status, now())
  RETURNING id INTO aid;

  IF p_status = 'published' THEN
    INSERT INTO public.notifications (user_id, actor_id, type, entity_id, content)
    SELECT p.id, NULL, 'announcement', aid, p_title
    FROM public.profiles p
    WHERE p.account_status = 'active'
      AND p.notify_announcements = true
      AND (p_college_id IS NULL OR p.college_id = p_college_id);
  END IF;

  INSERT INTO public.activity_logs (actor_id, actor_name, action, target_type, target_id, details)
  VALUES (auth.uid(), 'Owner', 'announcement_published', 'announcement', aid::text, p_title);
  RETURN aid;
END;
$$;


--
-- Name: purge_expired_stories(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."purge_expired_stories"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  DELETE FROM public.stories WHERE expires_at < now() - interval '2 days';
END;
$$;


--
-- Name: record_ad_click("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."record_ad_click"("p_ad_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if auth.uid() is null then return; end if;
  if not exists (
    select 1 from public.advertisements
    where id = p_ad_id and status = 'active' and now() between start_date and end_date
  ) then return; end if;

  insert into public.ad_events (ad_id, user_id, event_type) values (p_ad_id, auth.uid(), 'click');
  update public.advertisements set click_count = click_count + 1 where id = p_ad_id;
end;
$$;


--
-- Name: record_ad_impression("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."record_ad_impression"("p_ad_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if auth.uid() is null then return; end if;
  if not exists (
    select 1 from public.advertisements
    where id = p_ad_id and status = 'active' and now() between start_date and end_date
  ) then return; end if;

  -- one impression per viewer per ad per hour
  if exists (
    select 1 from public.ad_events
    where ad_id = p_ad_id and user_id = auth.uid()
      and event_type = 'impression' and created_at > now() - interval '1 hour'
  ) then return; end if;

  insert into public.ad_events (ad_id, user_id, event_type) values (p_ad_id, auth.uid(), 'impression');
  update public.advertisements set impression_count = impression_count + 1 where id = p_ad_id;
end;
$$;


--
-- Name: record_video_view("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."record_video_view"("p_post_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_uid uuid := auth.uid();
  v_author uuid;
  v_existing public.video_views;
begin
  if v_uid is null then return; end if;

  select author_id into v_author
  from public.posts
  where id = p_post_id and media_type = 'video' and is_removed = false;

  if v_author is null then return; end if;
  if v_author = v_uid then return; end if;

  select * into v_existing
  from public.video_views
  where post_id = p_post_id and viewer_id = v_uid;

  if v_existing.id is null then
    insert into public.video_views (post_id, viewer_id) values (p_post_id, v_uid);
    update public.posts set view_count = view_count + 1 where id = p_post_id;
  else
    update public.video_views set last_viewed_at = now() where id = v_existing.id;
  end if;
end;
$$;


--
-- Name: review_verification("uuid", boolean, "text"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."review_verification"("p_request_id" "uuid", "p_approve" boolean, "p_reason" "text" DEFAULT ''::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  req public.verification_requests;
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  SELECT * INTO req FROM public.verification_requests WHERE id = p_request_id;
  IF req.id IS NULL THEN
    RAISE EXCEPTION 'Request not found';
  END IF;
  UPDATE public.verification_requests
  SET status = CASE WHEN p_approve THEN 'approved'::public.verification_state ELSE 'rejected'::public.verification_state END,
      rejection_reason = CASE WHEN p_approve THEN NULL ELSE NULLIF(p_reason, '') END,
      reviewed_at = now()
  WHERE id = p_request_id;
  UPDATE public.profiles
  SET is_verified = p_approve,
      verification_state = CASE WHEN p_approve THEN 'approved'::public.verification_state ELSE 'rejected'::public.verification_state END
  WHERE id = req.user_id;
  INSERT INTO public.activity_logs (actor_id, actor_name, action, target_type, target_id, details)
  VALUES (auth.uid(), 'Owner', CASE WHEN p_approve THEN 'verification_approved' ELSE 'verification_rejected' END, 'verification', p_request_id::text, COALESCE(p_reason, ''));
END;
$$;


--
-- Name: send_competition_closing_reminders(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."send_competition_closing_reminders"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  insert into public.notifications (user_id, actor_id, type, entity_id, content)
  select distinct e.user_id, null, 'competition_closing', c.id,
    'Voting closes soon for ' || c.title
  from public.competition_entries e
  join public.competitions c on c.id = e.competition_id
  where c.status = 'active'
    and c.end_at between now() and now() + interval '24 hours'
    and not exists (
      select 1 from public.notifications n
      where n.user_id = e.user_id
        and n.type = 'competition_closing'
        and n.entity_id = c.id
    );
end;
$$;


--
-- Name: set_user_status("uuid", "public"."account_status", "text"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."set_user_status"("p_user_id" "uuid", "p_status" "public"."account_status", "p_reason" "text" DEFAULT ''::"text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  IF NOT public.is_owner(auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE public.profiles SET account_status = p_status, status_reason = NULLIF(p_reason, '') WHERE id = p_user_id;
  INSERT INTO public.activity_logs (actor_id, actor_name, action, target_type, target_id, details)
  VALUES (auth.uid(), 'Owner', 'user_status_' || p_status::text, 'user', p_user_id::text, COALESCE(p_reason, ''));
END;
$$;


--
-- Name: sync_comment_count(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."sync_comment_count"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  pid uuid;
BEGIN
  pid := COALESCE(NEW.post_id, OLD.post_id);
  UPDATE public.posts SET comment_count = (SELECT count(*) FROM public.comments WHERE post_id = pid AND is_removed = false) WHERE id = pid;
  RETURN NULL;
END;
$$;


--
-- Name: sync_competition_entry_like_count(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."sync_competition_entry_like_count"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if tg_op = 'INSERT' then
    update public.competition_entries
      set like_count = like_count + 1
      where id = new.entry_id;
    return new;
  end if;
  update public.competition_entries
    set like_count = greatest(0, like_count - 1)
    where id = old.entry_id;
  return old;
end;
$$;


--
-- Name: sync_follow_counts(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."sync_follow_counts"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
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


--
-- Name: sync_post_count(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."sync_post_count"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  author uuid;
BEGIN
  author := COALESCE(NEW.author_id, OLD.author_id);
  UPDATE public.profiles SET posts_count = (SELECT count(*) FROM public.posts WHERE author_id = author AND is_removed = false) WHERE id = author;
  RETURN NULL;
END;
$$;


--
-- Name: sync_post_like_count(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."sync_post_like_count"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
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


--
-- Name: toggle_competition_entry_like("uuid"); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."toggle_competition_entry_like"("p_entry_id" "uuid") RETURNS TABLE("liked" boolean, "like_count" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  v_uid uuid := auth.uid();
  v_entry public.competition_entries;
  v_comp public.competitions;
  v_exists boolean;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'You must be signed in to vote';
  end if;

  select * into v_entry from public.competition_entries where id = p_entry_id;
  if v_entry.id is null then
    raise exception 'Entry not found';
  end if;
  if v_entry.is_removed or v_entry.status <> 'approved' then
    raise exception 'This entry is not open for voting';
  end if;
  if v_entry.user_id = v_uid then
    raise exception 'You cannot vote for your own entry';
  end if;

  select * into v_comp from public.competitions where id = v_entry.competition_id;
  if v_comp.status <> 'active' or now() > v_comp.end_at then
    raise exception 'Voting is closed for this competition';
  end if;

  select exists (
    select 1 from public.competition_entry_likes
    where entry_id = p_entry_id and user_id = v_uid
  ) into v_exists;

  if v_exists then
    delete from public.competition_entry_likes
      where entry_id = p_entry_id and user_id = v_uid;
  else
    insert into public.competition_entry_likes (entry_id, user_id)
      values (p_entry_id, v_uid);
  end if;

  select e.like_count into v_count
  from public.competition_entries e where e.id = p_entry_id;

  return query select not v_exists, v_count;
end;
$$;


--
-- Name: touch_competition_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."touch_competition_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
begin
  new.updated_at := now();
  return new;
end;
$$;


--
-- Name: touch_presence(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION "public"."touch_presence"() RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  UPDATE public.profiles SET is_online = true, last_active_at = now() WHERE id = auth.uid();
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = "heap";

--
-- Name: activity_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."activity_logs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "actor_id" "uuid",
    "actor_name" "text" DEFAULT 'Owner'::"text" NOT NULL,
    "action" "text" NOT NULL,
    "target_type" "text" DEFAULT ''::"text" NOT NULL,
    "target_id" "text" DEFAULT ''::"text" NOT NULL,
    "details" "text" DEFAULT ''::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."activity_logs" ALTER COLUMN "id" SET (pg_attver=101472456);
ALTER TABLE ONLY "public"."activity_logs" ALTER COLUMN "actor_id" SET (pg_attver=101472456);
ALTER TABLE ONLY "public"."activity_logs" ALTER COLUMN "actor_name" SET (pg_attver=101472456);
ALTER TABLE ONLY "public"."activity_logs" ALTER COLUMN "action" SET (pg_attver=101472456);
ALTER TABLE ONLY "public"."activity_logs" ALTER COLUMN "target_type" SET (pg_attver=101472456);
ALTER TABLE ONLY "public"."activity_logs" ALTER COLUMN "target_id" SET (pg_attver=101472456);
ALTER TABLE ONLY "public"."activity_logs" ALTER COLUMN "details" SET (pg_attver=101472456);
ALTER TABLE ONLY "public"."activity_logs" ALTER COLUMN "created_at" SET (pg_attver=101472456);


--
-- Name: ad_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."ad_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "ad_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "event_type" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ad_events_event_type_check" CHECK (("event_type" = ANY (ARRAY['impression'::"text", 'click'::"text"])))
);
ALTER TABLE ONLY "public"."ad_events" ALTER COLUMN "id" SET (pg_attver=2298707880);
ALTER TABLE ONLY "public"."ad_events" ALTER COLUMN "ad_id" SET (pg_attver=2298707880);
ALTER TABLE ONLY "public"."ad_events" ALTER COLUMN "user_id" SET (pg_attver=2298707880);
ALTER TABLE ONLY "public"."ad_events" ALTER COLUMN "event_type" SET (pg_attver=2298707880);
ALTER TABLE ONLY "public"."ad_events" ALTER COLUMN "created_at" SET (pg_attver=2298707880);


--
-- Name: advertisements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."advertisements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "sponsor_name" "text" NOT NULL,
    "description" "text" DEFAULT ''::"text" NOT NULL,
    "media_url" "text",
    "media_type" "public"."ad_media_kind" DEFAULT 'image'::"public"."ad_media_kind" NOT NULL,
    "link_url" "text",
    "placement" "public"."ad_placement" DEFAULT 'home_feed'::"public"."ad_placement" NOT NULL,
    "start_date" timestamp with time zone DEFAULT "now"() NOT NULL,
    "end_date" timestamp with time zone DEFAULT ("now"() + '30 days'::interval) NOT NULL,
    "status" "public"."ad_status" DEFAULT 'draft'::"public"."ad_status" NOT NULL,
    "impression_count" integer DEFAULT 0 NOT NULL,
    "click_count" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "id" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "title" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "sponsor_name" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "description" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "media_url" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "media_type" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "link_url" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "placement" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "start_date" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "end_date" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "status" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "impression_count" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "click_count" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "created_at" SET (pg_attver=2298637392);
ALTER TABLE ONLY "public"."advertisements" ALTER COLUMN "updated_at" SET (pg_attver=2298637392);


--
-- Name: announcements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."announcements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "content" "text" NOT NULL,
    "target_college_id" "uuid",
    "status" "public"."announcement_status" DEFAULT 'published'::"public"."announcement_status" NOT NULL,
    "published_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."announcements" ALTER COLUMN "id" SET (pg_attver=101442904);
ALTER TABLE ONLY "public"."announcements" ALTER COLUMN "title" SET (pg_attver=101442904);
ALTER TABLE ONLY "public"."announcements" ALTER COLUMN "content" SET (pg_attver=101442904);
ALTER TABLE ONLY "public"."announcements" ALTER COLUMN "target_college_id" SET (pg_attver=101442904);
ALTER TABLE ONLY "public"."announcements" ALTER COLUMN "status" SET (pg_attver=101442904);
ALTER TABLE ONLY "public"."announcements" ALTER COLUMN "published_at" SET (pg_attver=101442904);
ALTER TABLE ONLY "public"."announcements" ALTER COLUMN "created_at" SET (pg_attver=101442904);


--
-- Name: blocks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."blocks" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "blocker_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "blocked_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."blocks" ALTER COLUMN "id" SET (pg_attver=101088896);
ALTER TABLE ONLY "public"."blocks" ALTER COLUMN "blocker_id" SET (pg_attver=101088896);
ALTER TABLE ONLY "public"."blocks" ALTER COLUMN "blocked_id" SET (pg_attver=101088896);
ALTER TABLE ONLY "public"."blocks" ALTER COLUMN "created_at" SET (pg_attver=101088896);


--
-- Name: colleges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."colleges" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "short_name" "text",
    "region" "text",
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."colleges" ALTER COLUMN "id" SET (pg_attver=100783328);
ALTER TABLE ONLY "public"."colleges" ALTER COLUMN "name" SET (pg_attver=100783328);
ALTER TABLE ONLY "public"."colleges" ALTER COLUMN "short_name" SET (pg_attver=100783328);
ALTER TABLE ONLY "public"."colleges" ALTER COLUMN "region" SET (pg_attver=100783328);
ALTER TABLE ONLY "public"."colleges" ALTER COLUMN "is_active" SET (pg_attver=100783328);
ALTER TABLE ONLY "public"."colleges" ALTER COLUMN "created_at" SET (pg_attver=100783328);


--
-- Name: comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."comments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "post_id" "uuid" NOT NULL,
    "author_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "parent_id" "uuid",
    "content" "text" NOT NULL,
    "is_removed" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."comments" ALTER COLUMN "id" SET (pg_attver=100978200);
ALTER TABLE ONLY "public"."comments" ALTER COLUMN "post_id" SET (pg_attver=100978200);
ALTER TABLE ONLY "public"."comments" ALTER COLUMN "author_id" SET (pg_attver=100978200);
ALTER TABLE ONLY "public"."comments" ALTER COLUMN "parent_id" SET (pg_attver=100978200);
ALTER TABLE ONLY "public"."comments" ALTER COLUMN "content" SET (pg_attver=100978200);
ALTER TABLE ONLY "public"."comments" ALTER COLUMN "is_removed" SET (pg_attver=100978200);
ALTER TABLE ONLY "public"."comments" ALTER COLUMN "created_at" SET (pg_attver=100978200);


--
-- Name: competition_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."competition_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."competition_categories" ALTER COLUMN "id" SET (pg_attver=7885344912);
ALTER TABLE ONLY "public"."competition_categories" ALTER COLUMN "name" SET (pg_attver=7885344912);
ALTER TABLE ONLY "public"."competition_categories" ALTER COLUMN "slug" SET (pg_attver=7885344912);
ALTER TABLE ONLY "public"."competition_categories" ALTER COLUMN "is_active" SET (pg_attver=7885344912);
ALTER TABLE ONLY "public"."competition_categories" ALTER COLUMN "sort_order" SET (pg_attver=7885344912);
ALTER TABLE ONLY "public"."competition_categories" ALTER COLUMN "created_at" SET (pg_attver=7885344912);


--
-- Name: competition_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."competition_entries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "competition_id" "uuid" NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "media_type" "text" NOT NULL,
    "media_url" "text" NOT NULL,
    "thumbnail_url" "text",
    "caption" "text" DEFAULT ''::"text" NOT NULL,
    "description" "text" DEFAULT ''::"text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "rejection_reason" "text",
    "like_count" integer DEFAULT 0 NOT NULL,
    "is_removed" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "competition_entries_media_type_check" CHECK (("media_type" = ANY (ARRAY['image'::"text", 'video'::"text"]))),
    CONSTRAINT "competition_entries_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "id" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "competition_id" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "user_id" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "media_type" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "media_url" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "thumbnail_url" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "caption" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "description" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "status" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "rejection_reason" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "like_count" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "is_removed" SET (pg_attver=7885475512);
ALTER TABLE ONLY "public"."competition_entries" ALTER COLUMN "created_at" SET (pg_attver=7885475512);


--
-- Name: competition_entry_likes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."competition_entry_likes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "entry_id" "uuid" NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."competition_entry_likes" ALTER COLUMN "id" SET (pg_attver=7885523264);
ALTER TABLE ONLY "public"."competition_entry_likes" ALTER COLUMN "entry_id" SET (pg_attver=7885523264);
ALTER TABLE ONLY "public"."competition_entry_likes" ALTER COLUMN "user_id" SET (pg_attver=7885523264);
ALTER TABLE ONLY "public"."competition_entry_likes" ALTER COLUMN "created_at" SET (pg_attver=7885523264);


--
-- Name: competition_entry_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."competition_entry_reports" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "entry_id" "uuid" NOT NULL,
    "reporter_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "reason" "text" NOT NULL,
    "details" "text" DEFAULT ''::"text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "competition_entry_reports_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'under_review'::"text", 'resolved'::"text", 'rejected'::"text"])))
);
ALTER TABLE ONLY "public"."competition_entry_reports" ALTER COLUMN "id" SET (pg_attver=7885552272);
ALTER TABLE ONLY "public"."competition_entry_reports" ALTER COLUMN "entry_id" SET (pg_attver=7885552272);
ALTER TABLE ONLY "public"."competition_entry_reports" ALTER COLUMN "reporter_id" SET (pg_attver=7885552272);
ALTER TABLE ONLY "public"."competition_entry_reports" ALTER COLUMN "reason" SET (pg_attver=7885552272);
ALTER TABLE ONLY "public"."competition_entry_reports" ALTER COLUMN "details" SET (pg_attver=7885552272);
ALTER TABLE ONLY "public"."competition_entry_reports" ALTER COLUMN "status" SET (pg_attver=7885552272);
ALTER TABLE ONLY "public"."competition_entry_reports" ALTER COLUMN "created_at" SET (pg_attver=7885552272);


--
-- Name: competitions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."competitions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "description" "text" DEFAULT ''::"text" NOT NULL,
    "rules" "text" DEFAULT ''::"text" NOT NULL,
    "cover_image_url" "text",
    "category_id" "uuid",
    "start_at" timestamp with time zone NOT NULL,
    "end_at" timestamp with time zone NOT NULL,
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "is_featured" boolean DEFAULT false NOT NULL,
    "allow_multiple_entries" boolean DEFAULT false NOT NULL,
    "participation_open" boolean DEFAULT true NOT NULL,
    "winners_published" boolean DEFAULT false NOT NULL,
    "winner_entry_ids" "uuid"[] DEFAULT '{}'::"uuid"[] NOT NULL,
    "created_by" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "competitions_dates_check" CHECK (("end_at" > "start_at")),
    CONSTRAINT "competitions_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'active'::"text", 'closed'::"text", 'archived'::"text"])))
);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "id" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "title" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "description" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "rules" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "cover_image_url" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "category_id" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "start_at" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "end_at" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "status" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "is_featured" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "allow_multiple_entries" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "participation_open" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "winners_published" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "winner_entry_ids" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "created_by" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "created_at" SET (pg_attver=7885410760);
ALTER TABLE ONLY "public"."competitions" ALTER COLUMN "updated_at" SET (pg_attver=7885410760);


--
-- Name: conversations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."conversations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user1_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "user2_id" "uuid" NOT NULL,
    "last_message_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user1_deleted_at" timestamp with time zone,
    "user2_deleted_at" timestamp with time zone
);
ALTER TABLE ONLY "public"."conversations" ALTER COLUMN "id" SET (pg_attver=101225448);
ALTER TABLE ONLY "public"."conversations" ALTER COLUMN "user1_id" SET (pg_attver=101225448);
ALTER TABLE ONLY "public"."conversations" ALTER COLUMN "user2_id" SET (pg_attver=101225448);
ALTER TABLE ONLY "public"."conversations" ALTER COLUMN "last_message_at" SET (pg_attver=101225448);
ALTER TABLE ONLY "public"."conversations" ALTER COLUMN "created_at" SET (pg_attver=101225448);
ALTER TABLE ONLY "public"."conversations" ALTER COLUMN "user1_deleted_at" SET (pg_attver=2298478680);
ALTER TABLE ONLY "public"."conversations" ALTER COLUMN "user2_deleted_at" SET (pg_attver=2298485768);

ALTER TABLE ONLY "public"."conversations" REPLICA IDENTITY FULL;


--
-- Name: email_verifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."email_verifications" (
    "user_id" "uuid" NOT NULL,
    "code" "text" NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."email_verifications" ALTER COLUMN "user_id" SET (pg_attver=101542856);
ALTER TABLE ONLY "public"."email_verifications" ALTER COLUMN "code" SET (pg_attver=101542856);
ALTER TABLE ONLY "public"."email_verifications" ALTER COLUMN "expires_at" SET (pg_attver=101542856);
ALTER TABLE ONLY "public"."email_verifications" ALTER COLUMN "created_at" SET (pg_attver=101542856);


--
-- Name: follows; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."follows" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "follower_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "following_id" "uuid" NOT NULL,
    "status" "public"."follow_status" DEFAULT 'accepted'::"public"."follow_status" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."follows" ALTER COLUMN "id" SET (pg_attver=101056440);
ALTER TABLE ONLY "public"."follows" ALTER COLUMN "follower_id" SET (pg_attver=101056440);
ALTER TABLE ONLY "public"."follows" ALTER COLUMN "following_id" SET (pg_attver=101056440);
ALTER TABLE ONLY "public"."follows" ALTER COLUMN "status" SET (pg_attver=101056440);
ALTER TABLE ONLY "public"."follows" ALTER COLUMN "created_at" SET (pg_attver=101056440);


--
-- Name: message_deletions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."message_deletions" (
    "message_id" "uuid" NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "conversation_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."message_deletions" ALTER COLUMN "message_id" SET (pg_attver=14411729584);
ALTER TABLE ONLY "public"."message_deletions" ALTER COLUMN "user_id" SET (pg_attver=14411729584);
ALTER TABLE ONLY "public"."message_deletions" ALTER COLUMN "conversation_id" SET (pg_attver=14411729584);
ALTER TABLE ONLY "public"."message_deletions" ALTER COLUMN "created_at" SET (pg_attver=14411729584);


--
-- Name: messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "conversation_id" "uuid" NOT NULL,
    "sender_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "content" "text" NOT NULL,
    "seen_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "reply_to_id" "uuid",
    "attachment_url" "text",
    "attachment_type" "text",
    "attachment_name" "text",
    "attachment_size" bigint,
    "attachment_mime" "text",
    "attachment_duration_ms" integer,
    "attachment_waveform" "jsonb",
    "deleted_for_everyone_at" timestamp with time zone,
    "is_forwarded" boolean DEFAULT false NOT NULL,
    CONSTRAINT "messages_attachment_duration_check" CHECK ((("attachment_duration_ms" IS NULL) OR ("attachment_duration_ms" >= 0))),
    CONSTRAINT "messages_attachment_pair_check" CHECK (((("attachment_type" IS NULL) AND ("attachment_url" IS NULL)) OR (("attachment_type" IS NOT NULL) AND ("attachment_url" IS NOT NULL)))),
    CONSTRAINT "messages_attachment_type_check" CHECK ((("attachment_type" IS NULL) OR ("attachment_type" = ANY (ARRAY['image'::"text", 'video'::"text", 'document'::"text", 'audio'::"text"])))),
    CONSTRAINT "messages_attachment_waveform_check" CHECK ((("attachment_waveform" IS NULL) OR ("jsonb_typeof"("attachment_waveform") = 'array'::"text")))
);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "id" SET (pg_attver=101259536);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "conversation_id" SET (pg_attver=101259536);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "sender_id" SET (pg_attver=101259536);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "content" SET (pg_attver=101259536);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "seen_at" SET (pg_attver=101259536);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "created_at" SET (pg_attver=101259536);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "reply_to_id" SET (pg_attver=2298502496);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "attachment_url" SET (pg_attver=8858370136);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "attachment_type" SET (pg_attver=8858377696);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "attachment_name" SET (pg_attver=8858378472);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "attachment_size" SET (pg_attver=8858379224);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "attachment_mime" SET (pg_attver=8858387952);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "attachment_duration_ms" SET (pg_attver=14008997496);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "attachment_waveform" SET (pg_attver=14009005864);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "deleted_for_everyone_at" SET (pg_attver=14411677384);
ALTER TABLE ONLY "public"."messages" ALTER COLUMN "is_forwarded" SET (pg_attver=14411685192);

ALTER TABLE ONLY "public"."messages" REPLICA IDENTITY FULL;


--
-- Name: music_tracks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."music_tracks" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "artist" "text" NOT NULL,
    "audio_url" "text" NOT NULL,
    "duration_seconds" integer DEFAULT 20 NOT NULL,
    "license" "text" DEFAULT 'CC0 - original recording'::"text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "genre" "text" DEFAULT 'Afrobeat'::"text" NOT NULL,
    "owner_id" "uuid",
    "is_user_upload" boolean DEFAULT false NOT NULL,
    "file_size" bigint
);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "id" SET (pg_attver=2298556472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "title" SET (pg_attver=2298556472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "artist" SET (pg_attver=2298556472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "audio_url" SET (pg_attver=2298556472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "duration_seconds" SET (pg_attver=2298556472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "license" SET (pg_attver=2298556472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "is_active" SET (pg_attver=2298556472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "created_at" SET (pg_attver=2298556472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "genre" SET (pg_attver=3741364472);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "owner_id" SET (pg_attver=3875561112);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "is_user_upload" SET (pg_attver=3875594096);
ALTER TABLE ONLY "public"."music_tracks" ALTER COLUMN "file_size" SET (pg_attver=3875596256);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "actor_id" "uuid",
    "type" "text" NOT NULL,
    "entity_id" "uuid",
    "content" "text" DEFAULT ''::"text" NOT NULL,
    "is_read" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."notifications" ALTER COLUMN "id" SET (pg_attver=101320248);
ALTER TABLE ONLY "public"."notifications" ALTER COLUMN "user_id" SET (pg_attver=101320248);
ALTER TABLE ONLY "public"."notifications" ALTER COLUMN "actor_id" SET (pg_attver=101320248);
ALTER TABLE ONLY "public"."notifications" ALTER COLUMN "type" SET (pg_attver=101320248);
ALTER TABLE ONLY "public"."notifications" ALTER COLUMN "entity_id" SET (pg_attver=101320248);
ALTER TABLE ONLY "public"."notifications" ALTER COLUMN "content" SET (pg_attver=101320248);
ALTER TABLE ONLY "public"."notifications" ALTER COLUMN "is_read" SET (pg_attver=101320248);
ALTER TABLE ONLY "public"."notifications" ALTER COLUMN "created_at" SET (pg_attver=101320248);


--
-- Name: password_reset_codes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."password_reset_codes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "email" "text" NOT NULL,
    "code" "text" NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "used" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."password_reset_codes" ALTER COLUMN "id" SET (pg_attver=101567800);
ALTER TABLE ONLY "public"."password_reset_codes" ALTER COLUMN "email" SET (pg_attver=101567800);
ALTER TABLE ONLY "public"."password_reset_codes" ALTER COLUMN "code" SET (pg_attver=101567800);
ALTER TABLE ONLY "public"."password_reset_codes" ALTER COLUMN "expires_at" SET (pg_attver=101567800);
ALTER TABLE ONLY "public"."password_reset_codes" ALTER COLUMN "used" SET (pg_attver=101567800);
ALTER TABLE ONLY "public"."password_reset_codes" ALTER COLUMN "created_at" SET (pg_attver=101567800);


--
-- Name: platform_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."platform_settings" (
    "id" integer DEFAULT 1 NOT NULL,
    "site_name" "text" DEFAULT 'MY CHUO'::"text" NOT NULL,
    "tagline" "text" DEFAULT 'Tanzania''s student social network'::"text" NOT NULL,
    "logo_url" "text",
    "registration_open" boolean DEFAULT true NOT NULL,
    "maintenance_mode" boolean DEFAULT false NOT NULL,
    "auto_hide_reported" boolean DEFAULT false NOT NULL,
    "max_post_length" integer DEFAULT 2000 NOT NULL,
    "community_guidelines" "text" DEFAULT ''::"text" NOT NULL,
    "support_email" "text" DEFAULT 'support@mychuo.co.tz'::"text" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "platform_settings_single_row" CHECK (("id" = 1))
);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "id" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "site_name" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "tagline" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "logo_url" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "registration_open" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "maintenance_mode" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "auto_hide_reported" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "max_post_length" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "community_guidelines" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "support_email" SET (pg_attver=101505960);
ALTER TABLE ONLY "public"."platform_settings" ALTER COLUMN "updated_at" SET (pg_attver=101505960);


--
-- Name: post_likes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."post_likes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "post_id" "uuid" NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."post_likes" ALTER COLUMN "id" SET (pg_attver=100950712);
ALTER TABLE ONLY "public"."post_likes" ALTER COLUMN "post_id" SET (pg_attver=100950712);
ALTER TABLE ONLY "public"."post_likes" ALTER COLUMN "user_id" SET (pg_attver=100950712);
ALTER TABLE ONLY "public"."post_likes" ALTER COLUMN "created_at" SET (pg_attver=100950712);


--
-- Name: posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."posts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "author_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "content" "text" DEFAULT ''::"text" NOT NULL,
    "media_url" "text",
    "media_type" "public"."media_kind" DEFAULT 'text'::"public"."media_kind" NOT NULL,
    "like_count" integer DEFAULT 0 NOT NULL,
    "comment_count" integer DEFAULT 0 NOT NULL,
    "share_count" integer DEFAULT 0 NOT NULL,
    "is_removed" boolean DEFAULT false NOT NULL,
    "removed_reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "music_track_id" "uuid",
    "music_start_seconds" integer DEFAULT 0 NOT NULL,
    "music_duration_seconds" integer DEFAULT 15 NOT NULL,
    "view_count" integer DEFAULT 0 NOT NULL,
    "thumbnail_url" "text",
    "music_volume" numeric DEFAULT 1 NOT NULL,
    "thumbnail_version" integer DEFAULT 0 NOT NULL,
    "is_anonymous" boolean DEFAULT false NOT NULL,
    "display_author_id" "uuid" GENERATED ALWAYS AS (
CASE
    WHEN "is_anonymous" THEN NULL::"uuid"
    ELSE "author_id"
END) STORED
);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "id" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "author_id" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "content" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "media_url" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "media_type" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "like_count" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "comment_count" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "share_count" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "is_removed" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "removed_reason" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "created_at" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "updated_at" SET (pg_attver=100901000);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "music_track_id" SET (pg_attver=2298600424);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "music_start_seconds" SET (pg_attver=2298602328);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "music_duration_seconds" SET (pg_attver=2298606096);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "view_count" SET (pg_attver=3741374928);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "thumbnail_url" SET (pg_attver=3875537248);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "music_volume" SET (pg_attver=3875545072);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "thumbnail_version" SET (pg_attver=4429185112);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "is_anonymous" SET (pg_attver=15300857384);
ALTER TABLE ONLY "public"."posts" ALTER COLUMN "display_author_id" SET (pg_attver=15300859848);


--
-- Name: COLUMN "posts"."thumbnail_version"; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN "public"."posts"."thumbnail_version" IS 'Algorithm version used to generate thumbnail_url; lower values are regenerated on next view.';


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "email" "text",
    "username" "text" NOT NULL,
    "college_id" "uuid",
    "bio" "text" DEFAULT ''::"text" NOT NULL,
    "avatar_url" "text",
    "role" "public"."user_role" DEFAULT 'user'::"public"."user_role" NOT NULL,
    "is_verified" boolean DEFAULT false NOT NULL,
    "verification_state" "public"."verification_state" DEFAULT 'none'::"public"."verification_state" NOT NULL,
    "account_status" "public"."account_status" DEFAULT 'active'::"public"."account_status" NOT NULL,
    "status_reason" "text",
    "is_private" boolean DEFAULT false NOT NULL,
    "email_verified" boolean DEFAULT false NOT NULL,
    "followers_count" integer DEFAULT 0 NOT NULL,
    "following_count" integer DEFAULT 0 NOT NULL,
    "posts_count" integer DEFAULT 0 NOT NULL,
    "likes_received" integer DEFAULT 0 NOT NULL,
    "is_online" boolean DEFAULT false NOT NULL,
    "last_active_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "notify_likes" boolean DEFAULT true NOT NULL,
    "notify_comments" boolean DEFAULT true NOT NULL,
    "notify_follows" boolean DEFAULT true NOT NULL,
    "notify_messages" boolean DEFAULT true NOT NULL,
    "notify_announcements" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "id" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "email" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "username" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "college_id" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "bio" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "avatar_url" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "role" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "is_verified" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "verification_state" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "account_status" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "status_reason" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "is_private" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "email_verified" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "followers_count" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "following_count" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "posts_count" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "likes_received" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "is_online" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "last_active_at" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "notify_likes" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "notify_comments" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "notify_follows" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "notify_messages" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "notify_announcements" SET (pg_attver=100817128);
ALTER TABLE ONLY "public"."profiles" ALTER COLUMN "created_at" SET (pg_attver=100817128);


--
-- Name: public_profiles; Type: VIEW; Schema: public; Owner: -
--

CREATE OR REPLACE VIEW "public"."public_profiles" WITH ("security_invoker"='true') AS
 SELECT "id",
    "username",
    "avatar_url",
    "bio",
    "college_id",
    "is_verified",
    "is_private",
    "followers_count",
    "following_count",
    "posts_count",
    "likes_received",
    "created_at"
   FROM "public"."profiles";


--
-- Name: reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."reports" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "reporter_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "target_type" "public"."report_target" NOT NULL,
    "target_id" "uuid" NOT NULL,
    "target_label" "text" DEFAULT ''::"text" NOT NULL,
    "reason" "text" NOT NULL,
    "details" "text" DEFAULT ''::"text" NOT NULL,
    "status" "public"."report_status" DEFAULT 'pending'::"public"."report_status" NOT NULL,
    "resolution_note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "resolved_at" timestamp with time zone
);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "id" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "reporter_id" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "target_type" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "target_id" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "target_label" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "reason" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "details" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "status" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "resolution_note" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "created_at" SET (pg_attver=101403520);
ALTER TABLE ONLY "public"."reports" ALTER COLUMN "resolved_at" SET (pg_attver=101403520);


--
-- Name: saves; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."saves" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "post_id" "uuid" NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."saves" ALTER COLUMN "id" SET (pg_attver=101028008);
ALTER TABLE ONLY "public"."saves" ALTER COLUMN "post_id" SET (pg_attver=101028008);
ALTER TABLE ONLY "public"."saves" ALTER COLUMN "user_id" SET (pg_attver=101028008);
ALTER TABLE ONLY "public"."saves" ALTER COLUMN "created_at" SET (pg_attver=101028008);


--
-- Name: stories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."stories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "author_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "media_url" "text" NOT NULL,
    "media_type" "public"."media_kind" DEFAULT 'image'::"public"."media_kind" NOT NULL,
    "caption" "text" DEFAULT ''::"text" NOT NULL,
    "is_removed" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '24:00:00'::interval) NOT NULL,
    "music_track_id" "uuid",
    "music_start_seconds" integer DEFAULT 0 NOT NULL,
    "music_duration_seconds" integer DEFAULT 15 NOT NULL,
    "music_volume" numeric DEFAULT 1 NOT NULL
);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "id" SET (pg_attver=101116936);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "author_id" SET (pg_attver=101116936);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "media_url" SET (pg_attver=101116936);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "media_type" SET (pg_attver=101116936);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "caption" SET (pg_attver=101116936);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "is_removed" SET (pg_attver=101116936);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "created_at" SET (pg_attver=101116936);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "expires_at" SET (pg_attver=101116936);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "music_track_id" SET (pg_attver=3741319256);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "music_start_seconds" SET (pg_attver=3741326944);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "music_duration_seconds" SET (pg_attver=3741336888);
ALTER TABLE ONLY "public"."stories" ALTER COLUMN "music_volume" SET (pg_attver=3875557696);


--
-- Name: story_reactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."story_reactions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "story_id" "uuid" NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "emoji" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."story_reactions" ALTER COLUMN "id" SET (pg_attver=101190056);
ALTER TABLE ONLY "public"."story_reactions" ALTER COLUMN "story_id" SET (pg_attver=101190056);
ALTER TABLE ONLY "public"."story_reactions" ALTER COLUMN "user_id" SET (pg_attver=101190056);
ALTER TABLE ONLY "public"."story_reactions" ALTER COLUMN "emoji" SET (pg_attver=101190056);
ALTER TABLE ONLY "public"."story_reactions" ALTER COLUMN "created_at" SET (pg_attver=101190056);


--
-- Name: story_views; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."story_views" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "story_id" "uuid" NOT NULL,
    "viewer_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."story_views" ALTER COLUMN "id" SET (pg_attver=101158728);
ALTER TABLE ONLY "public"."story_views" ALTER COLUMN "story_id" SET (pg_attver=101158728);
ALTER TABLE ONLY "public"."story_views" ALTER COLUMN "viewer_id" SET (pg_attver=101158728);
ALTER TABLE ONLY "public"."story_views" ALTER COLUMN "created_at" SET (pg_attver=101158728);


--
-- Name: typing_indicators; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."typing_indicators" (
    "conversation_id" "uuid" NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."typing_indicators" ALTER COLUMN "conversation_id" SET (pg_attver=101296112);
ALTER TABLE ONLY "public"."typing_indicators" ALTER COLUMN "user_id" SET (pg_attver=101296112);
ALTER TABLE ONLY "public"."typing_indicators" ALTER COLUMN "updated_at" SET (pg_attver=101296112);

ALTER TABLE ONLY "public"."typing_indicators" REPLICA IDENTITY FULL;


--
-- Name: verification_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."verification_requests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" DEFAULT "auth"."uid"() NOT NULL,
    "full_name" "text" NOT NULL,
    "student_id" "text" NOT NULL,
    "reason" "text" NOT NULL,
    "document_url" "text",
    "status" "public"."verification_state" DEFAULT 'pending'::"public"."verification_state" NOT NULL,
    "rejection_reason" "text",
    "reviewed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "id" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "user_id" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "full_name" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "student_id" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "reason" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "document_url" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "status" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "rejection_reason" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "reviewed_at" SET (pg_attver=101364728);
ALTER TABLE ONLY "public"."verification_requests" ALTER COLUMN "created_at" SET (pg_attver=101364728);


--
-- Name: video_views; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."video_views" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "post_id" "uuid" NOT NULL,
    "viewer_id" "uuid" NOT NULL,
    "first_viewed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_viewed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "view_count" integer DEFAULT 1 NOT NULL
);
ALTER TABLE ONLY "public"."video_views" ALTER COLUMN "id" SET (pg_attver=3741394744);
ALTER TABLE ONLY "public"."video_views" ALTER COLUMN "post_id" SET (pg_attver=3741394744);
ALTER TABLE ONLY "public"."video_views" ALTER COLUMN "viewer_id" SET (pg_attver=3741394744);
ALTER TABLE ONLY "public"."video_views" ALTER COLUMN "first_viewed_at" SET (pg_attver=3741394744);
ALTER TABLE ONLY "public"."video_views" ALTER COLUMN "last_viewed_at" SET (pg_attver=3741394744);
ALTER TABLE ONLY "public"."video_views" ALTER COLUMN "view_count" SET (pg_attver=3741394744);


--
-- Name: activity_logs activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'activity_logs_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'activity_logs'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."activity_logs"
    ADD CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: ad_events ad_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'ad_events_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'ad_events'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."ad_events"
    ADD CONSTRAINT "ad_events_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: advertisements advertisements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'advertisements_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'advertisements'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."advertisements"
    ADD CONSTRAINT "advertisements_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: announcements announcements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'announcements_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'announcements'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."announcements"
    ADD CONSTRAINT "announcements_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: blocks blocks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'blocks_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'blocks'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: colleges colleges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'colleges_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'colleges'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."colleges"
    ADD CONSTRAINT "colleges_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: comments comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'comments_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'comments'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."comments"
    ADD CONSTRAINT "comments_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_categories_name_key'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_categories"
    ADD CONSTRAINT "competition_categories_name_key" UNIQUE ("name");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_categories_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_categories"
    ADD CONSTRAINT "competition_categories_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_categories_slug_key'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_categories"
    ADD CONSTRAINT "competition_categories_slug_key" UNIQUE ("slug");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entries_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entries"
    ADD CONSTRAINT "competition_entries_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entry_likes_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entry_likes"
    ADD CONSTRAINT "competition_entry_likes_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entry_likes_unique'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entry_likes"
    ADD CONSTRAINT "competition_entry_likes_unique" UNIQUE ("entry_id", "user_id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entry_reports_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entry_reports"
    ADD CONSTRAINT "competition_entry_reports_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competitions_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competitions"
    ADD CONSTRAINT "competitions_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: conversations conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'conversations_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'conversations'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: email_verifications email_verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'email_verifications_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'email_verifications'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."email_verifications"
    ADD CONSTRAINT "email_verifications_pkey" PRIMARY KEY ("user_id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: follows follows_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'follows_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'follows'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."follows"
    ADD CONSTRAINT "follows_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: message_deletions message_deletions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'message_deletions_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'message_deletions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."message_deletions"
    ADD CONSTRAINT "message_deletions_pkey" PRIMARY KEY ("message_id", "user_id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'messages_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'messages'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: music_tracks music_tracks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'music_tracks_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'music_tracks'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."music_tracks"
    ADD CONSTRAINT "music_tracks_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'notifications_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'notifications'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: password_reset_codes password_reset_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'password_reset_codes_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'password_reset_codes'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."password_reset_codes"
    ADD CONSTRAINT "password_reset_codes_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: platform_settings platform_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'platform_settings_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'platform_settings'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."platform_settings"
    ADD CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: post_likes post_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'post_likes_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'post_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."post_likes"
    ADD CONSTRAINT "post_likes_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: posts posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'posts_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'posts'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'profiles_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'profiles'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: reports reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'reports_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'reports'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."reports"
    ADD CONSTRAINT "reports_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: saves saves_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'saves_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'saves'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."saves"
    ADD CONSTRAINT "saves_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: stories stories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'stories_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'stories'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."stories"
    ADD CONSTRAINT "stories_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_reactions story_reactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'story_reactions_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'story_reactions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."story_reactions"
    ADD CONSTRAINT "story_reactions_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_views story_views_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'story_views_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'story_views'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."story_views"
    ADD CONSTRAINT "story_views_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: typing_indicators typing_indicators_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'typing_indicators_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'typing_indicators'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."typing_indicators"
    ADD CONSTRAINT "typing_indicators_pkey" PRIMARY KEY ("conversation_id", "user_id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: verification_requests verification_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'verification_requests_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'verification_requests'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."verification_requests"
    ADD CONSTRAINT "verification_requests_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: video_views video_views_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'video_views_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'video_views'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."video_views"
    ADD CONSTRAINT "video_views_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: video_views video_views_post_id_viewer_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'video_views_post_id_viewer_id_key'
      AND n.nspname = 'public'
      AND c.relname = 'video_views'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."video_views"
    ADD CONSTRAINT "video_views_post_id_viewer_id_key" UNIQUE ("post_id", "viewer_id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: activity_logs_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "activity_logs_created_idx" ON "public"."activity_logs" USING "btree" ("created_at" DESC);


--
-- Name: ad_events_ad_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "ad_events_ad_idx" ON "public"."ad_events" USING "btree" ("ad_id", "event_type", "created_at" DESC);


--
-- Name: blocks_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "blocks_unique" ON "public"."blocks" USING "btree" ("blocker_id", "blocked_id");


--
-- Name: colleges_name_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "colleges_name_unique" ON "public"."colleges" USING "btree" ("lower"("name"));


--
-- Name: comments_post_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "comments_post_idx" ON "public"."comments" USING "btree" ("post_id", "created_at");


--
-- Name: competition_entries_competition_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "competition_entries_competition_idx" ON "public"."competition_entries" USING "btree" ("competition_id", "status", "like_count" DESC);


--
-- Name: competition_entries_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "competition_entries_user_idx" ON "public"."competition_entries" USING "btree" ("user_id");


--
-- Name: competition_entry_likes_entry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "competition_entry_likes_entry_idx" ON "public"."competition_entry_likes" USING "btree" ("entry_id");


--
-- Name: competition_entry_likes_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "competition_entry_likes_user_idx" ON "public"."competition_entry_likes" USING "btree" ("user_id");


--
-- Name: competition_entry_reports_entry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "competition_entry_reports_entry_idx" ON "public"."competition_entry_reports" USING "btree" ("entry_id");


--
-- Name: competitions_category_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "competitions_category_idx" ON "public"."competitions" USING "btree" ("category_id");


--
-- Name: competitions_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "competitions_status_idx" ON "public"."competitions" USING "btree" ("status", "start_at" DESC);


--
-- Name: conversations_pair_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "conversations_pair_unique" ON "public"."conversations" USING "btree" (LEAST("user1_id", "user2_id"), GREATEST("user1_id", "user2_id"));


--
-- Name: follows_following_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "follows_following_idx" ON "public"."follows" USING "btree" ("following_id", "status");


--
-- Name: follows_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "follows_unique" ON "public"."follows" USING "btree" ("follower_id", "following_id");


--
-- Name: message_deletions_conversation_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "message_deletions_conversation_idx" ON "public"."message_deletions" USING "btree" ("conversation_id");


--
-- Name: message_deletions_user_conversation_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "message_deletions_user_conversation_idx" ON "public"."message_deletions" USING "btree" ("user_id", "conversation_id");


--
-- Name: messages_attachment_url_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "messages_attachment_url_idx" ON "public"."messages" USING "btree" ("attachment_url") WHERE ("attachment_url" IS NOT NULL);


--
-- Name: messages_conversation_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "messages_conversation_idx" ON "public"."messages" USING "btree" ("conversation_id", "created_at" DESC);


--
-- Name: messages_reply_to_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "messages_reply_to_idx" ON "public"."messages" USING "btree" ("reply_to_id");


--
-- Name: notifications_dedupe_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notifications_dedupe_idx" ON "public"."notifications" USING "btree" ("user_id", "type", "entity_id", "is_read");


--
-- Name: notifications_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "notifications_user_idx" ON "public"."notifications" USING "btree" ("user_id", "created_at" DESC);


--
-- Name: post_likes_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "post_likes_unique" ON "public"."post_likes" USING "btree" ("post_id", "user_id");


--
-- Name: posts_author_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "posts_author_idx" ON "public"."posts" USING "btree" ("author_id", "created_at" DESC);


--
-- Name: posts_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "posts_created_idx" ON "public"."posts" USING "btree" ("created_at" DESC);


--
-- Name: posts_display_author_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "posts_display_author_id_idx" ON "public"."posts" USING "btree" ("display_author_id");


--
-- Name: posts_thumbnail_missing_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "posts_thumbnail_missing_idx" ON "public"."posts" USING "btree" ("id") WHERE (("media_type" = 'video'::"public"."media_kind") AND ("thumbnail_url" IS NULL));


--
-- Name: posts_thumbnail_stale_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "posts_thumbnail_stale_idx" ON "public"."posts" USING "btree" ("id") WHERE (("media_type" = 'video'::"public"."media_kind") AND ("thumbnail_version" < 2));


--
-- Name: profiles_college_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "profiles_college_idx" ON "public"."profiles" USING "btree" ("college_id");


--
-- Name: profiles_email_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "profiles_email_unique" ON "public"."profiles" USING "btree" ("lower"("email"));


--
-- Name: profiles_username_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "profiles_username_unique" ON "public"."profiles" USING "btree" ("lower"("username"));


--
-- Name: reports_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "reports_status_idx" ON "public"."reports" USING "btree" ("status", "created_at" DESC);


--
-- Name: saves_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "saves_unique" ON "public"."saves" USING "btree" ("post_id", "user_id");


--
-- Name: stories_author_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "stories_author_idx" ON "public"."stories" USING "btree" ("author_id", "created_at" DESC);


--
-- Name: stories_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "stories_expiry_idx" ON "public"."stories" USING "btree" ("expires_at");


--
-- Name: story_reactions_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "story_reactions_unique" ON "public"."story_reactions" USING "btree" ("story_id", "user_id");


--
-- Name: story_views_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS "story_views_unique" ON "public"."story_views" USING "btree" ("story_id", "viewer_id");


--
-- Name: verification_requests_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "verification_requests_status_idx" ON "public"."verification_requests" USING "btree" ("status", "created_at" DESC);


--
-- Name: video_views_post_recent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS "video_views_post_recent_idx" ON "public"."video_views" USING "btree" ("post_id", "last_viewed_at" DESC);


--
-- Name: announcements announcements_publish_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "announcements_publish_notify" AFTER UPDATE ON "public"."announcements" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_announcement_publish"();


--
-- Name: comments comments_counter; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "comments_counter" AFTER INSERT OR DELETE OR UPDATE OF "is_removed" ON "public"."comments" FOR EACH ROW EXECUTE FUNCTION "public"."sync_comment_count"();


--
-- Name: comments comments_guard_moderation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "comments_guard_moderation" BEFORE UPDATE ON "public"."comments" FOR EACH ROW EXECUTE FUNCTION "public"."guard_comment_moderation"();


--
-- Name: comments comments_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "comments_notify" AFTER INSERT ON "public"."comments" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_comment"();


--
-- Name: competition_entries competition_entries_notify_status; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "competition_entries_notify_status" AFTER UPDATE ON "public"."competition_entries" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_competition_entry_status"();


--
-- Name: competition_entry_likes competition_entry_likes_sync_count; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "competition_entry_likes_sync_count" AFTER INSERT OR DELETE ON "public"."competition_entry_likes" FOR EACH ROW EXECUTE FUNCTION "public"."sync_competition_entry_like_count"();


--
-- Name: competitions competitions_notify_publish; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "competitions_notify_publish" AFTER UPDATE ON "public"."competitions" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_competition_publish"();


--
-- Name: competitions competitions_notify_winners; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "competitions_notify_winners" AFTER UPDATE ON "public"."competitions" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_competition_winners"();


--
-- Name: competitions competitions_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "competitions_touch_updated_at" BEFORE UPDATE ON "public"."competitions" FOR EACH ROW EXECUTE FUNCTION "public"."touch_competition_updated_at"();


--
-- Name: follows follows_accepted_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "follows_accepted_notify" AFTER UPDATE OF "status" ON "public"."follows" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_follow_accepted"();


--
-- Name: follows follows_counter; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "follows_counter" AFTER INSERT OR DELETE OR UPDATE OF "status" ON "public"."follows" FOR EACH ROW EXECUTE FUNCTION "public"."sync_follow_counts"();


--
-- Name: follows follows_guard_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "follows_guard_insert" BEFORE INSERT ON "public"."follows" FOR EACH ROW EXECUTE FUNCTION "public"."guard_follow_insert"();


--
-- Name: follows follows_guard_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "follows_guard_update" BEFORE UPDATE ON "public"."follows" FOR EACH ROW EXECUTE FUNCTION "public"."guard_follow_update"();


--
-- Name: follows follows_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "follows_notify" AFTER INSERT ON "public"."follows" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_follow"();


--
-- Name: messages messages_guard_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "messages_guard_update" BEFORE UPDATE ON "public"."messages" FOR EACH ROW EXECUTE FUNCTION "public"."guard_message_update"();


--
-- Name: messages messages_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "messages_notify" AFTER INSERT ON "public"."messages" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_message"();


--
-- Name: post_likes post_likes_counter; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "post_likes_counter" AFTER INSERT OR DELETE ON "public"."post_likes" FOR EACH ROW EXECUTE FUNCTION "public"."sync_post_like_count"();


--
-- Name: post_likes post_likes_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "post_likes_notify" AFTER INSERT ON "public"."post_likes" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_like"();


--
-- Name: posts posts_counter; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "posts_counter" AFTER INSERT OR DELETE OR UPDATE OF "is_removed" ON "public"."posts" FOR EACH ROW EXECUTE FUNCTION "public"."sync_post_count"();


--
-- Name: posts posts_guard_moderation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "posts_guard_moderation" BEFORE UPDATE ON "public"."posts" FOR EACH ROW EXECUTE FUNCTION "public"."guard_post_moderation"();


--
-- Name: posts posts_mentions; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "posts_mentions" AFTER INSERT ON "public"."posts" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_mentions"();


--
-- Name: profiles profiles_guard_privileges; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "profiles_guard_privileges" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."guard_profile_privileges"();


--
-- Name: reports reports_guard_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "reports_guard_insert" BEFORE INSERT ON "public"."reports" FOR EACH ROW EXECUTE FUNCTION "public"."guard_report_insert"();


--
-- Name: stories stories_guard_moderation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "stories_guard_moderation" BEFORE UPDATE ON "public"."stories" FOR EACH ROW EXECUTE FUNCTION "public"."guard_story_moderation"();


--
-- Name: verification_requests verification_guard_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "verification_guard_insert" BEFORE INSERT ON "public"."verification_requests" FOR EACH ROW EXECUTE FUNCTION "public"."guard_verification_insert"();


--
-- Name: verification_requests verification_notify; Type: TRIGGER; Schema: public; Owner: -
--

CREATE OR REPLACE TRIGGER "verification_notify" AFTER UPDATE OF "status" ON "public"."verification_requests" FOR EACH ROW EXECUTE FUNCTION "public"."notify_on_verification"();


--
-- Name: activity_logs activity_logs_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'activity_logs_actor_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'activity_logs'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."activity_logs"
    ADD CONSTRAINT "activity_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: ad_events ad_events_ad_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'ad_events_ad_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'ad_events'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."ad_events"
    ADD CONSTRAINT "ad_events_ad_id_fkey" FOREIGN KEY ("ad_id") REFERENCES "public"."advertisements"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: announcements announcements_target_college_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'announcements_target_college_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'announcements'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."announcements"
    ADD CONSTRAINT "announcements_target_college_id_fkey" FOREIGN KEY ("target_college_id") REFERENCES "public"."colleges"("id") ON DELETE SET NULL;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: blocks blocks_blocked_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'blocks_blocked_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'blocks'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: blocks blocks_blocker_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'blocks_blocker_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'blocks'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."blocks"
    ADD CONSTRAINT "blocks_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: comments comments_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'comments_author_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'comments'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."comments"
    ADD CONSTRAINT "comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: comments comments_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'comments_parent_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'comments'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."comments"
    ADD CONSTRAINT "comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."comments"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: comments comments_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'comments_post_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'comments'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."comments"
    ADD CONSTRAINT "comments_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_competition_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entries_competition_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entries"
    ADD CONSTRAINT "competition_entries_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entries_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entries"
    ADD CONSTRAINT "competition_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entry_likes_entry_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entry_likes"
    ADD CONSTRAINT "competition_entry_likes_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "public"."competition_entries"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entry_likes_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entry_likes"
    ADD CONSTRAINT "competition_entry_likes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_entry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entry_reports_entry_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entry_reports"
    ADD CONSTRAINT "competition_entry_reports_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "public"."competition_entries"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_reporter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competition_entry_reports_reporter_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competition_entry_reports"
    ADD CONSTRAINT "competition_entry_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competitions_category_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competitions"
    ADD CONSTRAINT "competitions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."competition_categories"("id") ON DELETE SET NULL;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'competitions_created_by_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."competitions"
    ADD CONSTRAINT "competitions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: conversations conversations_user1_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'conversations_user1_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'conversations'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_user1_id_fkey" FOREIGN KEY ("user1_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: conversations conversations_user2_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'conversations_user2_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'conversations'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_user2_id_fkey" FOREIGN KEY ("user2_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: email_verifications email_verifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'email_verifications_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'email_verifications'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."email_verifications"
    ADD CONSTRAINT "email_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: follows follows_follower_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'follows_follower_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'follows'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."follows"
    ADD CONSTRAINT "follows_follower_id_fkey" FOREIGN KEY ("follower_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: follows follows_following_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'follows_following_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'follows'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."follows"
    ADD CONSTRAINT "follows_following_id_fkey" FOREIGN KEY ("following_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: message_deletions message_deletions_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'message_deletions_conversation_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'message_deletions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."message_deletions"
    ADD CONSTRAINT "message_deletions_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: message_deletions message_deletions_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'message_deletions_message_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'message_deletions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."message_deletions"
    ADD CONSTRAINT "message_deletions_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: message_deletions message_deletions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'message_deletions_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'message_deletions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."message_deletions"
    ADD CONSTRAINT "message_deletions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: messages messages_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'messages_conversation_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'messages'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: messages messages_reply_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'messages_reply_to_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'messages'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_reply_to_id_fkey" FOREIGN KEY ("reply_to_id") REFERENCES "public"."messages"("id") ON DELETE SET NULL;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: messages messages_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'messages_sender_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'messages'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."messages"
    ADD CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: music_tracks music_tracks_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'music_tracks_owner_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'music_tracks'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."music_tracks"
    ADD CONSTRAINT "music_tracks_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: notifications notifications_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'notifications_actor_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'notifications'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'notifications_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'notifications'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: post_likes post_likes_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'post_likes_post_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'post_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."post_likes"
    ADD CONSTRAINT "post_likes_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: post_likes post_likes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'post_likes_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'post_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."post_likes"
    ADD CONSTRAINT "post_likes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: posts posts_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'posts_author_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'posts'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: posts posts_display_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'posts_display_author_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'posts'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_display_author_id_fkey" FOREIGN KEY ("display_author_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: posts posts_music_track_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'posts_music_track_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'posts'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."posts"
    ADD CONSTRAINT "posts_music_track_id_fkey" FOREIGN KEY ("music_track_id") REFERENCES "public"."music_tracks"("id") ON DELETE SET NULL;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: profiles profiles_college_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'profiles_college_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'profiles'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_college_id_fkey" FOREIGN KEY ("college_id") REFERENCES "public"."colleges"("id") ON DELETE SET NULL;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'profiles_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'profiles'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: reports reports_reporter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'reports_reporter_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'reports'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."reports"
    ADD CONSTRAINT "reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: saves saves_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'saves_post_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'saves'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."saves"
    ADD CONSTRAINT "saves_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: saves saves_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'saves_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'saves'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."saves"
    ADD CONSTRAINT "saves_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: stories stories_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'stories_author_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'stories'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."stories"
    ADD CONSTRAINT "stories_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: stories stories_music_track_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'stories_music_track_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'stories'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."stories"
    ADD CONSTRAINT "stories_music_track_id_fkey" FOREIGN KEY ("music_track_id") REFERENCES "public"."music_tracks"("id") ON DELETE SET NULL;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_reactions story_reactions_story_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'story_reactions_story_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'story_reactions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."story_reactions"
    ADD CONSTRAINT "story_reactions_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_reactions story_reactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'story_reactions_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'story_reactions'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."story_reactions"
    ADD CONSTRAINT "story_reactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_views story_views_story_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'story_views_story_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'story_views'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."story_views"
    ADD CONSTRAINT "story_views_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_views story_views_viewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'story_views_viewer_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'story_views'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."story_views"
    ADD CONSTRAINT "story_views_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: typing_indicators typing_indicators_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'typing_indicators_conversation_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'typing_indicators'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."typing_indicators"
    ADD CONSTRAINT "typing_indicators_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: typing_indicators typing_indicators_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'typing_indicators_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'typing_indicators'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."typing_indicators"
    ADD CONSTRAINT "typing_indicators_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: verification_requests verification_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'verification_requests_user_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'verification_requests'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."verification_requests"
    ADD CONSTRAINT "verification_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: video_views video_views_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'video_views_post_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'video_views'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."video_views"
    ADD CONSTRAINT "video_views_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: video_views video_views_viewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'video_views_viewer_id_fkey'
      AND n.nspname = 'public'
      AND c.relname = 'video_views'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."video_views"
    ADD CONSTRAINT "video_views_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: activity_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."activity_logs" ENABLE ROW LEVEL SECURITY;

--
-- Name: activity_logs activity_logs_insert_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'activity_logs_insert_owner'
      AND n.nspname = 'public'
      AND c.relname = 'activity_logs'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "activity_logs_insert_owner" ON "public"."activity_logs" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: activity_logs activity_logs_select_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'activity_logs_select_owner'
      AND n.nspname = 'public'
      AND c.relname = 'activity_logs'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "activity_logs_select_owner" ON "public"."activity_logs" FOR SELECT TO "authenticated" USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: ad_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."ad_events" ENABLE ROW LEVEL SECURITY;

--
-- Name: ad_events ad_events_select_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ad_events_select_owner'
      AND n.nspname = 'public'
      AND c.relname = 'ad_events'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "ad_events_select_owner" ON "public"."ad_events" FOR SELECT USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: advertisements ads_delete_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ads_delete_owner'
      AND n.nspname = 'public'
      AND c.relname = 'advertisements'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "ads_delete_owner" ON "public"."advertisements" FOR DELETE USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: advertisements ads_insert_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ads_insert_owner'
      AND n.nspname = 'public'
      AND c.relname = 'advertisements'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "ads_insert_owner" ON "public"."advertisements" FOR INSERT WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: advertisements ads_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ads_select'
      AND n.nspname = 'public'
      AND c.relname = 'advertisements'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "ads_select" ON "public"."advertisements" FOR SELECT USING (("public"."is_owner"("auth"."uid"()) OR (("status" = 'active'::"public"."ad_status") AND (("now"() >= "start_date") AND ("now"() <= "end_date")))));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: advertisements ads_update_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ads_update_owner'
      AND n.nspname = 'public'
      AND c.relname = 'advertisements'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "ads_update_owner" ON "public"."advertisements" FOR UPDATE USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: advertisements; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."advertisements" ENABLE ROW LEVEL SECURITY;

--
-- Name: announcements; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."announcements" ENABLE ROW LEVEL SECURITY;

--
-- Name: announcements announcements_delete_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'announcements_delete_owner'
      AND n.nspname = 'public'
      AND c.relname = 'announcements'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "announcements_delete_owner" ON "public"."announcements" FOR DELETE TO "authenticated" USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: announcements announcements_insert_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'announcements_insert_owner'
      AND n.nspname = 'public'
      AND c.relname = 'announcements'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "announcements_insert_owner" ON "public"."announcements" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: announcements announcements_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'announcements_select'
      AND n.nspname = 'public'
      AND c.relname = 'announcements'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "announcements_select" ON "public"."announcements" FOR SELECT TO "authenticated" USING (("public"."is_owner"("auth"."uid"()) OR (("status" = 'published'::"public"."announcement_status") AND (("target_college_id" IS NULL) OR ("target_college_id" = ( SELECT "profiles"."college_id"
   FROM "public"."profiles"
  WHERE ("profiles"."id" = "auth"."uid"())))))));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: announcements announcements_update_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'announcements_update_owner'
      AND n.nspname = 'public'
      AND c.relname = 'announcements'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "announcements_update_owner" ON "public"."announcements" FOR UPDATE TO "authenticated" USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: blocks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."blocks" ENABLE ROW LEVEL SECURITY;

--
-- Name: blocks blocks_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'blocks_delete'
      AND n.nspname = 'public'
      AND c.relname = 'blocks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "blocks_delete" ON "public"."blocks" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "blocker_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: blocks blocks_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'blocks_insert'
      AND n.nspname = 'public'
      AND c.relname = 'blocks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "blocks_insert" ON "public"."blocks" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "blocker_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: blocks blocks_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'blocks_select'
      AND n.nspname = 'public'
      AND c.relname = 'blocks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "blocks_select" ON "public"."blocks" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "blocker_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: colleges; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."colleges" ENABLE ROW LEVEL SECURITY;

--
-- Name: colleges colleges_delete_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'colleges_delete_owner'
      AND n.nspname = 'public'
      AND c.relname = 'colleges'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "colleges_delete_owner" ON "public"."colleges" FOR DELETE TO "authenticated" USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: colleges colleges_insert_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'colleges_insert_owner'
      AND n.nspname = 'public'
      AND c.relname = 'colleges'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "colleges_insert_owner" ON "public"."colleges" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: colleges colleges_select_anon; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'colleges_select_anon'
      AND n.nspname = 'public'
      AND c.relname = 'colleges'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "colleges_select_anon" ON "public"."colleges" FOR SELECT TO "anon" USING (("is_active" = true));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: colleges colleges_select_auth; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'colleges_select_auth'
      AND n.nspname = 'public'
      AND c.relname = 'colleges'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "colleges_select_auth" ON "public"."colleges" FOR SELECT TO "authenticated" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: colleges colleges_update_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'colleges_update_owner'
      AND n.nspname = 'public'
      AND c.relname = 'colleges'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "colleges_update_owner" ON "public"."colleges" FOR UPDATE TO "authenticated" USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: comments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."comments" ENABLE ROW LEVEL SECURITY;

--
-- Name: comments comments_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'comments_delete'
      AND n.nspname = 'public'
      AND c.relname = 'comments'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "comments_delete" ON "public"."comments" FOR DELETE TO "authenticated" USING ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: comments comments_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'comments_insert'
      AND n.nspname = 'public'
      AND c.relname = 'comments'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "comments_insert" ON "public"."comments" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "author_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: comments comments_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'comments_select'
      AND n.nspname = 'public'
      AND c.relname = 'comments'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "comments_select" ON "public"."comments" FOR SELECT TO "authenticated" USING (((("is_removed" = false) AND (EXISTS ( SELECT 1
   FROM "public"."posts" "p"
  WHERE (("p"."id" = "comments"."post_id") AND ("p"."is_removed" = false) AND "public"."can_view_profile"("auth"."uid"(), "p"."author_id"))))) OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: comments comments_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'comments_update'
      AND n.nspname = 'public'
      AND c.relname = 'comments'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "comments_update" ON "public"."comments" FOR UPDATE TO "authenticated" USING ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"()))) WITH CHECK ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."competition_categories" ENABLE ROW LEVEL SECURITY;

--
-- Name: competition_categories competition_categories_anon_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_categories_anon_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_categories_anon_delete" ON "public"."competition_categories" FOR DELETE TO "anon" USING (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_anon_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_categories_anon_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_categories_anon_insert" ON "public"."competition_categories" FOR INSERT TO "anon" WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_anon_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_categories_anon_read'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_categories_anon_read" ON "public"."competition_categories" FOR SELECT TO "anon" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_anon_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_categories_anon_update'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_categories_anon_update" ON "public"."competition_categories" FOR UPDATE TO "anon" USING (false) WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_auth_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_categories_auth_read'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_categories_auth_read" ON "public"."competition_categories" FOR SELECT TO "authenticated" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_owner_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_categories_owner_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_categories_owner_delete" ON "public"."competition_categories" FOR DELETE TO "authenticated" USING ("public"."is_competition_owner"());
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_owner_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_categories_owner_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_categories_owner_insert" ON "public"."competition_categories" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_competition_owner"());
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_categories competition_categories_owner_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_categories_owner_update'
      AND n.nspname = 'public'
      AND c.relname = 'competition_categories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_categories_owner_update" ON "public"."competition_categories" FOR UPDATE TO "authenticated" USING ("public"."is_competition_owner"()) WITH CHECK ("public"."is_competition_owner"());
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."competition_entries" ENABLE ROW LEVEL SECURITY;

--
-- Name: competition_entries competition_entries_anon_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entries_anon_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entries_anon_delete" ON "public"."competition_entries" FOR DELETE TO "anon" USING (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_anon_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entries_anon_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entries_anon_insert" ON "public"."competition_entries" FOR INSERT TO "anon" WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_anon_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entries_anon_read'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entries_anon_read" ON "public"."competition_entries" FOR SELECT TO "anon" USING ((("status" = 'approved'::"text") AND ("is_removed" = false)));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_anon_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entries_anon_update'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entries_anon_update" ON "public"."competition_entries" FOR UPDATE TO "anon" USING (false) WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_auth_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entries_auth_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entries_auth_delete" ON "public"."competition_entries" FOR DELETE TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR "public"."is_competition_owner"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_auth_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entries_auth_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entries_auth_insert" ON "public"."competition_entries" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) AND (EXISTS ( SELECT 1
   FROM "public"."competitions" "c"
  WHERE (("c"."id" = "competition_entries"."competition_id") AND ("c"."status" = 'active'::"text") AND "c"."participation_open" AND (("now"() >= "c"."start_at") AND ("now"() <= "c"."end_at")))))));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_auth_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entries_auth_read'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entries_auth_read" ON "public"."competition_entries" FOR SELECT TO "authenticated" USING (((("status" = 'approved'::"text") AND ("is_removed" = false)) OR ("user_id" = "auth"."uid"()) OR "public"."is_competition_owner"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entries competition_entries_auth_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entries_auth_update'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entries'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entries_auth_update" ON "public"."competition_entries" FOR UPDATE TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR "public"."is_competition_owner"())) WITH CHECK ((("user_id" = "auth"."uid"()) OR "public"."is_competition_owner"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."competition_entry_likes" ENABLE ROW LEVEL SECURITY;

--
-- Name: competition_entry_likes competition_entry_likes_anon_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_likes_anon_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_likes_anon_delete" ON "public"."competition_entry_likes" FOR DELETE TO "anon" USING (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_anon_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_likes_anon_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_likes_anon_insert" ON "public"."competition_entry_likes" FOR INSERT TO "anon" WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_anon_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_likes_anon_read'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_likes_anon_read" ON "public"."competition_entry_likes" FOR SELECT TO "anon" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_anon_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_likes_anon_update'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_likes_anon_update" ON "public"."competition_entry_likes" FOR UPDATE TO "anon" USING (false) WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_auth_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_likes_auth_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_likes_auth_delete" ON "public"."competition_entry_likes" FOR DELETE TO "authenticated" USING (("user_id" = "auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_auth_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_likes_auth_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_likes_auth_insert" ON "public"."competition_entry_likes" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) AND (EXISTS ( SELECT 1
   FROM ("public"."competition_entries" "e"
     JOIN "public"."competitions" "c" ON (("c"."id" = "e"."competition_id")))
  WHERE (("e"."id" = "competition_entry_likes"."entry_id") AND ("e"."status" = 'approved'::"text") AND ("e"."is_removed" = false) AND ("e"."user_id" <> "auth"."uid"()) AND ("c"."status" = 'active'::"text") AND ("now"() <= "c"."end_at"))))));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_likes competition_entry_likes_auth_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_likes_auth_read'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_likes_auth_read" ON "public"."competition_entry_likes" FOR SELECT TO "authenticated" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."competition_entry_reports" ENABLE ROW LEVEL SECURITY;

--
-- Name: competition_entry_reports competition_entry_reports_anon_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_reports_anon_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_reports_anon_delete" ON "public"."competition_entry_reports" FOR DELETE TO "anon" USING (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_anon_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_reports_anon_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_reports_anon_insert" ON "public"."competition_entry_reports" FOR INSERT TO "anon" WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_anon_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_reports_anon_read'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_reports_anon_read" ON "public"."competition_entry_reports" FOR SELECT TO "anon" USING (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_anon_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_reports_anon_update'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_reports_anon_update" ON "public"."competition_entry_reports" FOR UPDATE TO "anon" USING (false) WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_auth_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_reports_auth_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_reports_auth_insert" ON "public"."competition_entry_reports" FOR INSERT TO "authenticated" WITH CHECK (("reporter_id" = "auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_auth_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_reports_auth_read'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_reports_auth_read" ON "public"."competition_entry_reports" FOR SELECT TO "authenticated" USING ((("reporter_id" = "auth"."uid"()) OR "public"."is_competition_owner"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_owner_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_reports_owner_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_reports_owner_delete" ON "public"."competition_entry_reports" FOR DELETE TO "authenticated" USING ("public"."is_competition_owner"());
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competition_entry_reports competition_entry_reports_owner_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competition_entry_reports_owner_update'
      AND n.nspname = 'public'
      AND c.relname = 'competition_entry_reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competition_entry_reports_owner_update" ON "public"."competition_entry_reports" FOR UPDATE TO "authenticated" USING ("public"."is_competition_owner"()) WITH CHECK ("public"."is_competition_owner"());
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."competitions" ENABLE ROW LEVEL SECURITY;

--
-- Name: competitions competitions_anon_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_anon_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competitions_anon_delete" ON "public"."competitions" FOR DELETE TO "anon" USING (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_anon_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_anon_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competitions_anon_insert" ON "public"."competitions" FOR INSERT TO "anon" WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_anon_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_anon_read'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competitions_anon_read" ON "public"."competitions" FOR SELECT TO "anon" USING (("status" <> 'draft'::"text"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_anon_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_anon_update'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competitions_anon_update" ON "public"."competitions" FOR UPDATE TO "anon" USING (false) WITH CHECK (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_auth_read; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_auth_read'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competitions_auth_read" ON "public"."competitions" FOR SELECT TO "authenticated" USING ((("status" <> 'draft'::"text") OR "public"."is_competition_owner"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_owner_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_owner_delete'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competitions_owner_delete" ON "public"."competitions" FOR DELETE TO "authenticated" USING ("public"."is_competition_owner"());
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_owner_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_owner_insert'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competitions_owner_insert" ON "public"."competitions" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_competition_owner"());
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: competitions competitions_owner_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_owner_update'
      AND n.nspname = 'public'
      AND c.relname = 'competitions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "competitions_owner_update" ON "public"."competitions" FOR UPDATE TO "authenticated" USING ("public"."is_competition_owner"()) WITH CHECK ("public"."is_competition_owner"());
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: conversations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."conversations" ENABLE ROW LEVEL SECURITY;

--
-- Name: conversations conversations_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'conversations_insert'
      AND n.nspname = 'public'
      AND c.relname = 'conversations'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "conversations_insert" ON "public"."conversations" FOR INSERT TO "authenticated" WITH CHECK ((("auth"."uid"() = "user1_id") OR ("auth"."uid"() = "user2_id")));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: conversations conversations_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'conversations_select'
      AND n.nspname = 'public'
      AND c.relname = 'conversations'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "conversations_select" ON "public"."conversations" FOR SELECT TO "authenticated" USING ((("auth"."uid"() = "user1_id") OR ("auth"."uid"() = "user2_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: conversations conversations_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'conversations_update'
      AND n.nspname = 'public'
      AND c.relname = 'conversations'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "conversations_update" ON "public"."conversations" FOR UPDATE TO "authenticated" USING ((("auth"."uid"() = "user1_id") OR ("auth"."uid"() = "user2_id"))) WITH CHECK ((("auth"."uid"() = "user1_id") OR ("auth"."uid"() = "user2_id")));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: email_verifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."email_verifications" ENABLE ROW LEVEL SECURITY;

--
-- Name: follows; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."follows" ENABLE ROW LEVEL SECURITY;

--
-- Name: follows follows_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'follows_delete'
      AND n.nspname = 'public'
      AND c.relname = 'follows'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "follows_delete" ON "public"."follows" FOR DELETE TO "authenticated" USING ((("auth"."uid"() = "follower_id") OR ("auth"."uid"() = "following_id")));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: follows follows_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'follows_insert'
      AND n.nspname = 'public'
      AND c.relname = 'follows'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "follows_insert" ON "public"."follows" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "follower_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: follows follows_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'follows_select'
      AND n.nspname = 'public'
      AND c.relname = 'follows'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "follows_select" ON "public"."follows" FOR SELECT TO "authenticated" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: follows follows_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'follows_update'
      AND n.nspname = 'public'
      AND c.relname = 'follows'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "follows_update" ON "public"."follows" FOR UPDATE TO "authenticated" USING ((("auth"."uid"() = "following_id") OR ("auth"."uid"() = "follower_id"))) WITH CHECK ((("auth"."uid"() = "following_id") OR ("auth"."uid"() = "follower_id")));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: message_deletions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."message_deletions" ENABLE ROW LEVEL SECURITY;

--
-- Name: message_deletions message_deletions_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'message_deletions_delete'
      AND n.nspname = 'public'
      AND c.relname = 'message_deletions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "message_deletions_delete" ON "public"."message_deletions" FOR DELETE TO "authenticated" USING (("user_id" = "auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: message_deletions message_deletions_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'message_deletions_insert'
      AND n.nspname = 'public'
      AND c.relname = 'message_deletions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "message_deletions_insert" ON "public"."message_deletions" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) AND "public"."is_conversation_participant"("conversation_id", "auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: message_deletions message_deletions_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'message_deletions_owner'
      AND n.nspname = 'public'
      AND c.relname = 'message_deletions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "message_deletions_owner" ON "public"."message_deletions" TO "authenticated" USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: message_deletions message_deletions_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'message_deletions_select'
      AND n.nspname = 'public'
      AND c.relname = 'message_deletions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "message_deletions_select" ON "public"."message_deletions" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."messages" ENABLE ROW LEVEL SECURITY;

--
-- Name: messages messages_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'messages_insert'
      AND n.nspname = 'public'
      AND c.relname = 'messages'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "messages_insert" ON "public"."messages" FOR INSERT TO "authenticated" WITH CHECK ((("auth"."uid"() = "sender_id") AND "public"."is_conversation_participant"("conversation_id", "auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: messages messages_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'messages_select'
      AND n.nspname = 'public'
      AND c.relname = 'messages'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "messages_select" ON "public"."messages" FOR SELECT TO "authenticated" USING (("public"."is_conversation_participant"("conversation_id", "auth"."uid"()) OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: messages messages_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'messages_update'
      AND n.nspname = 'public'
      AND c.relname = 'messages'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "messages_update" ON "public"."messages" FOR UPDATE TO "authenticated" USING ((("sender_id" = "auth"."uid"()) AND "public"."is_conversation_participant"("conversation_id", "auth"."uid"()))) WITH CHECK ((("sender_id" = "auth"."uid"()) AND "public"."is_conversation_participant"("conversation_id", "auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: music_tracks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."music_tracks" ENABLE ROW LEVEL SECURITY;

--
-- Name: music_tracks music_tracks user delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music_tracks user delete'
      AND n.nspname = 'public'
      AND c.relname = 'music_tracks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "music_tracks user delete" ON "public"."music_tracks" FOR DELETE TO "authenticated" USING (("owner_id" = "auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: music_tracks music_tracks user insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music_tracks user insert'
      AND n.nspname = 'public'
      AND c.relname = 'music_tracks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "music_tracks user insert" ON "public"."music_tracks" FOR INSERT TO "authenticated" WITH CHECK ((("owner_id" = "auth"."uid"()) AND ("is_user_upload" = true)));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: music_tracks music_tracks_delete_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music_tracks_delete_owner'
      AND n.nspname = 'public'
      AND c.relname = 'music_tracks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "music_tracks_delete_owner" ON "public"."music_tracks" FOR DELETE USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: music_tracks music_tracks_insert_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music_tracks_insert_owner'
      AND n.nspname = 'public'
      AND c.relname = 'music_tracks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "music_tracks_insert_owner" ON "public"."music_tracks" FOR INSERT WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: music_tracks music_tracks_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music_tracks_select'
      AND n.nspname = 'public'
      AND c.relname = 'music_tracks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "music_tracks_select" ON "public"."music_tracks" FOR SELECT USING ((("is_active" = true) OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: music_tracks music_tracks_update_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music_tracks_update_owner'
      AND n.nspname = 'public'
      AND c.relname = 'music_tracks'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "music_tracks_update_owner" ON "public"."music_tracks" FOR UPDATE USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;

--
-- Name: notifications notifications_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'notifications_delete'
      AND n.nspname = 'public'
      AND c.relname = 'notifications'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "notifications_delete" ON "public"."notifications" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: notifications notifications_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'notifications_select'
      AND n.nspname = 'public'
      AND c.relname = 'notifications'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "notifications_select" ON "public"."notifications" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: notifications notifications_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'notifications_update'
      AND n.nspname = 'public'
      AND c.relname = 'notifications'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "notifications_update" ON "public"."notifications" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: password_reset_codes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."password_reset_codes" ENABLE ROW LEVEL SECURITY;

--
-- Name: platform_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."platform_settings" ENABLE ROW LEVEL SECURITY;

--
-- Name: post_likes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."post_likes" ENABLE ROW LEVEL SECURITY;

--
-- Name: post_likes post_likes_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'post_likes_delete'
      AND n.nspname = 'public'
      AND c.relname = 'post_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "post_likes_delete" ON "public"."post_likes" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: post_likes post_likes_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'post_likes_insert'
      AND n.nspname = 'public'
      AND c.relname = 'post_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "post_likes_insert" ON "public"."post_likes" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: post_likes post_likes_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'post_likes_select'
      AND n.nspname = 'public'
      AND c.relname = 'post_likes'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "post_likes_select" ON "public"."post_likes" FOR SELECT TO "authenticated" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: posts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."posts" ENABLE ROW LEVEL SECURITY;

--
-- Name: posts posts_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'posts_delete'
      AND n.nspname = 'public'
      AND c.relname = 'posts'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "posts_delete" ON "public"."posts" FOR DELETE TO "authenticated" USING ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: posts posts_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'posts_insert'
      AND n.nspname = 'public'
      AND c.relname = 'posts'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "posts_insert" ON "public"."posts" FOR INSERT TO "authenticated" WITH CHECK ((("auth"."uid"() = "author_id") AND "public"."is_active_user"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: posts posts_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'posts_select'
      AND n.nspname = 'public'
      AND c.relname = 'posts'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "posts_select" ON "public"."posts" FOR SELECT TO "authenticated" USING (((("is_removed" = false) AND "public"."can_view_profile"("auth"."uid"(), "author_id")) OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: posts posts_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'posts_update'
      AND n.nspname = 'public'
      AND c.relname = 'posts'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "posts_update" ON "public"."posts" FOR UPDATE TO "authenticated" USING ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"()))) WITH CHECK ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles profiles_delete_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'profiles_delete_owner'
      AND n.nspname = 'public'
      AND c.relname = 'profiles'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "profiles_delete_owner" ON "public"."profiles" FOR DELETE TO "authenticated" USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: profiles profiles_insert_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'profiles_insert_owner'
      AND n.nspname = 'public'
      AND c.relname = 'profiles'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "profiles_insert_owner" ON "public"."profiles" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: profiles profiles_select_auth; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'profiles_select_auth'
      AND n.nspname = 'public'
      AND c.relname = 'profiles'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "profiles_select_auth" ON "public"."profiles" FOR SELECT TO "authenticated" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: profiles profiles_update_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'profiles_update_owner'
      AND n.nspname = 'public'
      AND c.relname = 'profiles'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "profiles_update_owner" ON "public"."profiles" FOR UPDATE TO "authenticated" USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: profiles profiles_update_self; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'profiles_update_self'
      AND n.nspname = 'public'
      AND c.relname = 'profiles'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "profiles_update_self" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."reports" ENABLE ROW LEVEL SECURITY;

--
-- Name: reports reports_delete_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'reports_delete_owner'
      AND n.nspname = 'public'
      AND c.relname = 'reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "reports_delete_owner" ON "public"."reports" FOR DELETE TO "authenticated" USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: reports reports_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'reports_insert'
      AND n.nspname = 'public'
      AND c.relname = 'reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "reports_insert" ON "public"."reports" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "reporter_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: reports reports_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'reports_select'
      AND n.nspname = 'public'
      AND c.relname = 'reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "reports_select" ON "public"."reports" FOR SELECT TO "authenticated" USING ((("auth"."uid"() = "reporter_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: reports reports_update_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'reports_update_owner'
      AND n.nspname = 'public'
      AND c.relname = 'reports'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "reports_update_owner" ON "public"."reports" FOR UPDATE TO "authenticated" USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: saves; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."saves" ENABLE ROW LEVEL SECURITY;

--
-- Name: saves saves_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'saves_delete'
      AND n.nspname = 'public'
      AND c.relname = 'saves'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "saves_delete" ON "public"."saves" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: saves saves_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'saves_insert'
      AND n.nspname = 'public'
      AND c.relname = 'saves'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "saves_insert" ON "public"."saves" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: saves saves_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'saves_select'
      AND n.nspname = 'public'
      AND c.relname = 'saves'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "saves_select" ON "public"."saves" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: platform_settings settings_select_anon; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'settings_select_anon'
      AND n.nspname = 'public'
      AND c.relname = 'platform_settings'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "settings_select_anon" ON "public"."platform_settings" FOR SELECT TO "anon" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: platform_settings settings_select_auth; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'settings_select_auth'
      AND n.nspname = 'public'
      AND c.relname = 'platform_settings'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "settings_select_auth" ON "public"."platform_settings" FOR SELECT TO "authenticated" USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: platform_settings settings_update_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'settings_update_owner'
      AND n.nspname = 'public'
      AND c.relname = 'platform_settings'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "settings_update_owner" ON "public"."platform_settings" FOR UPDATE TO "authenticated" USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: stories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."stories" ENABLE ROW LEVEL SECURITY;

--
-- Name: stories stories_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'stories_delete'
      AND n.nspname = 'public'
      AND c.relname = 'stories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "stories_delete" ON "public"."stories" FOR DELETE TO "authenticated" USING ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: stories stories_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'stories_insert'
      AND n.nspname = 'public'
      AND c.relname = 'stories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "stories_insert" ON "public"."stories" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "author_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: stories stories_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'stories_select'
      AND n.nspname = 'public'
      AND c.relname = 'stories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "stories_select" ON "public"."stories" FOR SELECT TO "authenticated" USING (((("is_removed" = false) AND ("expires_at" > "now"()) AND "public"."can_view_stories"("auth"."uid"(), "author_id")) OR ("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: stories stories_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'stories_update'
      AND n.nspname = 'public'
      AND c.relname = 'stories'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "stories_update" ON "public"."stories" FOR UPDATE TO "authenticated" USING ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"()))) WITH CHECK ((("auth"."uid"() = "author_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_reactions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."story_reactions" ENABLE ROW LEVEL SECURITY;

--
-- Name: story_reactions story_reactions_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'story_reactions_delete'
      AND n.nspname = 'public'
      AND c.relname = 'story_reactions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "story_reactions_delete" ON "public"."story_reactions" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_reactions story_reactions_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'story_reactions_insert'
      AND n.nspname = 'public'
      AND c.relname = 'story_reactions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "story_reactions_insert" ON "public"."story_reactions" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_reactions story_reactions_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'story_reactions_select'
      AND n.nspname = 'public'
      AND c.relname = 'story_reactions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "story_reactions_select" ON "public"."story_reactions" FOR SELECT TO "authenticated" USING ((("auth"."uid"() = "user_id") OR "public"."is_owner"("auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."stories" "s"
  WHERE (("s"."id" = "story_reactions"."story_id") AND ("s"."author_id" = "auth"."uid"()))))));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_reactions story_reactions_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'story_reactions_update'
      AND n.nspname = 'public'
      AND c.relname = 'story_reactions'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "story_reactions_update" ON "public"."story_reactions" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_views; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."story_views" ENABLE ROW LEVEL SECURITY;

--
-- Name: story_views story_views_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'story_views_insert'
      AND n.nspname = 'public'
      AND c.relname = 'story_views'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "story_views_insert" ON "public"."story_views" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "viewer_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: story_views story_views_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'story_views_select'
      AND n.nspname = 'public'
      AND c.relname = 'story_views'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "story_views_select" ON "public"."story_views" FOR SELECT TO "authenticated" USING ((("auth"."uid"() = "viewer_id") OR "public"."is_owner"("auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."stories" "s"
  WHERE (("s"."id" = "story_views"."story_id") AND ("s"."author_id" = "auth"."uid"()))))));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: typing_indicators typing_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'typing_delete'
      AND n.nspname = 'public'
      AND c.relname = 'typing_indicators'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "typing_delete" ON "public"."typing_indicators" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: typing_indicators; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."typing_indicators" ENABLE ROW LEVEL SECURITY;

--
-- Name: typing_indicators typing_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'typing_insert'
      AND n.nspname = 'public'
      AND c.relname = 'typing_indicators'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "typing_insert" ON "public"."typing_indicators" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: typing_indicators typing_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'typing_select'
      AND n.nspname = 'public'
      AND c.relname = 'typing_indicators'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "typing_select" ON "public"."typing_indicators" FOR SELECT TO "authenticated" USING ("public"."is_conversation_participant"("conversation_id", "auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: typing_indicators typing_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'typing_update'
      AND n.nspname = 'public'
      AND c.relname = 'typing_indicators'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "typing_update" ON "public"."typing_indicators" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: verification_requests verification_delete_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'verification_delete_owner'
      AND n.nspname = 'public'
      AND c.relname = 'verification_requests'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "verification_delete_owner" ON "public"."verification_requests" FOR DELETE TO "authenticated" USING ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: verification_requests verification_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'verification_insert'
      AND n.nspname = 'public'
      AND c.relname = 'verification_requests'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "verification_insert" ON "public"."verification_requests" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: verification_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."verification_requests" ENABLE ROW LEVEL SECURITY;

--
-- Name: verification_requests verification_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'verification_select'
      AND n.nspname = 'public'
      AND c.relname = 'verification_requests'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "verification_select" ON "public"."verification_requests" FOR SELECT TO "authenticated" USING ((("auth"."uid"() = "user_id") OR "public"."is_owner"("auth"."uid"())));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: verification_requests verification_update_owner; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'verification_update_owner'
      AND n.nspname = 'public'
      AND c.relname = 'verification_requests'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "verification_update_owner" ON "public"."verification_requests" FOR UPDATE TO "authenticated" USING ("public"."is_owner"("auth"."uid"())) WITH CHECK ("public"."is_owner"("auth"."uid"()));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: video_views; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."video_views" ENABLE ROW LEVEL SECURITY;

--
-- Name: video_views video_views_select_author; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'video_views_select_author'
      AND n.nspname = 'public'
      AND c.relname = 'video_views'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "video_views_select_author" ON "public"."video_views" FOR SELECT USING (("public"."is_owner"("auth"."uid"()) OR (EXISTS ( SELECT 1
   FROM "public"."posts" "p"
  WHERE (("p"."id" = "video_views"."post_id") AND ("p"."author_id" = "auth"."uid"()))))));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- PostgreSQL database dump complete
--




-- ============================================================
-- SECTION: DIFF FILTER OBJECTS
-- ============================================================
-- Objects that match diff-filter.json but cannot be represented
-- precisely by pg_dump --filter.

-- auth.users trigger: on_auth_user_created
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE NOT t.tgisinternal
      AND t.tgname = 'on_auth_user_created'
      AND n.nspname = 'auth'
      AND c.relname = 'users'
  ) THEN
    EXECUTE 'CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();';
  END IF;
END
$pg_schema_restore$;
-- policy: "ads owner delete" on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ads owner delete'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY "ads owner delete" ON storage.objects AS PERMISSIVE FOR DELETE TO PUBLIC USING (((bucket_id = ''ads''::text) AND public.is_owner(auth.uid())));';
  END IF;
END
$pg_schema_restore$;
-- policy: "ads owner update" on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ads owner update'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY "ads owner update" ON storage.objects AS PERMISSIVE FOR UPDATE TO PUBLIC USING (((bucket_id = ''ads''::text) AND public.is_owner(auth.uid())));';
  END IF;
END
$pg_schema_restore$;
-- policy: "ads owner write" on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ads owner write'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY "ads owner write" ON storage.objects AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (((bucket_id = ''ads''::text) AND public.is_owner(auth.uid())));';
  END IF;
END
$pg_schema_restore$;
-- policy: "ads public read" on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'ads public read'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY "ads public read" ON storage.objects AS PERMISSIVE FOR SELECT TO PUBLIC USING ((bucket_id = ''ads''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: "music owner write" on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music owner write'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY "music owner write" ON storage.objects AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (((bucket_id = ''music''::text) AND public.is_owner(auth.uid())));';
  END IF;
END
$pg_schema_restore$;
-- policy: "music public read" on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music public read'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY "music public read" ON storage.objects AS PERMISSIVE FOR SELECT TO PUBLIC USING ((bucket_id = ''music''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: "music user upload" on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'music user upload'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY "music user upload" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = ''music''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: avatars_auth_delete on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'avatars_auth_delete'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY avatars_auth_delete ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = ''avatars''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: avatars_auth_update on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'avatars_auth_update'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY avatars_auth_update ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = ''avatars''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: avatars_auth_write on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'avatars_auth_write'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY avatars_auth_write ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = ''avatars''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: avatars_public_read on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'avatars_public_read'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY avatars_public_read ON storage.objects AS PERMISSIVE FOR SELECT TO PUBLIC USING ((bucket_id = ''avatars''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: chat_attachments_participant_read on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'chat_attachments_participant_read'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY chat_attachments_participant_read ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = ''chat-attachments''::text) AND (public.can_read_chat_attachment(name) OR (((storage.foldername(name))[1] ~ ''^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$''::text) AND public.is_conversation_participant(((storage.foldername(name))[1])::uuid, auth.uid())))));';
  END IF;
END
$pg_schema_restore$;
-- policy: chat_attachments_sender_delete on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'chat_attachments_sender_delete'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY chat_attachments_sender_delete ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = ''chat-attachments''::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND public.is_conversation_participant(((storage.foldername(name))[1])::uuid)));';
  END IF;
END
$pg_schema_restore$;
-- policy: chat_attachments_sender_write on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'chat_attachments_sender_write'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY chat_attachments_sender_write ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = ''chat-attachments''::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND public.is_conversation_participant(((storage.foldername(name))[1])::uuid)));';
  END IF;
END
$pg_schema_restore$;
-- policy: competitions_auth_delete on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_auth_delete'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY competitions_auth_delete ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING ((bucket_id = ''competitions''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: competitions_auth_update on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_auth_update'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY competitions_auth_update ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING ((bucket_id = ''competitions''::text)) WITH CHECK ((bucket_id = ''competitions''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: competitions_auth_write on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_auth_write'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY competitions_auth_write ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((bucket_id = ''competitions''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: competitions_public_read on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'competitions_public_read'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY competitions_public_read ON storage.objects AS PERMISSIVE FOR SELECT TO PUBLIC USING ((bucket_id = ''competitions''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: posts_auth_delete on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'posts_auth_delete'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY posts_auth_delete ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = ''posts''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: posts_auth_write on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'posts_auth_write'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY posts_auth_write ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = ''posts''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: posts_public_read on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'posts_public_read'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY posts_public_read ON storage.objects AS PERMISSIVE FOR SELECT TO PUBLIC USING ((bucket_id = ''posts''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: stories_auth_delete on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'stories_auth_delete'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY stories_auth_delete ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = ''stories''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: stories_auth_write on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'stories_auth_write'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY stories_auth_write ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = ''stories''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: stories_public_read on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'stories_public_read'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY stories_public_read ON storage.objects AS PERMISSIVE FOR SELECT TO PUBLIC USING ((bucket_id = ''stories''::text));';
  END IF;
END
$pg_schema_restore$;
-- policy: verification_docs_auth_write on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'verification_docs_auth_write'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY verification_docs_auth_write ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = ''verification-docs''::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));';
  END IF;
END
$pg_schema_restore$;
-- policy: verification_docs_owner_read on storage.objects
DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'verification_docs_owner_read'
      AND n.nspname = 'storage'
      AND c.relname = 'objects'
  ) THEN
    EXECUTE 'CREATE POLICY verification_docs_owner_read ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = ''verification-docs''::text) AND (((storage.foldername(name))[1] = (auth.uid())::text) OR public.is_owner(auth.uid()))));';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.comments
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.comments')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.competition_entries
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.competition_entries')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.competition_entries;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.competition_entry_likes
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.competition_entry_likes')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.competition_entry_likes;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.conversations
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.conversations')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.messages
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.messages')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.notifications
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.notifications')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.post_likes
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.post_likes')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.post_likes;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.posts
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.posts')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.profiles
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.profiles')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.reports
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.reports')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.reports;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.stories
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.stories')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.stories;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.typing_indicators
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.typing_indicators')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.typing_indicators;';
  END IF;
END
$pg_schema_restore$;
-- publication table: supabase_realtime -> public.verification_requests
DO $pg_schema_restore$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') AND NOT EXISTS (
    SELECT 1 FROM pg_publication_rel pr
    JOIN pg_publication p ON p.oid = pr.prpubid
    WHERE p.pubname = 'supabase_realtime'
      AND pr.prrelid = to_regclass('public.verification_requests')
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.verification_requests;';
  END IF;
END
$pg_schema_restore$;

-- ============================================================
-- SECTION: STORAGE BUCKETS DATA
-- ============================================================

INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES ('ads', 'ads', NULL, '2026-11-18 05:35:39.492892+00', '2026-11-18 05:35:39.492892+00', 'true', 'false', NULL, NULL, NULL, 'STANDARD') ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "owner" = EXCLUDED."owner", "created_at" = EXCLUDED."created_at", "updated_at" = EXCLUDED."updated_at", "public" = EXCLUDED."public", "avif_autodetection" = EXCLUDED."avif_autodetection", "file_size_limit" = EXCLUDED."file_size_limit", "allowed_mime_types" = EXCLUDED."allowed_mime_types", "owner_id" = EXCLUDED."owner_id", "type" = EXCLUDED."type";
INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES ('avatars', 'avatars', NULL, '2026-11-16 17:42:57.109435+00', '2026-11-16 17:42:57.109435+00', 'true', 'false', '5242880', '{image/jpeg,image/png,image/webp,image/gif}', NULL, 'STANDARD') ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "owner" = EXCLUDED."owner", "created_at" = EXCLUDED."created_at", "updated_at" = EXCLUDED."updated_at", "public" = EXCLUDED."public", "avif_autodetection" = EXCLUDED."avif_autodetection", "file_size_limit" = EXCLUDED."file_size_limit", "allowed_mime_types" = EXCLUDED."allowed_mime_types", "owner_id" = EXCLUDED."owner_id", "type" = EXCLUDED."type";
INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES ('chat-attachments', 'chat-attachments', NULL, '2026-12-07 04:38:35.969268+00', '2026-12-07 04:38:35.969268+00', 'false', 'false', '52428800', '{image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm,video/3gpp,audio/webm,audio/mp4,audio/mpeg,audio/ogg,audio/aac,audio/wav,audio/x-m4a,audio/3gpp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain,text/csv,application/zip}', NULL, 'STANDARD') ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "owner" = EXCLUDED."owner", "created_at" = EXCLUDED."created_at", "updated_at" = EXCLUDED."updated_at", "public" = EXCLUDED."public", "avif_autodetection" = EXCLUDED."avif_autodetection", "file_size_limit" = EXCLUDED."file_size_limit", "allowed_mime_types" = EXCLUDED."allowed_mime_types", "owner_id" = EXCLUDED."owner_id", "type" = EXCLUDED."type";
INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES ('competitions', 'competitions', NULL, '2026-12-06 05:22:19.303646+00', '2026-12-06 05:22:19.303646+00', 'true', 'false', '52428800', '{image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm}', NULL, 'STANDARD') ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "owner" = EXCLUDED."owner", "created_at" = EXCLUDED."created_at", "updated_at" = EXCLUDED."updated_at", "public" = EXCLUDED."public", "avif_autodetection" = EXCLUDED."avif_autodetection", "file_size_limit" = EXCLUDED."file_size_limit", "allowed_mime_types" = EXCLUDED."allowed_mime_types", "owner_id" = EXCLUDED."owner_id", "type" = EXCLUDED."type";
INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES ('music', 'music', NULL, '2026-11-18 05:35:39.492892+00', '2026-11-18 05:35:39.492892+00', 'true', 'false', NULL, NULL, NULL, 'STANDARD') ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "owner" = EXCLUDED."owner", "created_at" = EXCLUDED."created_at", "updated_at" = EXCLUDED."updated_at", "public" = EXCLUDED."public", "avif_autodetection" = EXCLUDED."avif_autodetection", "file_size_limit" = EXCLUDED."file_size_limit", "allowed_mime_types" = EXCLUDED."allowed_mime_types", "owner_id" = EXCLUDED."owner_id", "type" = EXCLUDED."type";
INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES ('posts', 'posts', NULL, '2026-11-16 17:42:57.109435+00', '2026-11-16 17:42:57.109435+00', 'true', 'false', '52428800', '{image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime}', NULL, 'STANDARD') ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "owner" = EXCLUDED."owner", "created_at" = EXCLUDED."created_at", "updated_at" = EXCLUDED."updated_at", "public" = EXCLUDED."public", "avif_autodetection" = EXCLUDED."avif_autodetection", "file_size_limit" = EXCLUDED."file_size_limit", "allowed_mime_types" = EXCLUDED."allowed_mime_types", "owner_id" = EXCLUDED."owner_id", "type" = EXCLUDED."type";
INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES ('stories', 'stories', NULL, '2026-11-16 17:42:57.109435+00', '2026-11-16 17:42:57.109435+00', 'true', 'false', '52428800', '{image/jpeg,image/png,image/webp,video/mp4,video/webm}', NULL, 'STANDARD') ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "owner" = EXCLUDED."owner", "created_at" = EXCLUDED."created_at", "updated_at" = EXCLUDED."updated_at", "public" = EXCLUDED."public", "avif_autodetection" = EXCLUDED."avif_autodetection", "file_size_limit" = EXCLUDED."file_size_limit", "allowed_mime_types" = EXCLUDED."allowed_mime_types", "owner_id" = EXCLUDED."owner_id", "type" = EXCLUDED."type";
INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES ('verification-docs', 'verification-docs', NULL, '2026-11-16 17:42:57.109435+00', '2026-11-16 17:42:57.109435+00', 'false', 'false', '5242880', '{image/jpeg,image/png,image/webp,application/pdf}', NULL, 'STANDARD') ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "owner" = EXCLUDED."owner", "created_at" = EXCLUDED."created_at", "updated_at" = EXCLUDED."updated_at", "public" = EXCLUDED."public", "avif_autodetection" = EXCLUDED."avif_autodetection", "file_size_limit" = EXCLUDED."file_size_limit", "allowed_mime_types" = EXCLUDED."allowed_mime_types", "owner_id" = EXCLUDED."owner_id", "type" = EXCLUDED."type";

-- ============================================================
-- SECTION: CRON JOBS
-- ============================================================
-- 用户自定义 pg_cron 任务。

