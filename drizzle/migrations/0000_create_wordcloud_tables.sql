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