-- ============ STORAGE BUCKETS ============
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('posts', 'posts', true, 52428800, ARRAY['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']),
  ('stories', 'stories', true, 52428800, ARRAY['image/jpeg','image/png','image/webp','video/mp4','video/webm']),
  ('verification-docs', 'verification-docs', false, 5242880, ARRAY['image/jpeg','image/png','image/webp','application/pdf']);

CREATE POLICY "avatars_public_read" ON storage.objects FOR SELECT TO public USING (bucket_id = 'avatars');
CREATE POLICY "avatars_auth_write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_auth_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_auth_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "posts_public_read" ON storage.objects FOR SELECT TO public USING (bucket_id = 'posts');
CREATE POLICY "posts_auth_write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'posts' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "posts_auth_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'posts' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "stories_public_read" ON storage.objects FOR SELECT TO public USING (bucket_id = 'stories');
CREATE POLICY "stories_auth_write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'stories' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "stories_auth_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'stories' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "verification_docs_owner_read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'verification-docs' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_owner(auth.uid())));
CREATE POLICY "verification_docs_auth_write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============ TANZANIAN COLLEGES AND UNIVERSITIES ============
INSERT INTO public.colleges (name, short_name, region) VALUES
('University of Dar es Salaam', 'UDSM', 'Dar es Salaam'),
('Ardhi University', 'ARU', 'Dar es Salaam'),
('Muhimbili University of Health and Allied Sciences', 'MUHAS', 'Dar es Salaam'),
('Sokoine University of Agriculture', 'SUA', 'Morogoro'),
('Open University of Tanzania', 'OUT', 'Dar es Salaam'),
('Mzumbe University', 'MU', 'Morogoro'),
('University of Dodoma', 'UDOM', 'Dodoma'),
('Nelson Mandela African Institution of Science and Technology', 'NM-AIST', 'Arusha'),
('Mkwawa University College of Education', 'MUCE', 'Iringa'),
('Mbeya University of Science and Technology', 'MUST', 'Mbeya'),
('Dar es Salaam Institute of Technology', 'DIT', 'Dar es Salaam'),
('Institute of Finance Management', 'IFM', 'Dar es Salaam'),
('Tanzania Institute of Accountancy', 'TIA', 'Dar es Salaam'),
('College of Business Education', 'CBE', 'Dar es Salaam'),
('National Institute of Transport', 'NIT', 'Dar es Salaam'),
('Tanzania Public Service College', 'TPSC', 'Dar es Salaam'),
('Institute of Rural Development Planning', 'IRDP', 'Dodoma'),
('Water Institute', 'WI', 'Dar es Salaam'),
('Eastern Africa Statistical Training Centre', 'EASTC', 'Dar es Salaam'),
('College of African Wildlife Management Mweka', 'CAWM', 'Kilimanjaro'),
('Tanzania Institute of Journalism', 'TIJ', 'Dar es Salaam'),
('National College of Tourism', 'NCT', 'Dar es Salaam'),
('Arusha Technical College', 'ATC', 'Arusha'),
('Institute of Social Work', 'ISW', 'Dar es Salaam'),
('Mwalimu Nyerere Memorial Academy', 'MNMA', 'Dar es Salaam'),
('Tanzania Institute of Business Management', 'TIBM', 'Dar es Salaam'),
('St. John''s University of Tanzania', 'SJUT', 'Dodoma'),
('St. Augustine University of Tanzania', 'SAUT', 'Mwanza'),
('Catholic University of Health and Allied Sciences', 'CUHAS', 'Mwanza'),
('Tumaini University Dar es Salaam College', 'TUDARCO', 'Dar es Salaam'),
('Tumaini University Makumira', 'TUMA', 'Arusha'),
('Mwenge Catholic University', 'MWECAU', 'Kilimanjaro'),
('Ruaha Catholic University', 'RUCU', 'Iringa'),
('Teofilo Kisanji University', 'TEKU', 'Mbeya'),
('University of Iringa', 'UOI', 'Iringa'),
('St. Joseph University in Tanzania', 'SJUIT', 'Dar es Salaam'),
('Hubert Kairuki Memorial University', 'HKMU', 'Dar es Salaam'),
('Muslim University of Morogoro', 'MUM', 'Morogoro'),
('Abdulrahman Al-Sumait University', 'SUMAIT', 'Zanzibar'),
('Zanzibar University', 'ZU', 'Zanzibar'),
('State University of Zanzibar', 'SUZA', 'Zanzibar'),
('Kampala International University Tanzania', 'KIUT', 'Dar es Salaam'),
('Archbishop Mihayo University College of Tabora', 'AMUCTA', 'Tabora'),
('St. Francis University College of Health and Allied Sciences', 'SFUCHAS', 'Morogoro'),
('Josiah Kibira University College', 'JoKUCo', 'Kagera'),
('Tanzania Institute of Project Management', 'TIPM', 'Dar es Salaam'),
('Dodoma Christian University', 'DCU', 'Dodoma'),
('Stefano Moshi Memorial University College', 'SMMUCo', 'Kilimanjaro');
