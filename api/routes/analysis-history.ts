import express from 'express';
import { AnalysisDatabaseService } from '../services/AnalysisDatabaseService.js';

const router = express.Router();
const databaseService = new AnalysisDatabaseService();

/**
 * GET /api/analysis/history
 * Get analysis history with optional filters
 */
router.get('/history', async (req, res) => {
  try {
    const { company, industry, limit = '20', search } = req.query;
    const limitNum = parseInt(limit as string, 10);

    let analyses;

    if (search) {
      analyses = await databaseService.searchAnalyses(search as string, limitNum);
    } else if (company) {
      analyses = await databaseService.getCompanyAnalysisHistory(company as string, limitNum);
    } else if (industry) {
      analyses = await databaseService.getIndustryAnalysisHistory(industry as string, limitNum);
    } else {
      analyses = await databaseService.getRecentAnalyses(limitNum);
    }

    res.json({
      success: true,
      analyses,
      count: analyses.length
    });
  } catch (error) {
    console.error('Error retrieving analysis history:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to retrieve analysis history'
    });
  }
});

/**
 * GET /api/analysis/stats
 * Get analysis statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await databaseService.getAnalysisStatistics();

    res.json({
      success: true,
      statistics: stats
    });
  } catch (error) {
    console.error('Error retrieving analysis statistics:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to retrieve analysis statistics'
    });
  }
});

/**
 * GET /api/analysis/record/:analysisId
 * Get specific analysis record by ID
 */
router.get('/record/:analysisId', async (req, res) => {
  try {
    const { analysisId } = req.params;

    const analysis = await databaseService.getAnalysisResults(analysisId);

    if (!analysis) {
      return res.status(404).json({
        success: false,
        error: 'Analysis not found'
      });
    }

    res.json({
      success: true,
      analysis
    });
  } catch (error) {
    console.error('Error retrieving analysis record:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to retrieve analysis record'
    });
  }
});

/**
 * DELETE /api/analysis/record/:analysisId
 * Delete specific analysis record
 */
router.delete('/record/:analysisId', async (req, res) => {
  try {
    const { analysisId } = req.params;

    const success = await databaseService.deleteAnalysis(analysisId);

    if (success) {
      res.json({
        success: true,
        message: 'Analysis deleted successfully'
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Analysis not found'
      });
    }
  } catch (error) {
    console.error('Error deleting analysis:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete analysis'
    });
  }
});

export default router;