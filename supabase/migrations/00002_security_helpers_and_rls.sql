-- ============ SECURITY DEFINER HELPERS ============
CREATE OR REPLACE FUNCTION public.get_user_role(uid uuid)
RETURNS public.user_role
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$ SELECT role FROM public.profiles WHERE id = uid; $$;

CREATE OR REPLACE FUNCTION public.is_owner(uid uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid AND role = 'owner'); $$;

CREATE OR REPLACE FUNCTION public.is_active_user(uid uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = uid AND account_status = 'active' AND email_verified = true); $$;

CREATE OR REPLACE FUNCTION public.is_following(follower uuid, target uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$ SELECT EXISTS (SELECT 1 FROM public.follows WHERE follower_id = follower AND following_id = target AND status = 'accepted'); $$;

CREATE OR REPLACE FUNCTION public.is_blocked_between(a uuid, b uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$ SELECT EXISTS (SELECT 1 FROM public.blocks WHERE (blocker_id = a AND blocked_id = b) OR (blocker_id = b AND blocked_id = a)); $$;

CREATE OR REPLACE FUNCTION public.can_view_profile(viewer uuid, target uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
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

CREATE OR REPLACE FUNCTION public.is_conversation_participant(conv uuid, uid uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$ SELECT EXISTS (SELECT 1 FROM public.conversations WHERE id = conv AND (user1_id = uid OR user2_id = uid)); $$;

-- ============ ENABLE RLS ON EVERY TABLE ============
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.typing_indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_codes ENABLE ROW LEVEL SECURITY;

-- ============ COLLEGES ============
CREATE POLICY colleges_select_anon ON public.colleges FOR SELECT TO anon USING (is_active = true);
CREATE POLICY colleges_select_auth ON public.colleges FOR SELECT TO authenticated USING (true);
CREATE POLICY colleges_insert_owner ON public.colleges FOR INSERT TO authenticated WITH CHECK (public.is_owner(auth.uid()));
CREATE POLICY colleges_update_owner ON public.colleges FOR UPDATE TO authenticated USING (public.is_owner(auth.uid())) WITH CHECK (public.is_owner(auth.uid()));
CREATE POLICY colleges_delete_owner ON public.colleges FOR DELETE TO authenticated USING (public.is_owner(auth.uid()));

-- ============ PROFILES ============
CREATE POLICY profiles_select_auth ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY profiles_insert_owner ON public.profiles FOR INSERT TO authenticated WITH CHECK (public.is_owner(auth.uid()));
CREATE POLICY profiles_update_self ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY profiles_update_owner ON public.profiles FOR UPDATE TO authenticated USING (public.is_owner(auth.uid())) WITH CHECK (public.is_owner(auth.uid()));
CREATE POLICY profiles_delete_owner ON public.profiles FOR DELETE TO authenticated USING (public.is_owner(auth.uid()));

-- ============ POSTS ============
CREATE POLICY posts_select ON public.posts FOR SELECT TO authenticated
  USING ((is_removed = false AND public.can_view_profile(auth.uid(), author_id)) OR public.is_owner(auth.uid()));
CREATE POLICY posts_insert ON public.posts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = author_id AND public.is_active_user(auth.uid()));
CREATE POLICY posts_update ON public.posts FOR UPDATE TO authenticated
  USING (auth.uid() = author_id OR public.is_owner(auth.uid()))
  WITH CHECK (auth.uid() = author_id OR public.is_owner(auth.uid()));
CREATE POLICY posts_delete ON public.posts FOR DELETE TO authenticated
  USING (auth.uid() = author_id OR public.is_owner(auth.uid()));

-- ============ POST LIKES ============
CREATE POLICY post_likes_select ON public.post_likes FOR SELECT TO authenticated USING (true);
CREATE POLICY post_likes_insert ON public.post_likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY post_likes_delete ON public.post_likes FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ COMMENTS ============
CREATE POLICY comments_select ON public.comments FOR SELECT TO authenticated
  USING ((is_removed = false AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.is_removed = false AND public.can_view_profile(auth.uid(), p.author_id))) OR public.is_owner(auth.uid()));
CREATE POLICY comments_insert ON public.comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
CREATE POLICY comments_update ON public.comments FOR UPDATE TO authenticated
  USING (auth.uid() = author_id OR public.is_owner(auth.uid()))
  WITH CHECK (auth.uid() = author_id OR public.is_owner(auth.uid()));
CREATE POLICY comments_delete ON public.comments FOR DELETE TO authenticated
  USING (auth.uid() = author_id OR public.is_owner(auth.uid()));

-- ============ SAVES ============
CREATE POLICY saves_select ON public.saves FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY saves_insert ON public.saves FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY saves_delete ON public.saves FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ FOLLOWS ============
CREATE POLICY follows_select ON public.follows FOR SELECT TO authenticated USING (true);
CREATE POLICY follows_insert ON public.follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY follows_update ON public.follows FOR UPDATE TO authenticated
  USING (auth.uid() = following_id OR auth.uid() = follower_id)
  WITH CHECK (auth.uid() = following_id OR auth.uid() = follower_id);
CREATE POLICY follows_delete ON public.follows FOR DELETE TO authenticated
  USING (auth.uid() = follower_id OR auth.uid() = following_id);

-- ============ BLOCKS ============
CREATE POLICY blocks_select ON public.blocks FOR SELECT TO authenticated USING (auth.uid() = blocker_id);
CREATE POLICY blocks_insert ON public.blocks FOR INSERT TO authenticated WITH CHECK (auth.uid() = blocker_id);
CREATE POLICY blocks_delete ON public.blocks FOR DELETE TO authenticated USING (auth.uid() = blocker_id);

-- ============ STORIES ============
CREATE POLICY stories_select ON public.stories FOR SELECT TO authenticated
  USING ((is_removed = false AND expires_at > now() AND public.can_view_profile(auth.uid(), author_id)) OR auth.uid() = author_id OR public.is_owner(auth.uid()));
CREATE POLICY stories_insert ON public.stories FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
CREATE POLICY stories_update ON public.stories FOR UPDATE TO authenticated
  USING (auth.uid() = author_id OR public.is_owner(auth.uid()))
  WITH CHECK (auth.uid() = author_id OR public.is_owner(auth.uid()));
CREATE POLICY stories_delete ON public.stories FOR DELETE TO authenticated
  USING (auth.uid() = author_id OR public.is_owner(auth.uid()));

-- ============ STORY VIEWS ============
CREATE POLICY story_views_select ON public.story_views FOR SELECT TO authenticated
  USING (auth.uid() = viewer_id OR public.is_owner(auth.uid()) OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = auth.uid()));
CREATE POLICY story_views_insert ON public.story_views FOR INSERT TO authenticated WITH CHECK (auth.uid() = viewer_id);

-- ============ STORY REACTIONS ============
CREATE POLICY story_reactions_select ON public.story_reactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_owner(auth.uid()) OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = auth.uid()));
CREATE POLICY story_reactions_insert ON public.story_reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY story_reactions_update ON public.story_reactions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY story_reactions_delete ON public.story_reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ CONVERSATIONS ============
CREATE POLICY conversations_select ON public.conversations FOR SELECT TO authenticated
  USING (auth.uid() = user1_id OR auth.uid() = user2_id OR public.is_owner(auth.uid()));
CREATE POLICY conversations_insert ON public.conversations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);
CREATE POLICY conversations_update ON public.conversations FOR UPDATE TO authenticated
  USING (auth.uid() = user1_id OR auth.uid() = user2_id)
  WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);

-- ============ MESSAGES ============
CREATE POLICY messages_select ON public.messages FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()) OR public.is_owner(auth.uid()));
CREATE POLICY messages_insert ON public.messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id AND public.is_conversation_participant(conversation_id, auth.uid()));
CREATE POLICY messages_update ON public.messages FOR UPDATE TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()))
  WITH CHECK (public.is_conversation_participant(conversation_id, auth.uid()));

-- ============ TYPING INDICATORS ============
CREATE POLICY typing_select ON public.typing_indicators FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()));
CREATE POLICY typing_insert ON public.typing_indicators FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY typing_update ON public.typing_indicators FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY typing_delete ON public.typing_indicators FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ NOTIFICATIONS ============
CREATE POLICY notifications_select ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY notifications_update ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY notifications_delete ON public.notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ VERIFICATION REQUESTS ============
CREATE POLICY verification_select ON public.verification_requests FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_owner(auth.uid()));
CREATE POLICY verification_insert ON public.verification_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY verification_update_owner ON public.verification_requests FOR UPDATE TO authenticated
  USING (public.is_owner(auth.uid())) WITH CHECK (public.is_owner(auth.uid()));
CREATE POLICY verification_delete_owner ON public.verification_requests FOR DELETE TO authenticated USING (public.is_owner(auth.uid()));

-- ============ REPORTS ============
CREATE POLICY reports_select ON public.reports FOR SELECT TO authenticated
  USING (auth.uid() = reporter_id OR public.is_owner(auth.uid()));
CREATE POLICY reports_insert ON public.reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY reports_update_owner ON public.reports FOR UPDATE TO authenticated
  USING (public.is_owner(auth.uid())) WITH CHECK (public.is_owner(auth.uid()));
CREATE POLICY reports_delete_owner ON public.reports FOR DELETE TO authenticated USING (public.is_owner(auth.uid()));

-- ============ ANNOUNCEMENTS ============
CREATE POLICY announcements_select ON public.announcements FOR SELECT TO authenticated
  USING (public.is_owner(auth.uid()) OR (status = 'published' AND (target_college_id IS NULL OR target_college_id = (SELECT college_id FROM public.profiles WHERE id = auth.uid()))));
CREATE POLICY announcements_insert_owner ON public.announcements FOR INSERT TO authenticated WITH CHECK (public.is_owner(auth.uid()));
CREATE POLICY announcements_update_owner ON public.announcements FOR UPDATE TO authenticated
  USING (public.is_owner(auth.uid())) WITH CHECK (public.is_owner(auth.uid()));
CREATE POLICY announcements_delete_owner ON public.announcements FOR DELETE TO authenticated USING (public.is_owner(auth.uid()));

-- ============ ACTIVITY LOGS ============
CREATE POLICY activity_logs_select_owner ON public.activity_logs FOR SELECT TO authenticated USING (public.is_owner(auth.uid()));
CREATE POLICY activity_logs_insert_owner ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (public.is_owner(auth.uid()));

-- ============ PLATFORM SETTINGS ============
CREATE POLICY settings_select_anon ON public.platform_settings FOR SELECT TO anon USING (true);
CREATE POLICY settings_select_auth ON public.platform_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY settings_update_owner ON public.platform_settings FOR UPDATE TO authenticated
  USING (public.is_owner(auth.uid())) WITH CHECK (public.is_owner(auth.uid()));

-- ============ PUBLIC PROFILE VIEW ============
CREATE VIEW public.public_profiles WITH (security_invoker = true) AS
SELECT id, username, avatar_url, bio, college_id, is_verified, is_private, followers_count, following_count, posts_count, likes_received, created_at
FROM public.profiles;
