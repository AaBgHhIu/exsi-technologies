-- Persist course enrollment records in Supabase and scope them to authenticated users.
-- Run in the Supabase SQL Editor after the existing schema and feedback migrations.

ALTER TABLE public.enrollments
  ADD COLUMN IF NOT EXISTS student_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS college TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS year TEXT NOT NULL DEFAULT '3rd Year',
  ADD COLUMN IF NOT EXISTS fee_amount INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_id TEXT,
  ADD COLUMN IF NOT EXISTS order_id TEXT,
  ADD COLUMN IF NOT EXISTS payment_method TEXT;

ALTER TABLE public.enrollments
  DROP CONSTRAINT IF EXISTS enrollments_payment_method_check;

ALTER TABLE public.enrollments
  ADD CONSTRAINT enrollments_payment_method_check
  CHECK (payment_method IS NULL OR payment_method IN ('online_razorpay', 'offline'));

CREATE UNIQUE INDEX IF NOT EXISTS enrollments_order_id_unique
  ON public.enrollments (order_id)
  WHERE order_id IS NOT NULL;

INSERT INTO public.courses (
  slug,
  title,
  short_desc,
  description,
  syllabus,
  fee,
  duration,
  mode,
  batch_start_date,
  is_active
)
VALUES (
  'verilog-hdl-rtl-design',
  'Practical Verilog HDL & RTL Design',
  'Turn your digital electronics knowledge into practical hardware design skills.',
  'Learn how digital systems are designed, described, simulated, and verified through a practical, project-oriented learning experience. This course takes you beyond Verilog syntax. It introduces you to the semiconductor industry and the different stages involved in digital chip development, builds your understanding of digital logic and RTL design, and guides you through developing and verifying a functional digital hardware module. Through interactive sessions, hands-on coding challenges, simulation exercises, and team-based project development, you will gain practical exposure to the way digital hardware engineers approach real design problems.',
  '[
    {"module":"Module 1: Semiconductor Industry and the Chip Development Lifecycle","topics":["Semiconductor industry overview and stages from design concept to fabrication","RTL design, verification, physical design, FPGA, and embedded systems","Engineering roles, career opportunities, and required technical skills","How to begin a VLSI career and build the right foundations"]},
    {"module":"Module 2: Digital Design Fundamentals","topics":["Digital logic, combinational logic, and sequential logic fundamentals","Multiplexers, decoders, flip-flops, counters, and shift registers","Translating hardware requirements into digital structures","Revisiting essential concepts for practical RTL development"]},
    {"module":"Module 3: Verilog HDL and Synthesizable RTL","topics":["Verilog data types, operators, procedural blocks, and design structures","Combinational and sequential RTL module development","Mealy and Moore finite state machine implementation","Synthesizable coding practices and common Verilog design mistakes"]},
    {"module":"Module 4: RTL Simulation and Verification","topics":["Icarus Verilog, Verilator, and GTKWave","Writing testbenches and generating simulation stimulus","Compiling, simulating, debugging, and analysing waveform behaviour","Systematic verification techniques for identifying functional errors"]},
    {"module":"Module 5: Hands-On Coding and Interactive Design","topics":["Interactive design challenges and small RTL implementation exercises","Practical Verilog coding and simulation sessions","Debugging activities that identify errors and explain their causes","Code review, design feedback, and structured technical improvement"]},
    {"module":"Module 6: Guided Hardware IP Development","topics":["Understand a protocol-based digital communication interface","Translate a hardware specification into a structured RTL architecture","Implement control logic, clock generation, and data transfer operations","Simulate, debug, verify, and review the complete communication controller"]},
    {"module":"Module 7: Application-Based Team Project","topics":["Convert application requirements into a structured hardware specification","Collaborate on RTL architecture and implementation","Create testbenches and verify the design through simulation","Document and present design decisions and verification results"]},
    {"module":"Tools and Technologies","topics":["Verilog HDL for RTL implementation","Icarus Verilog for compiling and simulating hardware designs","Verilator for linting and simulation workflows","GTKWave for waveform inspection and debugging"]},
    {"module":"Learning Outcomes and Practical Skills","topics":["Explain the semiconductor design lifecycle and major engineering roles","Write combinational and sequential RTL and implement finite state machines","Develop testbenches and analyse digital simulation waveforms","Translate specifications into hardware logic and verify functional behaviour","Debug RTL systematically and document a complete hardware project"]},
    {"module":"Who Should Attend","topics":["B.Tech / B.E. Electronics and Communication Engineering students","Electrical and Electronics Engineering students interested in digital hardware","Learners from related engineering disciplines exploring VLSI and RTL design","Beginners and learners with basic Verilog knowledge seeking hands-on experience"]}
  ]'::jsonb,
  1000,
  '4 weeks',
  'Live online',
  DATE '2027-01-01',
  true
)
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  short_desc = EXCLUDED.short_desc,
  description = EXCLUDED.description,
  syllabus = EXCLUDED.syllabus,
  fee = EXCLUDED.fee,
  duration = EXCLUDED.duration,
  mode = EXCLUDED.mode,
  batch_start_date = EXCLUDED.batch_start_date,
  is_active = EXCLUDED.is_active;

INSERT INTO public.course_private (course_id)
SELECT id
FROM public.courses
WHERE slug = 'verilog-hdl-rtl-design'
ON CONFLICT (course_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.set_enrollment_fee()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  SELECT fee INTO NEW.fee_amount
  FROM public.courses
  WHERE id = NEW.course_id AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course is not available for enrollment';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_enrollment_fee_before_insert ON public.enrollments;
CREATE TRIGGER set_enrollment_fee_before_insert
  BEFORE INSERT ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.set_enrollment_fee();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    CASE
      WHEN lower(NEW.email) IN (
        'tbabhimanue06@gmail.com',
        'tbabhimanue6@gmail.com',
        'basilthankachan274@gmail.com'
      ) THEN 'admin'
      ELSE 'student'
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

UPDATE public.profiles
SET role = 'admin'
WHERE lower(email) IN (
  'tbabhimanue06@gmail.com',
  'tbabhimanue6@gmail.com',
  'basilthankachan274@gmail.com'
);

DROP POLICY IF EXISTS enrollments_insert_policy ON public.enrollments;
CREATE POLICY enrollments_insert_policy ON public.enrollments
  FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'pending'
    AND lower(email) = lower(auth.jwt()->>'email')
  );

DROP POLICY IF EXISTS enrollments_delete_policy ON public.enrollments;
CREATE POLICY enrollments_delete_policy ON public.enrollments
  FOR DELETE
  USING (public.is_admin() OR (user_id = auth.uid() AND status = 'pending'));

REVOKE ALL ON public.profiles, public.enrollments, public.course_private FROM anon;
GRANT SELECT ON public.courses TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.profiles, public.enrollments, public.course_private, public.courses
  TO authenticated;
GRANT ALL
  ON public.profiles, public.enrollments, public.course_private, public.courses
  TO service_role;
