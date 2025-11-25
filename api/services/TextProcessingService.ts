import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import axios from 'axios';

export interface TextExtractionResult {
  success: boolean;
  text?: string;
  error?: string;
  metadata?: {
    title?: string;
    author?: string;
    pages?: number;
    wordCount?: number;
  };
}

export class TextProcessingService {
  /**
   * Extract text from various file formats
   */
  async extractTextFromFile(fileBuffer: Buffer, fileType: string): Promise<TextExtractionResult> {
    try {
      switch (fileType.toLowerCase()) {
        case 'pdf':
          return await this.extractFromPDF(fileBuffer);
        case 'docx':
          return await this.extractFromDOCX(fileBuffer);
        case 'txt':
          return this.extractFromTXT(fileBuffer);
        default:
          return {
            success: false,
            error: `Unsupported file type: ${fileType}`
          };
      }
    } catch (error) {
      return {
        success: false,
        error: `Text extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Extract text from PDF files
   */
  private async extractFromPDF(fileBuffer: Buffer): Promise<TextExtractionResult> {
    try {
      const data = await pdfParse(fileBuffer);
      
      return {
        success: true,
        text: data.text,
        metadata: {
          title: data.info?.Title,
          author: data.info?.Author,
          pages: data.numpages,
          wordCount: this.countWords(data.text)
        }
      };
    } catch (error) {
      return {
        success: false,
        error: `PDF extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Extract text from DOCX files
   */
  private async extractFromDOCX(fileBuffer: Buffer): Promise<TextExtractionResult> {
    try {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      
      return {
        success: true,
        text: result.value,
        metadata: {
          wordCount: this.countWords(result.value)
        }
      };
    } catch (error) {
      return {
        success: false,
        error: `DOCX extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Extract text from plain text files
   */
  private extractFromTXT(fileBuffer: Buffer): TextExtractionResult {
    try {
      const text = fileBuffer.toString('utf-8');
      
      return {
        success: true,
        text,
        metadata: {
          wordCount: this.countWords(text)
        }
      };
    } catch (error) {
      return {
        success: false,
        error: `TXT extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Count words in text
   */
  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Clean and preprocess text for analysis
   */
  cleanText(text: string): string {
    // Remove excessive whitespace
    let cleaned = text.replace(/\s+/g, ' ').trim();
    
    // Remove special characters that might interfere with analysis
    cleaned = cleaned.replace(/[^\w\s.,!?;:'"()-]/g, '');
    
    // Normalize quotes
    cleaned = cleaned.replace(/[""]/g, '"');
    cleaned = cleaned.replace(/['']/g, "'");
    
    return cleaned;
  }

  /**
   * Validate text quality and length
   */
  validateText(text: string): { valid: boolean; error?: string } {
    if (!text || text.trim().length === 0) {
      return { valid: false, error: 'Text is empty' };
    }

    const wordCount = this.countWords(text);
    
    if (wordCount < 10) {
      return { valid: false, error: 'Text is too short (minimum 10 words required)' };
    }

    if (wordCount > 10000) {
      return { valid: false, error: 'Text is too long (maximum 10,000 words allowed)' };
    }

    return { valid: true };
  }

  /**
   * Extract key information from text
   */
  extractKeyInformation(text: string): {
    companies: string[];
    people: string[];
    dates: string[];
    numbers: string[];
  } {
    // const doc = mammoth.extractRawText({ buffer: Buffer.from(text) });
    
    // This is a simplified extraction - in a real implementation,
    // you'd use more sophisticated NLP techniques
    const companies = this.extractCompanies(text);
    const people = this.extractPeople(text);
    const dates = this.extractDates(text);
    const numbers = this.extractNumbers(text);

    return {
      companies: companies.slice(0, 10),
      people: people.slice(0, 10),
      dates: dates.slice(0, 10),
      numbers: numbers.slice(0, 20)
    };
  }

  /**
   * Simple company name extraction
   */
  private extractCompanies(text: string): string[] {
    const companyKeywords = [
      'Inc.', 'Corp.', 'Corporation', 'Company', 'Ltd.', 'LLC', 'Group',
      'Technologies', 'Solutions', 'Systems', 'Industries', 'Holdings'
    ];
    
    const sentences = text.split(/[.!?]+/);
    const companies: string[] = [];
    
    sentences.forEach(sentence => {
      companyKeywords.forEach(keyword => {
        if (sentence.includes(keyword)) {
          // Simple heuristic: look for words before the keyword
          const words = sentence.split(/\s+/);
          const keywordIndex = words.findIndex(word => word.includes(keyword));
          
          if (keywordIndex > 0) {
            const companyName = words.slice(Math.max(0, keywordIndex - 2), keywordIndex + 1).join(' ');
            if (companyName.length > 5) {
              companies.push(companyName);
            }
          }
        }
      });
    });
    
    return [...new Set(companies)]; // Remove duplicates
  }

  /**
   * Simple person name extraction
   */
  private extractPeople(text: string): string[] {
    // Simple heuristic: look for capitalized words that might be names
    const words = text.split(/\s+/);
    const people: string[] = [];
    
    for (let i = 0; i < words.length - 1; i++) {
      const current = words[i];
      const next = words[i + 1];
      
      // Look for patterns like "John Smith" or "Dr. Johnson"
      if (current.length > 1 && next && next.length > 1) {
        if (current[0] === current[0].toUpperCase() && 
            next[0] === next[0].toUpperCase() &&
            !current.match(/^[A-Z]\.$/) && // Not an initial
            !next.match(/^[A-Z]\.$/) &&
            current.length < 15 && next.length < 15) {
          
          const potentialName = `${current} ${next}`;
          if (this.isLikelyName(potentialName)) {
            people.push(potentialName);
          }
        }
      }
    }
    
    return [...new Set(people)];
  }

  /**
   * Simple name validation
   */
  private isLikelyName(name: string): boolean {
    const commonTitles = ['Mr.', 'Mrs.', 'Ms.', 'Dr.', 'CEO', 'President'];
    const commonSuffixes = ['Jr.', 'Sr.', 'III', 'II'];
    
    // Check if it starts with a common title
    if (commonTitles.some(title => name.startsWith(title))) {
      return true;
    }
    
    // Check if it ends with a common suffix
    if (commonSuffixes.some(suffix => name.endsWith(suffix))) {
      return true;
    }
    
    // Simple heuristic: check if both parts are reasonable lengths
    const parts = name.split(' ');
    return parts.length === 2 && 
           parts[0].length >= 2 && parts[0].length <= 15 &&
           parts[1].length >= 2 && parts[1].length <= 15;
  }

  /**
   * Simple date extraction
   */
  private extractDates(text: string): string[] {
    const datePatterns = [
      /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/gi,
      /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
      /\b\d{1,2}-\d{1,2}-\d{2,4}\b/g,
      /\b(?:Q[1-4]|quarter)\s+\d{4}\b/gi,
      /\b\d{4}\b/g
    ];
    
    const dates: string[] = [];
    
    datePatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        dates.push(...matches);
      }
    });
    
    return [...new Set(dates)];
  }

  /**
   * Simple number extraction
   */
  private extractNumbers(text: string): string[] {
    const numberPattern = /\b\d+(?:,\d{3})*(?:\.\d+)?\b/g;
    const matches = text.match(numberPattern);
    
    if (!matches) return [];
    
    // Filter out years and very small numbers
    return matches.filter(num => {
      const value = parseFloat(num.replace(/,/g, ''));
      return value > 10 && value < 1000000; // Reasonable range for financial data
    });
  }

  /**
   * Extract text from URL (simplified implementation)
   */
  async extractTextFromURL(url: string): Promise<TextExtractionResult> {
    try {
      // Fetch content from URL using axios
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      const html = response.data;
      
      // Simple HTML tag removal (in reality, use a proper HTML parser)
      const text = html
        .replace(/<script[^>]*>.*?<\/script>/gi, '')
        .replace(/<style[^>]*>.*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      
      const validation = this.validateText(text);
      
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error
        };
      }
      
      return {
        success: true,
        text: this.cleanText(text),
        metadata: {
          wordCount: this.countWords(text)
        }
      };
    } catch (error) {
      return {
        success: false,
        error: `URL extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
}