-- Migration to fix content_hash field size issue
ALTER TABLE analysis_results ALTER COLUMN content_hash TYPE VARCHAR(128);