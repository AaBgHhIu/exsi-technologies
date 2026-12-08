ALTER TABLE public.course_activities
  DROP CONSTRAINT IF EXISTS course_activities_activity_type_check;

ALTER TABLE public.course_activities
  ADD CONSTRAINT course_activities_activity_type_check
  CHECK (activity_type IN ('quiz', 'debug', 'block_sort'));

ALTER TABLE public.activity_questions
  DROP CONSTRAINT IF EXISTS activity_questions_options_check;

ALTER TABLE public.activity_questions
  ADD CONSTRAINT activity_questions_options_check
  CHECK (
    jsonb_typeof(options) = 'array'
    AND jsonb_array_length(options) BETWEEN 2 AND 30
  );
