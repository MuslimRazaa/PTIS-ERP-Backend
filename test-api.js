// Test script to verify API endpoints
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testAPI() {
  console.log('Testing Course API Endpoints...\n');

  try {
    // Test GET /api/courses
    console.log('1. Testing GET /api/courses');
    const response = await axios.get(`${BASE_URL}/courses`);
    console.log(`   ✓ Success: Retrieved ${response.data.length} courses`);
    
    if (response.data.length > 0) {
      console.log(`   First course: ${response.data[0].course_title}`);
    }
    
    console.log('\n✓ All tests passed!');
  } catch (error) {
    console.error('✗ Error:', error.response?.data || error.message);
  }
}

testAPI();
