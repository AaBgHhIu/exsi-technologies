-- TEMPORARY: Set the live course price to INR 10 for the owner's Razorpay test.
-- Payments made with live Razorpay credentials are real charges.
-- Close any already-open checkout windows before running this update.
BEGIN;

UPDATE public.courses
SET fee = 10
WHERE slug = 'verilog-hdl-rtl-design';

UPDATE public.enrollments
SET fee_amount = 10,
    order_id = NULL
WHERE course_id = (
  SELECT id
  FROM public.courses
  WHERE slug = 'verilog-hdl-rtl-design'
)
  AND status = 'pending'
  AND payment_id IS NULL;

COMMIT;
