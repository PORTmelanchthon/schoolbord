CREATE TABLE public.wordcloud_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  host_token TEXT NOT NULL,
  question TEXT NOT NULL,
  word_limit SMALLINT NOT NULL DEFAULT 3 CHECK (word_limit BETWEEN 1 AND 3),
  filter_enabled BOOLEAN NOT NULL DEFAULT true,
  phase TEXT NOT NULL DEFAULT 'live' CHECK (phase IN ('live', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX wordcloud_rounds_expires_at_idx ON public.wordcloud_rounds (expires_at);

GRANT ALL ON public.wordcloud_rounds TO service_role;
ALTER TABLE public.wordcloud_rounds ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.wordcloud_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.wordcloud_rounds(id) ON DELETE CASCADE,
  participant_token TEXT NOT NULL,
  name TEXT NOT NULL,
  name_normalized TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (round_id, name_normalized),
  UNIQUE (round_id, participant_token)
);

CREATE INDEX wordcloud_participants_round_id_idx ON public.wordcloud_participants (round_id);

GRANT ALL ON public.wordcloud_participants TO service_role;
ALTER TABLE public.wordcloud_participants ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.wordcloud_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.wordcloud_rounds(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.wordcloud_participants(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  blocked BOOLEAN NOT NULL DEFAULT false,
  removed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (round_id, participant_id, text)
);

CREATE INDEX wordcloud_submissions_round_id_idx ON public.wordcloud_submissions (round_id);

GRANT ALL ON public.wordcloud_submissions TO service_role;
ALTER TABLE public.wordcloud_submissions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.wordcloud_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.wordcloud_rounds(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.wordcloud_participants(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (round_id, participant_id, word)
);

CREATE INDEX wordcloud_votes_round_id_idx ON public.wordcloud_votes (round_id);

GRANT ALL ON public.wordcloud_votes TO service_role;
ALTER TABLE public.wordcloud_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wordcloud_rounds DROP CONSTRAINT wordcloud_rounds_phase_check;
ALTER TABLE public.wordcloud_rounds ADD CONSTRAINT wordcloud_rounds_phase_check CHECK (phase IN ('lobby','live','closed'));
ALTER TABLE public.wordcloud_rounds ADD COLUMN anonymous boolean NOT NULL DEFAULT false, ADD COLUMN admission_open boolean NOT NULL DEFAULT true, ADD COLUMN share_words boolean NOT NULL DEFAULT false, ADD COLUMN question_number integer NOT NULL DEFAULT 1, ADD COLUMN question_minutes integer NOT NULL DEFAULT 30, ADD COLUMN question_ends_at timestamptz, ADD COLUMN hidden_words text[] NOT NULL DEFAULT '{}', ADD COLUMN word_aliases jsonb NOT NULL DEFAULT '{}', ADD COLUMN spotlight text;
ALTER TABLE public.wordcloud_participants ADD COLUMN removed boolean NOT NULL DEFAULT false;
ALTER TABLE public.wordcloud_submissions ADD COLUMN question_number integer NOT NULL DEFAULT 1;
ALTER TABLE public.wordcloud_votes ADD COLUMN question_number integer NOT NULL DEFAULT 1;
ALTER TABLE public.wordcloud_submissions DROP CONSTRAINT wordcloud_submissions_round_id_participant_id_text_key;
ALTER TABLE public.wordcloud_submissions ADD CONSTRAINT wordcloud_submission_per_question UNIQUE (round_id, participant_id, question_number, text);
ALTER TABLE public.wordcloud_votes DROP CONSTRAINT wordcloud_votes_round_id_participant_id_word_key;
ALTER TABLE public.wordcloud_votes ADD CONSTRAINT wordcloud_vote_per_question UNIQUE (round_id, participant_id, question_number, word);
CREATE OR REPLACE FUNCTION public.wordcloud_submission_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE allowed integer; current_question integer; current_phase text; deadline timestamptz; removed_person boolean;
BEGIN
 SELECT removed INTO removed_person FROM public.wordcloud_participants WHERE id=NEW.participant_id FOR UPDATE;
 SELECT word_limit, question_number, phase, question_ends_at INTO allowed, current_question, current_phase, deadline FROM public.wordcloud_rounds WHERE id=NEW.round_id;
 IF removed_person OR current_question <> NEW.question_number OR current_phase <> 'live' OR (deadline IS NOT NULL AND deadline <= now()) THEN RAISE EXCEPTION 'Round not accepting submissions'; END IF;
 IF NOT NEW.blocked AND (SELECT count(*) FROM public.wordcloud_submissions WHERE participant_id=NEW.participant_id AND round_id=NEW.round_id AND question_number=NEW.question_number AND NOT blocked) >= allowed THEN RAISE EXCEPTION 'Answer quota reached'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER wordcloud_submission_guard BEFORE INSERT ON public.wordcloud_submissions FOR EACH ROW EXECUTE FUNCTION public.wordcloud_submission_guard();

-- Alleen de Edge Function (service_role) mag bij deze tabellen; browsers nooit direct.
REVOKE ALL ON public.wordcloud_rounds, public.wordcloud_participants, public.wordcloud_submissions, public.wordcloud_votes FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.wordcloud_submission_guard() FROM anon, authenticated, public;

-- AVG: verlopen rondes (max 2 uur) automatisch wissen, inclusief namen en woorden.
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('wordcloud-opruimen', '*/15 * * * *', $$DELETE FROM public.wordcloud_rounds WHERE expires_at < now()$$);
