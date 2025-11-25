import express from 'express';
import multer from 'multer';
import { AnalysisService, AnalysisRequest } from '../services/AnalysisService.js';
import { TextProcessingService } from '../services/TextProcessingService.js';
import { AnalysisResults } from '../services/BiasDetectionEngine.js';

const router = express.Router();
const analysisService = new AnalysisService();
const textProcessingService = new TextProcessingService();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOCX, and TXT files are allowed.'));
    }
  }
});

/**
 * POST /api/analysis/create
 * Create a new bias analysis
 */
router.post('/create', upload.single('file'), async (req, res) => {
  try {
    const { content, sourceUrl, title, company, industry } = req.body;
    
    // Validate required fields
    if (!title || !company) {
      return res.status(400).json({
        success: false,
        error: 'Title and company are required fields'
      });
    }

    // Check if we have at least one content source
    if (!content && !sourceUrl && !req.file) {
      return res.status(400).json({
        success: false,
        error: 'Must provide either content, source URL, or upload a file'
      });
    }

    const analysisRequest: AnalysisRequest = {
      title,
      company,
      industry: industry || 'general'
    };

    // Handle different input sources
    if (content) {
      analysisRequest.content = content;
    } else if (sourceUrl) {
      analysisRequest.sourceUrl = sourceUrl;
    } else if (req.file) {
      // Process uploaded file
      const fileBuffer = req.file.buffer;
      const fileType = req.file.mimetype === 'application/pdf' ? 'pdf' : 
                      req.file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ? 'docx' : 'txt';
      
      const extractionResult = await textProcessingService.extractTextFromFile(fileBuffer, fileType);
      
      if (!extractionResult.success || !extractionResult.text) {
        return res.status(400).json({
          success: false,
          error: `Failed to extract text from file: ${extractionResult.error}`
        });
      }
      
      analysisRequest.content = extractionResult.text;
    }

    // Start the analysis
    const analysisId = generateAnalysisId();
    
    // Store analysis request in memory (in a real app, you'd use a database)
    analysisRequests.set(analysisId, {
      status: 'pending',
      progress: 0,
      createdAt: new Date().toISOString()
    });

    // Start async analysis
    processAnalysis(analysisId, analysisRequest);

    res.json({
      success: true,
      analysisId,
      status: 'pending',
      estimatedTime: 180 // 3 minutes in seconds
    });

  } catch (error) {
    console.error('Analysis creation error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create analysis'
    });
  }
});

/**
 * GET /api/analysis/:analysisId/status
 * Get analysis status and progress
 */
router.get('/:analysisId/status', (req, res) => {
  try {
    const { analysisId } = req.params;
    
    const analysis = analysisRequests.get(analysisId);
    
    if (!analysis) {
      return res.status(404).json({
        success: false,
        error: 'Analysis not found'
      });
    }

    res.json({
      success: true,
      analysisId,
      status: analysis.status,
      progress: analysis.progress || 0,
      currentStage: analysis.currentStage || 'pending',
      message: analysis.message || 'Analysis pending',
      results: analysis.results || null,
      createdAt: analysis.createdAt
    });

  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get analysis status'
    });
  }
});

/**
 * GET /api/analysis/:analysisId/results
 * Get complete analysis results
 */
router.get('/:analysisId/results', async (req, res) => {
  try {
    const { analysisId } = req.params;
    
    const analysis = analysisRequests.get(analysisId);
    
    if (!analysis) {
      return res.status(404).json({
        success: false,
        error: 'Analysis not found'
      });
    }

    if (analysis.status !== 'completed') {
      return res.status(202).json({
        success: false,
        error: 'Analysis not completed yet',
        status: analysis.status,
        progress: analysis.progress || 0
      });
    }

    if (!analysis.results) {
      return res.status(500).json({
        success: false,
        error: 'Analysis completed but no results available'
      });
    }

    res.json({
      success: true,
      analysisId,
      results: analysis.results,
      completedAt: analysis.completedAt
    });

  } catch (error) {
    console.error('Results retrieval error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get analysis results'
    });
  }
});

/**
 * POST /api/analysis/:analysisId/quick
 * Get quick analysis results (faster but less detailed)
 */
router.post('/:analysisId/quick', async (req, res) => {
  try {
    const { analysisId } = req.params;
    const { content, sourceUrl, title, company, industry } = req.body;

    // Validate required fields
    if (!title || !company) {
      return res.status(400).json({
        success: false,
        error: 'Title and company are required fields'
      });
    }

    if (!content && !sourceUrl) {
      return res.status(400).json({
        success: false,
        error: 'Must provide either content or source URL'
      });
    }

    const analysisRequest: AnalysisRequest = {
      title,
      company,
      industry: industry || 'general'
    };

    if (content) {
      analysisRequest.content = content;
    } else if (sourceUrl) {
      analysisRequest.sourceUrl = sourceUrl;
    }

    // Perform quick analysis
    const quickResults = await analysisService.getQuickAnalysis(analysisRequest);

    res.json({
      success: true,
      analysisId,
      results: quickResults,
      completedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('Quick analysis error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to perform quick analysis'
    });
  }
});

/**
 * GET /api/analysis/:analysisId/stream
 * Stream analysis progress using Server-Sent Events
 */
router.get('/:analysisId/stream', (req, res) => {
  const { analysisId } = req.params;
  
  const analysis = analysisRequests.get(analysisId);
  
  if (!analysis) {
    return res.status(404).json({
      success: false,
      error: 'Analysis not found'
    });
  }

  // Set up Server-Sent Events
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });

  // Send initial status
  res.write(`data: ${JSON.stringify({
    stage: analysis.currentStage || 'pending',
    progress: analysis.progress || 0,
    status: analysis.status,
    message: analysis.message || 'Analysis pending'
  })}\n\n`);

  // Set up interval to send updates
  const interval = setInterval(() => {
    const currentAnalysis = analysisRequests.get(analysisId);
    if (!currentAnalysis) {
      clearInterval(interval);
      res.end();
      return;
    }

    res.write(`data: ${JSON.stringify({
      stage: currentAnalysis.currentStage || 'pending',
      progress: currentAnalysis.progress || 0,
      status: currentAnalysis.status,
      message: currentAnalysis.message || 'Analysis pending'
    })}\n\n`);

    // Close connection when analysis is complete or failed
    if (currentAnalysis.status === 'completed' || currentAnalysis.status === 'failed') {
      clearInterval(interval);
      res.end();
    }
  }, 1000); // Send updates every second

  // Clean up on client disconnect
  req.on('close', () => {
    clearInterval(interval);
  });
});

/**
 * POST /api/analysis/compare
 * Compare multiple analyses
 */
router.post('/compare', async (req, res) => {
  try {
    const { analysisIds } = req.body;

    if (!analysisIds || !Array.isArray(analysisIds) || analysisIds.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'At least 2 analysis IDs are required for comparison'
      });
    }

    // Get all analyses
    const analyses = [];
    for (const id of analysisIds) {
      const analysis = analysisRequests.get(id);
      if (!analysis || !analysis.results) {
        return res.status(404).json({
          success: false,
          error: `Analysis ${id} not found or not completed`
        });
      }
      analyses.push(analysis.results);
    }

    // Perform comparison
    const comparison = analysisService.compareAnalyses(analyses);

    res.json({
      success: true,
      comparison: comparison.comparison,
      summary: comparison.summary,
      analysisCount: analyses.length
    });

  } catch (error) {
    console.error('Comparison error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to compare analyses'
    });
  }
});

// In-memory storage for analysis requests (replace with database in production)
interface AnalysisRequestData {
  status: string;
  progress: number;
  results?: AnalysisResults;
  error?: string;
  createdAt: string;
  currentStage?: string;
  message?: string;
  completedAt?: string;
}
const analysisRequests = new Map<string, AnalysisRequestData>();

/**
 * Generate unique analysis ID
 */
function generateAnalysisId(): string {
  return 'analysis_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Process analysis asynchronously
 */
async function processAnalysis(analysisId: string, request: AnalysisRequest) {
  try {
    const analysis = analysisRequests.get(analysisId);
    if (!analysis) return;

    analysis.status = 'processing';
    analysis.currentStage = 'text_extraction';
    analysis.progress = 10;
    analysis.message = 'Starting analysis...';

    // Process with progress tracking
    const generator = analysisService.analyzeWithProgress(request);
    
    for await (const progress of generator) {
      analysis.currentStage = progress.stage;
      analysis.progress = progress.progress;
      analysis.status = progress.status;
      analysis.message = progress.message;
      
      if (progress.results) {
        analysis.results = progress.results as AnalysisResults;
      }
      
      if (progress.status === 'completed') {
        analysis.status = 'completed';
        analysis.completedAt = new Date().toISOString();
        break;
      } else if (progress.status === 'failed') {
        analysis.status = 'failed';
        analysis.error = progress.message;
        break;
      }
    }

  } catch (error) {
    console.error('Analysis processing error:', error);
    const analysis = analysisRequests.get(analysisId);
    if (analysis) {
      analysis.status = 'failed';
      analysis.error = error instanceof Error ? error.message : 'Analysis failed';
    }
  }
}

export default router;