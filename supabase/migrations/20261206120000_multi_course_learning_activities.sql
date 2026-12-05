ALTER TABLE public.course_activities
  ADD COLUMN IF NOT EXISTS activity_type TEXT NOT NULL DEFAULT 'quiz'
  CHECK (activity_type IN ('quiz', 'debug'));

CREATE TABLE IF NOT EXISTS public.activity_courses (
  activity_id UUID NOT NULL REFERENCES public.course_activities(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  PRIMARY KEY (activity_id, course_id)
);

CREATE INDEX IF NOT EXISTS activity_courses_course_idx
  ON public.activity_courses (course_id, activity_id);

ALTER TABLE public.activity_courses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.activity_courses FROM anon, authenticated;
GRANT ALL ON public.activity_courses TO service_role;

INSERT INTO public.activity_courses (activity_id, course_id)
SELECT id, course_id
FROM public.course_activities
ON CONFLICT DO NOTHING;
