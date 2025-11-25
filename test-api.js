import axios from 'axios';

async function testBiasDetection() {
  try {
    const response = await axios.post('http://localhost:3001/api/analysis/create', {
      content: "TechCorp Inc. announced record-breaking profits of $2.5 billion this quarter, demonstrating their unparalleled market leadership. While some competitors struggled, TechCorp's innovative solutions continue to dominate the industry. The company's visionary CEO stated that their revolutionary technology will transform the entire sector.",
      title: "TechCorp Quarterly Earnings Press Release",
      company: "TechCorp Inc.",
      industry: "Technology"
    });
    
    console.log('API Response:');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.error('Error testing API:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
  }
}

testBiasDetection();