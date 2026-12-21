-- Voice notes reuse the existing chat-attachments pipeline: the audio file is
-- uploaded to the chat-attachments bucket and referenced by attachment_url.
-- These columns carry the metadata the player needs so it never has to decode
-- audio on the client just to draw a waveform.

ALTER TABLE public.messages DROP CONSTRAINT messages_attachment_type_check;

ALTER TABLE public.messages
  ADD CONSTRAINT messages_attachment_type_check
  CHECK (
    attachment_type IS NULL
    OR attachment_type = ANY (
      ARRAY['image'::text, 'video'::text, 'document'::text, 'audio'::text]
    )
  );

ALTER TABLE public.messages
  ADD COLUMN attachment_duration_ms integer
  CONSTRAINT messages_attachment_duration_check
  CHECK (attachment_duration_ms IS NULL OR attachment_duration_ms >= 0);

ALTER TABLE public.messages
  ADD COLUMN attachment_waveform jsonb
  CONSTRAINT messages_attachment_waveform_check
  CHECK (attachment_waveform IS NULL OR jsonb_typeof(attachment_waveform) = 'array');
