-- X-LEARN V1.1 QA Fix: Do not self-mark seeded phrases as verified until human editorial review
UPDATE cms_phrases
SET verification_status = 'pending_verification'
WHERE updated_by IS NULL;
