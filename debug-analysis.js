import { AnalysisService } from './api/services/AnalysisService.ts';

async function debugAnalysis() {
  const analysisService = new AnalysisService();
  
  const request = {
    content: "TechCorp Inc. announced record-breaking profits of $2.5 billion this quarter, demonstrating their unparalleled market leadership. While some competitors struggled, TechCorp's innovative solutions continue to dominate the industry. The company's visionary CEO stated that their revolutionary technology will transform the entire sector.",
    title: "TechCorp Quarterly Earnings Press Release",
    company: "TechCorp Inc.",
    industry: "Technology"
  };
  
  try {
    console.log('Starting analysis...');
    const generator = analysisService.analyzeWithProgress(request);
    
    let result;
    let iterationCount = 0;
    
    for await (const progress of generator) {
      iterationCount++;
      console.log(`Progress #${iterationCount}:`, {
        stage: progress.stage,
        progress: progress.progress,
        status: progress.status,
        message: progress.message,
        hasResults: !!progress.results
      });
      
      if (progress.results) {
        result = progress.results;
      }
      
      if (progress.status === 'completed' && progress.stage === 'enhancement' && progress.progress === 100) {
        console.log('Got final completion status, breaking...');
        break;
      } else if (progress.status === 'failed') {
        console.error('Analysis failed:', progress.message);
        return;
      }
    }
    
    console.log(`Completed after ${iterationCount} iterations`);
    console.log('Final result:', result ? 'Results available' : 'No results');
    if (result) {
      console.log('Overall score:', result.overallScore);
      console.log('Full results keys:', Object.keys(result));
    }
    
  } catch (error) {
    console.error('Analysis error:', error);
    console.error('Stack:', error.stack);
  }
}

debugAnalysis();