import axios from 'axios';

async function checkAnalysisStatus() {
  const analysisId = 'analysis_1763661122592_14aq3yf2v';
  
  try {
    // Check status
    console.log('Checking analysis status...');
    const statusResponse = await axios.get(`http://localhost:3001/api/analysis/${analysisId}/status`);
    console.log('Status Response:');
    console.log(JSON.stringify(statusResponse.data, null, 2));
    
    // Wait a bit for processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Check results
    console.log('\nChecking analysis results...');
    const resultsResponse = await axios.get(`http://localhost:3001/api/analysis/${analysisId}/results`);
    console.log('Results Response:');
    console.log(JSON.stringify(resultsResponse.data, null, 2));
    
  } catch (error) {
    console.error('Error checking analysis:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
  }
}

checkAnalysisStatus();