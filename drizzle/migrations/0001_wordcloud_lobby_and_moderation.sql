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