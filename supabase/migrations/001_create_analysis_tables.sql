-- Create analysis_results table to store bias detection analysis results
CREATE TABLE analysis_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(500) NOT NULL,
    company VARCHAR(255) NOT NULL,
    industry VARCHAR(100) DEFAULT 'general',
    content_hash VARCHAR(64) UNIQUE,
    overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
    confidence_level DECIMAL(3,2) NOT NULL CHECK (confidence_level >= 0 AND confidence_level <= 1),
    severity VARCHAR(20) NOT NULL,
    breakdown JSONB NOT NULL,
    metadata JSONB,
    analysis_status VARCHAR(20) DEFAULT 'completed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX idx_analysis_results_company ON analysis_results(company);
CREATE INDEX idx_analysis_results_industry ON analysis_results(industry);
CREATE INDEX idx_analysis_results_overall_score ON analysis_results(overall_score);
CREATE INDEX idx_analysis_results_created_at ON analysis_results(created_at DESC);
CREATE INDEX idx_analysis_results_content_hash ON analysis_results(content_hash);

-- Create bias_types table for normalized bias type storage
CREATE TABLE bias_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default bias types
INSERT INTO bias_types (name, description) VALUES
    ('sentiment', 'Bias in emotional tone and sentiment expression'),
    ('omission', 'Bias from missing or excluded information'),
    ('source', 'Bias in source selection and attribution'),
    ('framing', 'Bias in how information is presented and framed'),
    ('language', 'Bias in word choice and language usage');

-- Create analysis_bias_details table for detailed bias analysis
CREATE TABLE analysis_bias_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_id UUID REFERENCES analysis_results(id) ON DELETE CASCADE,
    bias_type_id INTEGER REFERENCES bias_types(id),
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
    details JSONB,
    recommendations JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for bias details
CREATE INDEX idx_analysis_bias_details_analysis_id ON analysis_bias_details(analysis_id);
CREATE INDEX idx_analysis_bias_details_bias_type_id ON analysis_bias_details(bias_type_id);

-- Create user_analyses table to track user-specific analyses (for future user system)
CREATE TABLE user_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID, -- Will be linked to auth.users when auth is implemented
    analysis_id UUID REFERENCES analysis_results(id) ON DELETE CASCADE,
    user_notes TEXT,
    is_favorite BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for user analyses
CREATE INDEX idx_user_analyses_user_id ON user_analyses(user_id);
CREATE INDEX idx_user_analyses_analysis_id ON user_analyses(analysis_id);
CREATE INDEX idx_user_analyses_is_favorite ON user_analyses(is_favorite);

-- Create analysis_history view for easy querying of analysis history
CREATE VIEW analysis_history AS
SELECT 
    ar.id,
    ar.title,
    ar.company,
    ar.industry,
    ar.overall_score,
    ar.confidence_level,
    ar.severity,
    ar.analysis_status,
    ar.created_at,
    ar.updated_at,
    COUNT(abd.id) as bias_detail_count
FROM analysis_results ar
LEFT JOIN analysis_bias_details abd ON ar.id = abd.analysis_id
GROUP BY ar.id
ORDER BY ar.created_at DESC;

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_analysis_results_updated_at 
    BEFORE UPDATE ON analysis_results 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_analyses_updated_at 
    BEFORE UPDATE ON user_analyses 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();