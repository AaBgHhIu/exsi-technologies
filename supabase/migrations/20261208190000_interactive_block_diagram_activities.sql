ALTER TABLE public.course_activities
  DROP CONSTRAINT IF EXISTS course_activities_activity_type_check;

ALTER TABLE public.course_activities
  ADD CONSTRAINT course_activities_activity_type_check
  CHECK (activity_type IN ('quiz', 'debug', 'block_sort', 'diagram'));

ALTER TABLE public.course_activities
  ADD COLUMN IF NOT EXISTS allow_resubmission BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.activity_diagram_configs (
  activity_id UUID PRIMARY KEY REFERENCES public.course_activities(id) ON DELETE CASCADE,
  topic TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'beginner'
    CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  instructions TEXT NOT NULL DEFAULT '',
  blocks JSONB NOT NULL
    CHECK (jsonb_typeof(blocks) = 'array' AND jsonb_array_length(blocks) BETWEEN 2 AND 50),
  reference_diagram JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[]}'::JSONB
    CHECK (jsonb_typeof(reference_diagram) = 'object'),
  reference_image_url TEXT,
  time_limit_minutes SMALLINT
    CHECK (time_limit_minutes IS NULL OR time_limit_minutes BETWEEN 1 AND 480),
  submission_deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_diagram_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.course_activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  diagram JSONB NOT NULL CHECK (jsonb_typeof(diagram) = 'object'),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'submitted', 'evaluated')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  evaluation_status TEXT
    CHECK (evaluation_status IS NULL OR evaluation_status IN ('correct', 'partially_correct', 'incorrect')),
  suggested_score SMALLINT
    CHECK (suggested_score IS NULL OR suggested_score BETWEEN 0 AND 100),
  evaluation_details JSONB,
  score SMALLINT
    CHECK (score IS NULL OR score BETWEEN 0 AND 100),
  feedback TEXT NOT NULL DEFAULT '',
  evaluated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  evaluated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (activity_id, user_id),
  CHECK (
    (status <> 'evaluated' AND evaluation_status IS NULL AND score IS NULL)
    OR (status = 'evaluated' AND evaluation_status IS NOT NULL AND score IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS activity_diagram_submissions_activity_status_idx
  ON public.activity_diagram_submissions (activity_id, status, submitted_at DESC);

CREATE INDEX IF NOT EXISTS activity_diagram_submissions_student_idx
  ON public.activity_diagram_submissions (user_id, updated_at DESC);

ALTER TABLE public.activity_diagram_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_diagram_submissions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.activity_diagram_configs, public.activity_diagram_submissions
  FROM anon, authenticated;
GRANT ALL ON public.activity_diagram_configs, public.activity_diagram_submissions
  TO service_role;
