import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { AnalysisResults, BiasResult } from './BiasDetectionEngine.js';

// Load environment variables
config({ path: './api/.env' });

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL and Anon Key are required');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface AnalysisRecord {
  id?: string;
  title: string;
  company: string;
  industry: string;
  content_hash?: string;
  overall_score: number;
  confidence_level: number;
  severity: string;
  breakdown: Record<string, BiasResult>;
  metadata?: Record<string, unknown>;
  analysis_status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface BiasDetailRecord {
  id?: string;
  analysis_id: string;
  bias_type_id: number;
  score: number;
  details?: Record<string, unknown>;
  recommendations?: string[];
  created_at?: string;
}

export class AnalysisDatabaseService {
  /**
   * Store analysis results in the database
   */
  async storeAnalysisResults(
    title: string,
    company: string,
    industry: string,
    results: AnalysisResults,
    contentHash?: string
  ): Promise<string> {
    try {
      // Create the main analysis record
      const analysisRecord: Omit<AnalysisRecord, 'id'> = {
        title,
        company,
        industry,
        content_hash: contentHash,
        overall_score: results.overallScore,
        confidence_level: results.confidenceLevel,
        severity: results.severity,
        breakdown: results.breakdown,
        metadata: results.metadata,
        analysis_status: 'completed'
      };

      const { data: analysisData, error: analysisError } = await supabase
        .from('analysis_results')
        .insert([analysisRecord])
        .select()
        .single();

      if (analysisError) {
        throw new Error(`Failed to store analysis results: ${analysisError.message}`);
      }

      const analysisId = analysisData.id;

      // Store detailed bias breakdown
      const biasDetails: Omit<BiasDetailRecord, 'id'>[] = Object.entries(results.breakdown).map(([biasType, data]: [string, BiasResult]) => ({
        analysis_id: analysisId,
        bias_type_id: this.getBiasTypeId(biasType),
        score: data.score,
        details: data.details,
        recommendations: data.recommendations
      }));

      const { error: detailsError } = await supabase
        .from('analysis_bias_details')
        .insert(biasDetails);

      if (detailsError) {
        // If details fail, we still want to keep the main analysis
        console.error('Failed to store bias details:', detailsError);
      }

      return analysisId;
    } catch (error) {
      console.error('Error storing analysis results:', error);
      throw error;
    }
  }

  /**
   * Retrieve analysis results by ID
   */
  async getAnalysisResults(analysisId: string): Promise<AnalysisRecord | null> {
    try {
      const { data, error } = await supabase
        .from('analysis_results')
        .select<string, AnalysisRecord>('*')
        .eq('id', analysisId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Not found
        }
        throw new Error(`Failed to retrieve analysis results: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error retrieving analysis results:', error);
      throw error;
    }
  }

  /**
   * Get analysis history for a company
   */
  async getCompanyAnalysisHistory(company: string, limit: number = 10): Promise<AnalysisRecord[]> {
    try {
      const { data, error } = await supabase
        .from('analysis_results')
        .select<string, AnalysisRecord>('*')
        .eq('company', company)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw new Error(`Failed to retrieve company analysis history: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error retrieving company analysis history:', error);
      throw error;
    }
  }

  /**
   * Get analysis history by industry
   */
  async getIndustryAnalysisHistory(industry: string, limit: number = 10): Promise<AnalysisRecord[]> {
    try {
      const { data, error } = await supabase
        .from('analysis_results')
        .select<string, AnalysisRecord>('*')
        .eq('industry', industry)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw new Error(`Failed to retrieve industry analysis history: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error retrieving industry analysis history:', error);
      throw error;
    }
  }

  /**
   * Get recent analyses
   */
  async getRecentAnalyses(limit: number = 20): Promise<AnalysisRecord[]> {
    try {
      const { data, error } = await supabase
        .from('analysis_results')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw new Error(`Failed to retrieve recent analyses: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error retrieving recent analyses:', error);
      throw error;
    }
  }

  /**
   * Search analyses by title or company
   */
  async searchAnalyses(searchTerm: string, limit: number = 10): Promise<AnalysisRecord[]> {
    try {
      const { data, error } = await supabase
        .from('analysis_results')
        .select('*')
        .or(`title.ilike.%${searchTerm}%,company.ilike.%${searchTerm}%`)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw new Error(`Failed to search analyses: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error searching analyses:', error);
      throw error;
    }
  }

  /**
   * Get analysis statistics
   */
  async getAnalysisStatistics(): Promise<{
    totalAnalyses: number;
    averageScore: number;
    byIndustry: { industry: string; count: number; avgScore: number }[];
    bySeverity: { severity: string; count: number }[];
  }> {
    try {
      // Get total count
      const { count: totalCount, error: countError } = await supabase
        .from('analysis_results')
        .select('*', { count: 'exact', head: true });

      if (countError) {
        throw new Error(`Failed to get analysis count: ${countError.message}`);
      }

      // Get average score
      const { data: avgData, error: avgError } = await supabase
        .from('analysis_results')
        .select('overall_score')
        .eq('analysis_status', 'completed');

      if (avgError) {
        throw new Error(`Failed to get average score: ${avgError.message}`);
      }

      const averageScore = avgData && avgData.length > 0 
        ? avgData.reduce((sum, item) => sum + item.overall_score, 0) / avgData.length 
        : 0;

      // Get by industry (simplified - in real app you'd use a proper GROUP BY)
      const { data: industryData, error: industryError } = await supabase
        .from('analysis_results')
        .select('industry, overall_score')
        .eq('analysis_status', 'completed');

      if (industryError) {
        throw new Error(`Failed to get industry data: ${industryError.message}`);
      }

      const industryStats = this.groupByIndustry(industryData || []);

      // Get by severity
      const { data: severityData, error: severityError } = await supabase
        .from('analysis_results')
        .select('severity')
        .eq('analysis_status', 'completed');

      if (severityError) {
        throw new Error(`Failed to get severity data: ${severityError.message}`);
      }

      const severityStats = this.groupBySeverity(severityData || []);

      return {
        totalAnalyses: totalCount || 0,
        averageScore: Math.round(averageScore * 100) / 100,
        byIndustry: industryStats,
        bySeverity: severityStats
      };
    } catch (error) {
      console.error('Error getting analysis statistics:', error);
      throw error;
    }
  }

  /**
   * Check if analysis exists for content hash
   */
  async checkExistingAnalysis(contentHash: string): Promise<AnalysisRecord | null> {
    try {
      const { data, error } = await supabase
        .from('analysis_results')
        .select('*')
        .eq('content_hash', contentHash)
        .eq('analysis_status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Not found
        }
        throw new Error(`Failed to check existing analysis: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error checking existing analysis:', error);
      throw error;
    }
  }

  /**
   * Delete analysis results
   */
  async deleteAnalysis(analysisId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('analysis_results')
        .delete()
        .eq('id', analysisId);

      if (error) {
        throw new Error(`Failed to delete analysis: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error deleting analysis:', error);
      throw error;
    }
  }

  // Helper methods
  private getBiasTypeId(biasType: string): number {
    const biasTypeMap: { [key: string]: number } = {
      'sentiment': 1,
      'omission': 2,
      'source': 3,
      'framing': 4,
      'language': 5
    };
    return biasTypeMap[biasType] || 1;
  }

  private groupByIndustry(data: { industry: string; overall_score: number }[]): { industry: string; count: number; avgScore: number }[] {
    const grouped: { [key: string]: { count: number; totalScore: number } } = {};
    
    data.forEach(item => {
      if (!grouped[item.industry]) {
        grouped[item.industry] = { count: 0, totalScore: 0 };
      }
      grouped[item.industry].count++;
      grouped[item.industry].totalScore += item.overall_score;
    });

    return Object.entries(grouped).map(([industry, stats]) => ({
      industry,
      count: stats.count,
      avgScore: Math.round((stats.totalScore / stats.count) * 100) / 100
    }));
  }

  private groupBySeverity(data: { severity: string }[]): { severity: string; count: number }[] {
    const grouped: { [key: string]: number } = {};
    
    data.forEach(item => {
      grouped[item.severity] = (grouped[item.severity] || 0) + 1;
    });

    return Object.entries(grouped).map(([severity, count]) => ({
      severity,
      count
    }));
  }
}