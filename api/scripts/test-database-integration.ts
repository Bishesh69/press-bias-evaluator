import * as dotenv from 'dotenv';
import { AnalysisService } from '../services/AnalysisService';
import { AnalysisDatabaseService } from '../services/AnalysisDatabaseService';

// Load environment variables
dotenv.config({ path: './api/.env' });

async function testDatabaseIntegration() {
  console.log('🧪 Testing Database Integration...\n');
  
  const analysisService = new AnalysisService();
  const databaseService = new AnalysisDatabaseService();
  
  // Test data
  const testText = `TechCorp Inc. today announced record-breaking quarterly earnings of $2.5 billion, representing a 45% increase year-over-year. The company's innovative AI solutions have revolutionized the industry, setting new standards for excellence. "We are incredibly proud of our achievements," said CEO John Smith. "Our dedicated team of over 10,000 employees worldwide continues to deliver exceptional results." The company's stock price has soared 85% this year, significantly outperforming competitors. Analysts predict continued growth trajectory with projected revenue of $12 billion for next year.`;
  
  const testData = {
    title: 'TechCorp Quarterly Earnings Release',
    company: 'TechCorp Inc.',
    industry: 'Technology',
    content: testText
  };
  
  try {
    console.log('📊 Running bias analysis...');
    
    // Run analysis with progress tracking
    const analysisResults = await analysisService.analyzeWithProgress({
      content: testData.content,
      title: testData.title,
      company: testData.company,
      industry: testData.industry
    });
    
    // Wait for final results
    let finalResults = null;
    for await (const progress of analysisResults) {
      console.log(`Progress: ${progress.stage} - ${progress.progress}% - Status: ${progress.status}`);
      if (progress.status === 'completed' && progress.results) {
        finalResults = progress.results;
        break;
      }
    }
    
    if (!finalResults) {
      throw new Error('Analysis did not complete successfully');
    }
    
    console.log('\n✅ Analysis completed successfully!');
    console.log(`Overall Score: ${finalResults.overallScore}/100`);
    console.log(`Severity: ${finalResults.severity}`);
    console.log(`Confidence: ${(finalResults.confidenceLevel * 100).toFixed(1)}%`);
    
    // Test storing results in database
    console.log('\n💾 Storing results in database...');
    
    // Debug the content hash
    const crypto = await import('crypto');
    const contentHash = crypto.createHash('sha256').update(testData.content.trim()).digest('hex');
    console.log(`Content hash length: ${contentHash.length}`);
    console.log(`Content hash: ${contentHash}`);
    
    try {
      await databaseService.storeAnalysisResults(
        testData.title,
        testData.company,
        testData.industry,
        finalResults,
        testData.content
      );
      console.log('✅ Results stored successfully!');
    } catch (error: unknown) {
      const errorMessage = (error as Error).message;
      if (errorMessage.includes('duplicate key value violates unique constraint')) {
        console.log('✅ Duplicate detection working - analysis already exists for this content');
      } else {
        throw error;
      }
    }
    
    // Test retrieving analysis history
    console.log('\n📚 Retrieving analysis history...');
    const history = await databaseService.getCompanyAnalysisHistory(testData.company);
    console.log(`Found ${history.length} analysis records for ${testData.company}`);
    
    if (history.length > 0) {
      const latestAnalysis = history[0];
      console.log(`Latest analysis ID: ${latestAnalysis.id}`);
      console.log(`Overall score: ${latestAnalysis.overall_score}/100`);
      console.log(`Created at: ${latestAnalysis.created_at}`);
      
      // Test retrieving specific analysis details
      console.log('\n🔍 Retrieving detailed analysis...');
      const detailedAnalysis = await databaseService.getAnalysisResults(latestAnalysis.id);
      if (detailedAnalysis) {
        console.log('Detailed analysis retrieved successfully!');
        console.log(`Breakdown: ${JSON.stringify(detailedAnalysis.breakdown, null, 2)}`);
      }
    }
    
    // Test statistics
    console.log('\n📈 Retrieving statistics...');
    const stats = await databaseService.getAnalysisStatistics();
    console.log('Statistics:', JSON.stringify(stats, null, 2));
    
    // Test content hash duplicate detection
    console.log('\n🔄 Testing duplicate detection...');
    const cryptoModule = await import('crypto');
    const duplicateHash = cryptoModule.createHash('sha256').update(testData.content.trim()).digest('hex');
    console.log(`Content hash: ${duplicateHash}`);
    
    const existingAnalysis = await databaseService.checkExistingAnalysis(duplicateHash);
    if (existingAnalysis) {
      console.log('✅ Duplicate detection working - found existing analysis');
      console.log(`Existing analysis ID: ${existingAnalysis.id}`);
    } else {
      console.log('❌ Duplicate detection issue - should have found existing analysis');
    }
    
    console.log('\n🎉 Database integration test completed successfully!');
    
  } catch (error) {
    console.error('❌ Database integration test failed:', error);
    process.exit(1);
  }
}

// Run the test
testDatabaseIntegration().catch(console.error);