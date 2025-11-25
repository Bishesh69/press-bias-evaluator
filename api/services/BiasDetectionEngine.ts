import natural from 'natural';
import Sentiment from 'sentiment';
import compromise from 'compromise';

export interface BiasResult {
  score: number;
  details: Record<string, unknown>;
  recommendations: string[];
}

export interface AnalysisResults {
  overallScore: number;
  confidenceLevel: number;
  severity: string;
  breakdown: {
    sentiment: BiasResult;
    omission: BiasResult;
    source: BiasResult;
    framing: BiasResult;
    language: BiasResult;
  };
  metadata?: Record<string, unknown>;
}

export class SentimentBiasDetector {
  private sentiment: Sentiment;
  private tokenizer: natural.WordTokenizer;

  constructor() {
    this.sentiment = new Sentiment();
    this.tokenizer = new natural.WordTokenizer();
  }

  analyzeSentimentBias(text: string, company: string, industry: string): BiasResult {
    // Step 1: Sentiment analysis
    const sentimentScores = this.sentiment.analyze(text);
    
    // Step 2: Industry benchmark comparison (simplified)
    const industryBaseline = this.getIndustryBaseline(industry);
    
    // Step 3: Calculate deviation from neutral
    const deviationScore = Math.abs(sentimentScores.score - industryBaseline.neutral);
    
    // Step 4: Identify overly emotional language
    const emotionalWords = this.detectEmotionalLanguage(text);
    
    // Calculate final score
    const score = Math.min(100, deviationScore * 2 + emotionalWords.length * 3);

    return {
      score,
      details: {
        overallSentiment: sentimentScores.score,
        positiveRatio: sentimentScores.positive.length / this.tokenizer.tokenize(text).length,
        negativeRatio: sentimentScores.negative.length / this.tokenizer.tokenize(text).length,
        emotionalWords: emotionalWords.slice(0, 10) // Limit to top 10
      },
      recommendations: this.generateSentimentRecommendations(sentimentScores, emotionalWords)
    };
  }

  private getIndustryBaseline(industry: string): { neutral: number } {
    // Simplified industry baselines
    const baselines: Record<string, { neutral: number }> = {
      'technology': { neutral: 0 },
      'finance': { neutral: -5 },
      'healthcare': { neutral: 5 },
      'retail': { neutral: 0 },
      'energy': { neutral: -10 }
    };
    return baselines[industry.toLowerCase()] || { neutral: 0 };
  }

  private detectEmotionalLanguage(text: string): string[] {
    const emotionalWords = [
      'amazing', 'incredible', 'fantastic', 'outstanding', 'revolutionary',
      'disappointing', 'terrible', 'awful', 'horrible', 'devastating',
      'breakthrough', 'game-changing', 'unprecedented', 'remarkable',
      'failed', 'struggling', 'challenging', 'difficult'
    ];
    
    const tokens = this.tokenizer.tokenize(text.toLowerCase());
    return emotionalWords.filter(word => tokens.includes(word));
  }

  private generateSentimentRecommendations(sentimentScores: { score: number; comparative: number }, emotionalWords: string[]): string[] {
    const recommendations = [];
    
    if (sentimentScores.score > 5) {
      recommendations.push('Consider using more neutral language to maintain objectivity');
    }
    
    if (emotionalWords.length > 3) {
      recommendations.push('Reduce emotional language to improve credibility');
    }
    
    if (sentimentScores.score > 10) {
      recommendations.push('Balance positive statements with realistic assessments');
    }
    
    return recommendations;
  }
}

export class OmissionBiasDetector {
  detectOmissions(text: string, company: string, industry: string): BiasResult {
    const requiredElements = this.getRequiredElements(industry);
    const detectedElements = [];
    const missingElements = [];
    
    // Check for financial information
    if (!this.containsFinancialData(text)) {
      missingElements.push('financial_performance');
    } else {
      detectedElements.push('financial_performance');
    }
    
    // Check for risk disclosures
    if (!this.containsRiskDisclosures(text)) {
      missingElements.push('risk_factors');
    } else {
      detectedElements.push('risk_factors');
    }
    
    // Check for competitive context
    if (!this.containsCompetitiveContext(text)) {
      missingElements.push('competitive_landscape');
    } else {
      detectedElements.push('competitive_landscape');
    }
    
    // Check for market conditions
    if (!this.containsMarketConditions(text)) {
      missingElements.push('market_conditions');
    } else {
      detectedElements.push('market_conditions');
    }
    
    // Check for forward-looking statements
    if (!this.containsForwardLookingStatements(text)) {
      missingElements.push('forward_looking_statements');
    } else {
      detectedElements.push('forward_looking_statements');
    }
    
    const omissionScore = (missingElements.length / requiredElements.length) * 100;
    
    return {
      score: omissionScore,
      details: {
        detected: detectedElements,
        missing: missingElements,
        completenessRatio: 1 - (missingElements.length / requiredElements.length),
        totalRequired: requiredElements.length
      },
      recommendations: this.generateOmissionRecommendations(missingElements)
    };
  }

  private getRequiredElements(industry: string): string[] {
    const commonElements = [
      'financial_performance',
      'risk_factors', 
      'competitive_landscape',
      'market_conditions',
      'forward_looking_statements'
    ];
    
    const industrySpecific: Record<string, string[]> = {
      'finance': ['regulatory_compliance', 'capital_requirements'],
      'healthcare': ['regulatory_approval', 'clinical_trial_data'],
      'technology': ['intellectual_property', 'technical_specifications'],
      'energy': ['environmental_impact', 'regulatory_compliance']
    };
    
    return [...commonElements, ...(industrySpecific[industry.toLowerCase()] || [])];
  }

  private containsFinancialData(text: string): boolean {
    const financialKeywords = [
      'revenue', 'profit', 'loss', 'earnings', 'income', 'margin',
      'growth', 'decline', 'increase', 'decrease', 'quarter', 'fiscal'
    ];
    return financialKeywords.some(keyword => 
      text.toLowerCase().includes(keyword)
    );
  }

  private containsRiskDisclosures(text: string): boolean {
    const riskKeywords = [
      'risk', 'uncertainty', 'challenge', 'threat', 'volatility',
      'competitive', 'regulatory', 'economic', 'market'
    ];
    return riskKeywords.some(keyword => 
      text.toLowerCase().includes(keyword)
    );
  }

  private containsCompetitiveContext(text: string): boolean {
    const competitiveKeywords = [
      'competitor', 'competition', 'market share', 'industry',
      'peer', 'benchmark', 'leader', 'position'
    ];
    return competitiveKeywords.some(keyword => 
      text.toLowerCase().includes(keyword)
    );
  }

  private containsMarketConditions(text: string): boolean {
    const marketKeywords = [
      'market', 'industry', 'economic', 'trend', 'demand',
      'supply', 'growth', 'outlook', 'forecast'
    ];
    return marketKeywords.some(keyword => 
      text.toLowerCase().includes(keyword)
    );
  }

  private containsForwardLookingStatements(text: string): boolean {
    const forwardLookingKeywords = [
      'will', 'expect', 'anticipate', 'project', 'forecast',
      'plan', 'intend', 'believe', 'estimate', 'future'
    ];
    return forwardLookingKeywords.some(keyword => 
      text.toLowerCase().includes(keyword)
    );
  }

  private generateOmissionRecommendations(missingElements: string[]): string[] {
    const recommendations = [];
    
    if (missingElements.includes('financial_performance')) {
      recommendations.push('Include relevant financial metrics and performance data');
    }
    
    if (missingElements.includes('risk_factors')) {
      recommendations.push('Disclose potential risks and challenges');
    }
    
    if (missingElements.includes('competitive_landscape')) {
      recommendations.push('Provide context about competitive positioning');
    }
    
    if (missingElements.includes('market_conditions')) {
      recommendations.push('Include market context and industry conditions');
    }
    
    return recommendations;
  }
}

export class SourceBiasDetector {
  analyzeSourceBias(text: string): BiasResult {
    const sources = this.extractSources(text);
    const sourceAnalysis = [];
    let totalCredibility = 0;
    
    sources.forEach(source => {
      const credibility = this.assessSourceCredibility(source);
      const potentialBias = this.checkForBiasFlags(source);
      
      sourceAnalysis.push({
        source: source.name,
        type: source.type,
        credibility: credibility.score,
        potentialConflicts: potentialBias.conflicts,
        independenceScore: potentialBias.independence
      });
      
      totalCredibility += credibility.score;
    });
    
    const averageCredibility = sources.length > 0 ? totalCredibility / sources.length : 0;
    const diversityScore = this.calculateSourceDiversity(sources);
    
    return {
      score: Math.min(100, (1 - averageCredibility) * 50 + (1 - diversityScore) * 50),
      details: {
        sources: sourceAnalysis,
        averageCredibility: averageCredibility,
        diversityScore: diversityScore,
        independentSources: sourceAnalysis.filter(s => s.independenceScore > 0.7).length,
        totalSources: sources.length
      },
      recommendations: this.generateSourceRecommendations(sourceAnalysis)
    };
  }

  private extractSources(text: string): Array<{name: string, type: string}> {
    const sources = [];
    const doc = compromise(text);
    
    // Extract organizations and people mentioned
    const organizations = doc.organizations().out('array');
    const people = doc.people().out('array');
    
    // Simple heuristic: look for quoted sources or citations
    // const quotePattern = /"([^"]+)"|"([^"]+)"/g; // Not currently used but kept for future enhancement
    // const quotes = text.match(quotePattern) || []; // Not currently used but kept for future enhancement
    
    // Add organizations as sources
    organizations.forEach(org => {
      sources.push({ name: org, type: 'organization' });
    });
    
    // Add people as sources
    people.forEach(person => {
      sources.push({ name: person, type: 'person' });
    });
    
    return sources.slice(0, 10); // Limit to top 10 sources
  }

  private assessSourceCredibility(source: {name: string, type: string}): {score: number} {
    // Simplified credibility scoring
    const credibleSources = [
      'government', 'regulatory', 'independent', 'third-party', 'research',
      'academic', 'industry expert', 'analyst'
    ];
    
    const name = source.name.toLowerCase();
    let score = 0.5; // Base score
    
    if (credibleSources.some(term => name.includes(term))) {
      score += 0.3;
    }
    
    if (source.type === 'organization' && name.length > 10) {
      score += 0.1;
    }
    
    return { score: Math.min(1, score) };
  }

  private checkForBiasFlags(source: {name: string, type: string}): {conflicts: string[], independence: number} {
    const conflicts = [];
    const name = source.name.toLowerCase();
    
    // Check for potential conflicts of interest
    if (name.includes('company') || name.includes('internal')) {
      conflicts.push('Potential internal bias');
    }
    
    if (name.includes('competitor') || name.includes('rival')) {
      conflicts.push('Potential competitive bias');
    }
    
    const independence = conflicts.length === 0 ? 0.9 : 0.5;
    
    return { conflicts, independence };
  }

  private calculateSourceDiversity(sources: Array<{name: string, type: string}>): number {
    if (sources.length === 0) return 0;
    
    const types = sources.map(s => s.type);
    const uniqueTypes = new Set(types);
    
    return uniqueTypes.size / types.length;
  }

  private generateSourceRecommendations(sourceAnalysis: Array<{credibility: number; type: string; independenceScore?: number}>): string[] {
    const recommendations = [];
    
    if (sourceAnalysis.length === 0) {
      recommendations.push('Include credible sources to support claims');
      return recommendations;
    }
    
    const avgCredibility = sourceAnalysis.reduce((sum, s) => sum + s.credibility, 0) / sourceAnalysis.length;
    
    if (avgCredibility < 0.7) {
      recommendations.push('Use more credible and independent sources');
    }
    
    const hasIndependentSources = sourceAnalysis.some(s => s.independenceScore > 0.7);
    if (!hasIndependentSources) {
      recommendations.push('Include third-party or independent sources');
    }
    
    return recommendations;
  }
}

export class FramingBiasDetector {
  analyzeFramingBias(text: string): BiasResult {
    const framingAnalysis = this.analyzeFramingTechniques(text);
    const framingScore = this.calculateFramingScore(framingAnalysis);
    
    return {
      score: framingScore,
      details: {
        techniques: framingAnalysis.techniques,
        positiveFraming: framingAnalysis.positiveFraming,
        negativeFraming: framingAnalysis.negativeFraming,
        neutralAlternatives: framingAnalysis.neutralAlternatives
      },
      recommendations: this.generateFramingRecommendations(framingAnalysis)
    };
  }

  private analyzeFramingTechniques(text: string): {techniques: string[], positiveFraming: Array<{word: string; count: number}>, negativeFraming: Array<{word: string; count: number}>, neutralAlternatives: string[]} {
    const techniques = [];
    const positiveFraming = [];
    const negativeFraming = [];
    // const neutralAlternatives = []; // Not currently used but kept for future enhancement
    
    // Check for positive framing words
    const positiveWords = [
      'opportunity', 'solution', 'innovative', 'strategic', 'efficient',
      'effective', 'successful', 'leading', 'premium', 'exclusive'
    ];
    
    // Check for negative framing words
    const negativeWords = [
      'problem', 'challenge', 'issue', 'concern', 'difficulty',
      'struggle', 'failure', 'poor', 'weak', 'declining'
    ];
    
    const tokens = text.toLowerCase().split(/\s+/);
    
    positiveWords.forEach(word => {
      const count = tokens.filter(token => token.includes(word)).length;
      if (count > 0) {
        positiveFraming.push({ word, count });
      }
    });
    
    negativeWords.forEach(word => {
      const count = tokens.filter(token => token.includes(word)).length;
      if (count > 0) {
        negativeFraming.push({ word, count });
      }
    });
    
    // Detect specific framing techniques
    if (this.usesGainFraming(text)) {
      techniques.push('Gain framing - emphasizes benefits');
    }
    
    if (this.usesLossFraming(text)) {
      techniques.push('Loss framing - emphasizes losses/risks');
    }
    
    if (this.usesAttributeFraming(text)) {
      techniques.push('Attribute framing - selective attribute highlighting');
    }
    
    return {
      techniques,
      positiveFraming,
      negativeFraming,
      neutralAlternatives: this.suggestNeutralAlternatives(positiveFraming, negativeFraming)
    };
  }

  private calculateFramingScore(framingAnalysis: {positiveFraming: Array<{count: number}>, negativeFraming: Array<{count: number}>, techniques: string[]}): number {
    const { positiveFraming, negativeFraming, techniques } = framingAnalysis;
    
    const positiveCount = positiveFraming.reduce((sum: number, item: {count: number}) => sum + item.count, 0);
    const negativeCount = negativeFraming.reduce((sum: number, item: {count: number}) => sum + item.count, 0);
    
    const totalWords = positiveCount + negativeCount;
    if (totalWords === 0) return 0;
    
    // Calculate imbalance in framing
    const framingImbalance = Math.abs(positiveCount - negativeCount) / totalWords;
    const techniqueScore = techniques.length * 10;
    
    return Math.min(100, framingImbalance * 50 + techniqueScore);
  }

  private usesGainFraming(text: string): boolean {
    const gainWords = ['benefit', 'advantage', 'gain', 'improve', 'enhance', 'increase'];
    return gainWords.some(word => text.toLowerCase().includes(word));
  }

  private usesLossFraming(text: string): boolean {
    const lossWords = ['loss', 'risk', 'threat', 'reduce', 'decrease', 'decline'];
    return lossWords.some(word => text.toLowerCase().includes(word));
  }

  private usesAttributeFraming(text: string): boolean {
    const attributeWords = ['best', 'worst', 'leading', 'top', 'bottom', 'first', 'last'];
    return attributeWords.some(word => text.toLowerCase().includes(word));
  }

  private suggestNeutralAlternatives(positiveFraming: Array<{count: number}>, negativeFraming: Array<{count: number}>): string[] {
    const alternatives = [];
    
    if (positiveFraming.length > negativeFraming.length * 2) {
      alternatives.push('Balance positive framing with realistic assessments');
    }
    
    if (negativeFraming.length > positiveFraming.length * 2) {
      alternatives.push('Include positive aspects to provide balanced perspective');
    }
    
    alternatives.push('Use neutral, descriptive language where possible');
    
    return alternatives;
  }

  private generateFramingRecommendations(framingAnalysis: {techniques: string[], positiveFraming: Array<{count: number}>, negativeFraming: Array<{count: number}>}): string[] {
    const recommendations = [];
    
    if (framingAnalysis.techniques.length > 2) {
      recommendations.push('Reduce use of persuasive framing techniques');
    }
    
    const { positiveFraming, negativeFraming } = framingAnalysis;
    const totalFraming = positiveFraming.length + negativeFraming.length;
    
    if (totalFraming > 10) {
      recommendations.push('Reduce emotional framing language');
    }
    
    recommendations.push('Present information objectively without selective framing');
    
    return recommendations;
  }
}

export class LanguageBiasDetector {
  analyzeLanguageBias(text: string): BiasResult {
    const loadedLanguage = this.detectLoadedLanguage(text);
    const complexity = this.analyzeComplexity(text);
    const readability = this.calculateReadability(text);
    
    const languageScore = this.calculateLanguageScore(loadedLanguage, complexity, readability);
    
    return {
      score: languageScore,
      details: {
        loadedWords: loadedLanguage.words,
        complexity: complexity.score,
        readability: readability.score,
        readingLevel: readability.level
      },
      recommendations: this.generateLanguageRecommendations(loadedLanguage, complexity, readability)
    };
  }

  private detectLoadedLanguage(text: string): {words: Array<{word: string, type: string}>} {
    const loadedWords = [];
    
    const emotionalWords = [
      'amazing', 'incredible', 'fantastic', 'outstanding', 'revolutionary',
      'disappointing', 'terrible', 'awful', 'horrible', 'devastating'
    ];
    
    const vagueWords = [
      'many', 'several', 'numerous', 'various', 'multiple',
      'significant', 'substantial', 'considerable', 'extensive'
    ];
    
    const absoluteWords = [
      'always', 'never', 'all', 'none', 'every', 'completely',
      'totally', 'absolutely', 'definitely', 'certainly'
    ];
    
    const tokens = text.toLowerCase().split(/\s+/);
    
    tokens.forEach(token => {
      if (emotionalWords.includes(token)) {
        loadedWords.push({ word: token, type: 'emotional' });
      } else if (vagueWords.includes(token)) {
        loadedWords.push({ word: token, type: 'vague' });
      } else if (absoluteWords.includes(token)) {
        loadedWords.push({ word: token, type: 'absolute' });
      }
    });
    
    return { words: loadedWords.slice(0, 15) }; // Limit to top 15
  }

  private analyzeComplexity(text: string): {score: number} {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = text.split(/\s+/).filter(w => w.length > 0);
    
    const avgSentenceLength = words.length / sentences.length;
    const longWords = words.filter(word => word.length > 6).length;
    const complexityRatio = longWords / words.length;
    
    // Simple complexity score (0-100)
    const score = Math.min(100, (avgSentenceLength / 20 + complexityRatio) * 50);
    
    return { score };
  }

  private calculateReadability(text: string): {score: number, level: string} {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const syllables = this.estimateSyllables(words);
    
    // Simplified Flesch Reading Ease Score
    const avgSentenceLength = words.length / sentences.length;
    const avgSyllablesPerWord = syllables / words.length;
    
    const fleschScore = 206.835 - (1.015 * avgSentenceLength) - (84.6 * avgSyllablesPerWord);
    
    let level: string;
    if (fleschScore >= 90) level = 'Very Easy';
    else if (fleschScore >= 80) level = 'Easy';
    else if (fleschScore >= 70) level = 'Fairly Easy';
    else if (fleschScore >= 60) level = 'Standard';
    else if (fleschScore >= 50) level = 'Fairly Difficult';
    else if (fleschScore >= 30) level = 'Difficult';
    else level = 'Very Difficult';
    
    return {
      score: Math.max(0, Math.min(100, fleschScore)),
      level
    };
  }

  private estimateSyllables(words: string[]): number {
    return words.reduce((total, word) => {
      // Simple syllable estimation
      const cleanWord = word.toLowerCase().replace(/[^a-z]/g, '');
      const syllables = cleanWord.split(/[aeiou]/).length - 1;
      return total + Math.max(1, syllables);
    }, 0);
  }

  private calculateLanguageScore(loadedLanguage: {words: Array<{word: string; type: string}>}, complexity: {score: number}, readability: {score: number}): number {
    const loadedScore = loadedLanguage.words.length * 3;
    const complexityScore = complexity.score * 0.3;
    const readabilityScore = Math.max(0, (100 - readability.score) * 0.2);
    
    return Math.min(100, loadedScore + complexityScore + readabilityScore);
  }

  private generateLanguageRecommendations(loadedLanguage: {words: Array<{word: string; type: string}>}, complexity: {score: number}, readability: {score: number}): string[] {
    const recommendations = [];
    
    if (loadedLanguage.words.length > 5) {
      recommendations.push('Reduce use of loaded or emotional language');
    }
    
    if (complexity.score > 70) {
      recommendations.push('Simplify language for better readability');
    }
    
    if (readability.score < 50) {
      recommendations.push('Improve readability by using shorter sentences and simpler words');
    }
    
    recommendations.push('Use clear, objective language');
    
    return recommendations;
  }
}

export class BiasScoringEngine {
  calculateOverallScore(biasResults: Record<string, BiasResult>): AnalysisResults {
    const weights = {
      sentiment: 0.25,
      omission: 0.30,
      source: 0.20,
      framing: 0.15,
      language: 0.10
    };
    
    let weightedScore = 0;
    
    Object.keys(biasResults).forEach(biasType => {
      weightedScore += biasResults[biasType].score * weights[biasType as keyof typeof weights];
    });
    
    // Apply confidence adjustment
    const confidenceAdjustment = this.calculateConfidenceAdjustment(biasResults);
    
    return {
      overallScore: Math.round(weightedScore),
      confidenceLevel: confidenceAdjustment.confidence,
      severity: this.getSeverityLevel(weightedScore),
      breakdown: {
        sentiment: biasResults.sentiment,
        omission: biasResults.omission,
        source: biasResults.source,
        framing: biasResults.framing,
        language: biasResults.language
      }
    };
  }
  
  private calculateConfidenceAdjustment(biasResults: Record<string, BiasResult>): {confidence: number} {
    // Simple confidence calculation based on analysis completeness
    const hasAllBiases = Object.keys(biasResults).length === 5;
    const validScores = Object.values(biasResults).every((result: BiasResult) => 
      typeof result.score === 'number' && result.score >= 0 && result.score <= 100
    );
    
    let confidence = 0.7; // Base confidence
    
    if (hasAllBiases) confidence += 0.15;
    if (validScores) confidence += 0.15;
    
    return { confidence: Math.min(1, confidence) };
  }
  
  private getSeverityLevel(score: number): string {
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 40) return 'moderate';
    if (score >= 20) return 'low';
    return 'minimal';
  }
}

export class BiasDetectionEngine {
  private sentimentDetector: SentimentBiasDetector;
  private omissionDetector: OmissionBiasDetector;
  private sourceDetector: SourceBiasDetector;
  private framingDetector: FramingBiasDetector;
  private languageDetector: LanguageBiasDetector;
  private scoringEngine: BiasScoringEngine;

  constructor() {
    this.sentimentDetector = new SentimentBiasDetector();
    this.omissionDetector = new OmissionBiasDetector();
    this.sourceDetector = new SourceBiasDetector();
    this.framingDetector = new FramingBiasDetector();
    this.languageDetector = new LanguageBiasDetector();
    this.scoringEngine = new BiasScoringEngine();
  }

  async analyzeText(text: string, company: string, industry: string): Promise<AnalysisResults> {
    // Run all bias detection algorithms in parallel
    const [sentiment, omission, source, framing, language] = await Promise.all([
      this.sentimentDetector.analyzeSentimentBias(text, company, industry),
      this.omissionDetector.detectOmissions(text, company, industry),
      this.sourceDetector.analyzeSourceBias(text),
      this.framingDetector.analyzeFramingBias(text),
      this.languageDetector.analyzeLanguageBias(text)
    ]);

    const biasResults = {
      sentiment,
      omission,
      source,
      framing,
      language
    };

    return this.scoringEngine.calculateOverallScore(biasResults);
  }

  /**
   * Quick analysis - only sentiment and language bias
   */
  async analyzeTextQuick(text: string, company: string, industry: string): Promise<{ sentiment: BiasResult; language: BiasResult }> {
    const [sentiment, language] = await Promise.all([
      this.sentimentDetector.analyzeSentimentBias(text, company, industry),
      this.languageDetector.analyzeLanguageBias(text)
    ]);

    return { sentiment, language };
  }
}