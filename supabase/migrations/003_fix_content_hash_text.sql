-- Migration to fix content_hash field size issue - use TEXT type
ALTER TABLE analysis_results ALTER COLUMN content_hash TYPE TEXT;