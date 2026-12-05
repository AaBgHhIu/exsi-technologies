CREATE TABLE IF NOT EXISTS public.course_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  day_number SMALLINT NOT NULL CHECK (day_number > 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.course_activities(id) ON DELETE CASCADE,
  position SMALLINT NOT NULL CHECK (position > 0),
  prompt TEXT NOT NULL,
  options JSONB NOT NULL CHECK (
    jsonb_typeof(options) = 'array'
    AND jsonb_array_length(options) BETWEEN 2 AND 6
  ),
  correct_option SMALLINT NOT NULL CHECK (
    correct_option >= 0 AND correct_option < jsonb_array_length(options)
  ),
  points SMALLINT NOT NULL DEFAULT 1 CHECK (points > 0),
  UNIQUE (activity_id, position)
);

CREATE TABLE IF NOT EXISTS public.activity_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.course_activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  answers JSONB NOT NULL CHECK (jsonb_typeof(answers) = 'object'),
  score INTEGER NOT NULL CHECK (score >= 0),
  total_points INTEGER NOT NULL CHECK (total_points > 0 AND score <= total_points),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (activity_id, user_id)
);

CREATE INDEX IF NOT EXISTS activity_attempts_leaderboard_idx
  ON public.activity_attempts (activity_id, score DESC, submitted_at ASC);

ALTER TABLE public.course_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.course_activities, public.activity_questions, public.activity_attempts
  FROM anon, authenticated;
GRANT ALL ON public.course_activities, public.activity_questions, public.activity_attempts
  TO service_role;

INSERT INTO public.course_activities (
  course_id,
  slug,
  title,
  description,
  day_number,
  status
)
SELECT
  id,
  'day-1-semiconductor-foundations',
  'Day 1: Semiconductor Foundations',
  'A short starter quiz on the semiconductor design lifecycle, digital logic, and engineering roles.',
  1,
  'draft'
FROM public.courses
WHERE slug = 'verilog-hdl-rtl-design'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.activity_questions (activity_id, position, prompt, options, correct_option, points)
SELECT activity.id, question.position, question.prompt, question.options, question.correct_option, 1
FROM public.course_activities AS activity
CROSS JOIN (
  VALUES
    (
      1::SMALLINT,
      'Which sequence best represents the path from an RTL design to a manufactured chip?',
      '["RTL design and verification → physical design → fabrication","Fabrication → RTL design → verification","Physical design → specification → RTL design","Verification → fabrication → RTL design"]'::JSONB,
      0::SMALLINT
    ),
    (
      2::SMALLINT,
      'What is the main purpose of design verification?',
      '["To check that the design behaves according to its specification","To manufacture the silicon wafer","To draw the chip package","To increase the clock frequency without testing"]'::JSONB,
      0::SMALLINT
    ),
    (
      3::SMALLINT,
      'What does RTL stand for?',
      '["Register Transfer Level","Real-Time Logic","Read-Transfer Link","Registered Timing Language"]'::JSONB,
      0::SMALLINT
    ),
    (
      4::SMALLINT,
      'In a combinational logic circuit, the output depends primarily on:',
      '["The current input values","Only the previous clock cycle","The fabrication process","The chip package"]'::JSONB,
      0::SMALLINT
    ),
    (
      5::SMALLINT,
      'Which engineering role primarily creates tests to check RTL functionality?',
      '["Design verification engineer","Package assembly operator","Wafer fabrication technician","Board enclosure designer"]'::JSONB,
      0::SMALLINT
    )
) AS question(position, prompt, options, correct_option)
WHERE activity.slug = 'day-1-semiconductor-foundations'
ON CONFLICT (activity_id, position) DO NOTHING;
