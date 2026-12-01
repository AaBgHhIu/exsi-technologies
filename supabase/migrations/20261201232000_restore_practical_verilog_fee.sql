-- Restore the Practical Verilog course price after the live Razorpay test.
-- Close any already-open checkout windows before running this update.
BEGIN;

UPDATE public.courses
SET fee = 1000
WHERE slug = 'verilog-hdl-rtl-design';

UPDATE public.enrollments
SET fee_amount = 1000,
    order_id = NULL
WHERE course_id = (
  SELECT id
  FROM public.courses
  WHERE slug = 'verilog-hdl-rtl-design'
)
  AND status = 'pending'
  AND payment_id IS NULL;

COMMIT;
