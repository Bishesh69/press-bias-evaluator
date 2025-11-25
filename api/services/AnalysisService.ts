import { BiasDetectionEngine, AnalysisResults } from './BiasDetectionEngine.js';
import { TextProcessingService } from './TextProcessingService.js';
import { AnalysisDatabaseService } from './AnalysisDatabaseService.js';
import crypto from 'crypto';

export interface AnalysisRequest {
  content?: string;
  fileUrl?: string;
  sourceUrl?: string;
  title: string;
  company: string;
  industry?: string;
}

export interface AnalysisProgress {
  stage: string;
  progress: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  message?: string;
  results?: Partial<AnalysisResults>;
}

export class AnalysisService {
  private biasDetectionEngine: BiasDetectionEngine;
  private textProcessingService: TextProcessingService;
  private databaseService: AnalysisDatabaseService;

  constructor() {
    this.biasDetectionEngine = new BiasDetectionEngine();
    this.textProcessingService = new TextProcessingService();
    this.databaseService = new AnalysisDatabaseService();
  }

  /**
   * Main analysis function that processes press releases and detects bias
   */
  async analyzePressRelease(request: AnalysisRequest): Promise<AnalysisResults> {
    const { content, fileUrl, sourceUrl, title, company, industry = 'general' } = request;

    // Step 1: Extract text from various sources
    let text: string;
    
    if (content) {
      text = content;
    } else if (fileUrl) {
      // In a real implementation, you would download the file from the URL
      // For now, we'll assume the file is already uploaded and accessible
      throw new Error('File URL processing not implemented yet');
    } else if (sourceUrl) {
      const extractionResult = await this.textProcessingService.extractTextFromURL(sourceUrl);
      if (!extractionResult.success || !extractionResult.text) {
        throw new Error(`Failed to extract text from URL: ${extractionResult.error}`);
      }
      text = extractionResult.text;
    } else {
      throw new Error('No content source provided');
    }

    // Step 2: Validate and clean text
    const validation = this.textProcessingService.validateText(text);
    if (!validation.valid) {
      throw new Error(`Text validation failed: ${validation.error}`);
    }

    const cleanedText = this.textProcessingService.cleanText(text);

    // Step 3: Perform bias analysis
    const analysisResults = await this.biasDetectionEngine.analyzeText(
      cleanedText,
      company,
      industry
    );

    // Step 4: Enhance results with metadata
    const enhancedResults = this.enhanceResults(analysisResults, {
      title,
      company,
      industry,
      wordCount: this.textProcessingService.validateText(cleanedText) ? 
        (cleanedText.match(/\b\w+\b/g) || []).length : 0
    });

    // Store results in database (async, don't await to not block the response)
    this.storeAnalysisResults(title, company, industry, enhancedResults, content).catch(error => {
      console.error('Failed to store analysis results in database:', error);
    });

    return enhancedResults;
  }

  /**
   * Analyze press release with progress tracking
   */
  async *analyzeWithProgress(request: AnalysisRequest): AsyncGenerator<AnalysisProgress, AnalysisResults, unknown> {
    const { content, fileUrl, sourceUrl, title, company, industry = 'general' } = request;

    // Stage 1: Text extraction
    yield {
      stage: 'text_extraction',
      progress: 10,
      status: 'processing',
      message: 'Extracting text from source...'
    };

    let text: string;
    try {
      if (content) {
        text = content;
      } else if (fileUrl) {
        throw new Error('File URL processing not implemented yet');
      } else if (sourceUrl) {
        const extractionResult = await this.textProcessingService.extractTextFromURL(sourceUrl);
        if (!extractionResult.success || !extractionResult.text) {
          throw new Error(`Failed to extract text from URL: ${extractionResult.error}`);
        }
        text = extractionResult.text;
      } else {
        throw new Error('No content source provided');
      }
    } catch (error) {
      yield {
        stage: 'text_extraction',
        progress: 100,
        status: 'failed',
        message: `Text extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
      throw error;
    }

    yield {
      stage: 'text_extraction',
      progress: 100,
      status: 'completed',
      message: 'Text extraction completed'
    };

    // Stage 2: Text preprocessing
    yield {
      stage: 'preprocessing',
      progress: 20,
      status: 'processing',
      message: 'Cleaning and validating text...'
    };

    const validation = this.textProcessingService.validateText(text);
    if (!validation.valid) {
      yield {
        stage: 'preprocessing',
        progress: 100,
        status: 'failed',
        message: `Text validation failed: ${validation.error}`
      };
      throw new Error(`Text validation failed: ${validation.error}`);
    }

    const cleanedText = this.textProcessingService.cleanText(text);

    yield {
      stage: 'preprocessing',
      progress: 100,
      status: 'completed',
      message: 'Text preprocessing completed'
    };

    // Stage 3: Bias detection
    yield {
      stage: 'bias_detection',
      progress: 30,
      status: 'processing',
      message: 'Analyzing sentiment bias...'
    };

    try {
      const analysisResults = await this.biasDetectionEngine.analyzeText(
        cleanedText,
        company,
        industry
      );

      yield {
        stage: 'bias_detection',
        progress: 100,
        status: 'completed',
        message: 'Bias detection completed',
        results: analysisResults
      };

      // Stage 4: Results enhancement
      yield {
        stage: 'enhancement',
        progress: 90,
        status: 'processing',
        message: 'Enhancing analysis results...'
      };

      const enhancedResults = this.enhanceResults(analysisResults, {
        title,
        company,
        industry,
        wordCount: (cleanedText.match(/\b\w+\b/g) || []).length
      });

      yield {
        stage: 'enhancement',
        progress: 100,
        status: 'completed',
        message: 'Analysis complete',
        results: enhancedResults
      };

      return enhancedResults;
    } catch (error) {
      yield {
        stage: 'bias_detection',
        progress: 100,
        status: 'failed',
        message: `Bias detection failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
      throw error;
    }
  }

  /**
   * Get quick analysis results (faster but less detailed)
   */
  async getQuickAnalysis(request: AnalysisRequest): Promise<Partial<AnalysisResults>> {
    const { content, fileUrl, sourceUrl, company, industry = 'general' } = request;

    let text: string;
    
    if (content) {
      text = content;
    } else if (fileUrl) {
      throw new Error('File URL processing not implemented yet');
    } else if (sourceUrl) {
      const extractionResult = await this.textProcessingService.extractTextFromURL(sourceUrl);
      if (!extractionResult.success || !extractionResult.text) {
        throw new Error(`Failed to extract text from URL: ${extractionResult.error}`);
      }
      text = extractionResult.text;
    } else {
      throw new Error('No content source provided');
    }

    const validation = this.textProcessingService.validateText(text);
    if (!validation.valid) {
      throw new Error(`Text validation failed: ${validation.error}`);
    }

    const cleanedText = this.textProcessingService.cleanText(text);

    // Quick analysis - only run sentiment and language bias detection
    const { sentiment, language } = await this.biasDetectionEngine.analyzeTextQuick(
      cleanedText,
      company,
      industry
    );

    const overallScore = (sentiment.score * 0.6 + language.score * 0.4);

    return {
      overallScore: Math.round(overallScore),
      confidenceLevel: 0.7,
      severity: this.getSeverityLevel(overallScore),
      breakdown: {
        sentiment,
        omission: { score: 0, details: {}, recommendations: [] },
        source: { score: 0, details: {}, recommendations: [] },
        framing: { score: 0, details: {}, recommendations: [] },
        language
      }
    };
  }

  /**
   * Enhance analysis results with additional metadata
   */
  private enhanceResults(results: AnalysisResults, metadata: {
    title: string;
    company: string;
    industry: string;
    wordCount: number;
  }): AnalysisResults {
    return {
      ...results,
      metadata: {
        ...metadata,
        analysisDate: new Date().toISOString(),
        analysisVersion: '1.0.0'
      }
    };
  }

  /**
   * Get severity level based on score
   */
  private getSeverityLevel(score: number): string {
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 40) return 'moderate';
    if (score >= 20) return 'low';
    return 'minimal';
  }

  /**
   * Generate summary of analysis results
   */
  generateSummary(results: AnalysisResults): string {
    const { overallScore, severity, breakdown } = results;
    
    let summary = `Press release analysis complete. Overall bias score: ${overallScore}/100 (${severity}). `;
    
    const highBiasAreas = Object.entries(breakdown)
      .filter(([, result]) => result.score > 60)
      .map(([type]) => type);
    
    if (highBiasAreas.length > 0) {
      summary += `High bias detected in: ${highBiasAreas.join(', ')}. `;
    }
    
    const totalRecommendations = Object.values(breakdown)
      .reduce((sum, result) => sum + result.recommendations.length, 0);
    
    summary += `${totalRecommendations} recommendations provided for improvement.`;
    
    return summary;
  }

  /**
   * Store analysis results in database
   */
  private async storeAnalysisResults(
    title: string,
    company: string,
    industry: string,
    results: AnalysisResults,
    content?: string
  ): Promise<void> {
    try {
      // Generate content hash if content is provided
      const contentHash = content ? this.generateContentHash(content) : undefined;
      
      // Check if analysis already exists for this content
      if (contentHash) {
        const existingAnalysis = await this.databaseService.checkExistingAnalysis(contentHash);
        if (existingAnalysis) {
          console.log('Analysis already exists for this content, skipping storage');
          return;
        }
      }

      // Store the analysis results
      await this.databaseService.storeAnalysisResults(
        title,
        company,
        industry,
        results,
        contentHash
      );

      console.log('Analysis results stored successfully in database');
    } catch (error) {
      console.error('Failed to store analysis results:', error);
      // Don't throw the error as we don't want to fail the analysis if storage fails
    }
  }

  /**
   * Generate hash for content to detect duplicate analyses
   */
  private generateContentHash(content: string): string {
    return crypto.createHash('sha256').update(content.trim()).digest('hex');
  }

  /**
   * Compare multiple analyses
   */
  compareAnalyses(analyses: AnalysisResults[]): {
    comparison: Array<{
      metric: string;
      values: number[];
      average: number;
      trend: 'improving' | 'declining' | 'stable';
    }>;
    summary: string;
  } {
    const metrics = ['overallScore', 'sentiment', 'omission', 'source', 'framing', 'language'];
    
    const comparison = metrics.map(metric => {
      let values: number[];
      
      if (metric === 'overallScore') {
        values = analyses.map(a => a.overallScore);
      } else {
        values = analyses.map(a => a.breakdown[metric as keyof typeof a.breakdown].score);
      }
      
      const average = values.reduce((sum, val) => sum + val, 0) / values.length;
      
      // Determine trend (simplified)
      let trend: 'improving' | 'declining' | 'stable' = 'stable';
      if (values.length > 1) {
        const firstHalf = values.slice(0, Math.floor(values.length / 2));
        const secondHalf = values.slice(Math.floor(values.length / 2));
        
        const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
        
        if (secondAvg < firstAvg - 5) trend = 'improving';
        else if (secondAvg > firstAvg + 5) trend = 'declining';
      }
      
      return {
        metric: metric === 'overallScore' ? 'Overall Score' : metric.charAt(0).toUpperCase() + metric.slice(1) + ' Bias',
        values,
        average: Math.round(average * 10) / 10,
        trend
      };
    });
    
    const overallTrend = comparison.find(c => c.metric === 'Overall Score')?.trend || 'stable';
    const summary = `Comparison of ${analyses.length} analyses shows ${overallTrend} trend with average bias score of ${comparison.find(c => c.metric === 'Overall Score')?.average}.`;
    
    return { comparison, summary };
  }
}