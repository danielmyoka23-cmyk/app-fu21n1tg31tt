-- ============ OWNER-ONLY RPCs ============
CREATE OR REPLACE FUNCTION public.log_activity(p_action text, p_target_type text DEFAULT '', p_target_id text DEFAULT '', p_details text DEFAULT '')
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

CREATE OR REPLACE FUNCTION public.set_user_status(p_user_id uuid, p_status public.account_status, p_reason text DEFAULT '')
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

CREATE OR REPLACE FUNCTION public.review_verification(p_request_id uuid, p_approve boolean, p_reason text DEFAULT '')
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

CREATE OR REPLACE FUNCTION public.publish_announcement(p_title text, p_content text, p_college_id uuid DEFAULT NULL, p_status public.announcement_status DEFAULT 'published')
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

-- ============ USER RPCs ============
CREATE OR REPLACE FUNCTION public.increment_share(p_post_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  UPDATE public.posts SET share_count = share_count + 1 WHERE id = p_post_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_or_create_conversation(p_other uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

CREATE OR REPLACE FUNCTION public.mark_conversation_seen(p_conversation uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.is_conversation_participant(p_conversation, auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE public.messages SET seen_at = now()
  WHERE conversation_id = p_conversation AND sender_id <> auth.uid() AND seen_at IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.touch_presence()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  UPDATE public.profiles SET is_online = true, last_active_at = now() WHERE id = auth.uid();
END;
$$;

-- ============ ADMIN ANALYTICS ============
CREATE OR REPLACE FUNCTION public.admin_stats()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

CREATE OR REPLACE FUNCTION public.admin_timeseries(p_days integer DEFAULT 30)
RETURNS TABLE(day date, users bigint, posts bigint, likes bigint, comments bigint, messages bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

CREATE OR REPLACE FUNCTION public.admin_college_distribution()
RETURNS TABLE(college_id uuid, college_name text, students bigint, posts bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

CREATE OR REPLACE FUNCTION public.admin_activity_breakdown()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

-- ============ EXPIRED STORY CLEANUP ============
CREATE OR REPLACE FUNCTION public.purge_expired_stories()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM public.stories WHERE expires_at < now() - interval '2 days';
END;
$$;
