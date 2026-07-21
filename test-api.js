require('dotenv').config();

const CHAT_API_KEY = process.env.CHAT_API_KEY;
const CHAT_API_URL = process.env.CHAT_API_URL;
const CHAT_MODEL = process.env.CHAT_MODEL;

console.log('=== Environment Variables ===');
console.log('CHAT_API_KEY:', CHAT_API_KEY ? 'Set (' + CHAT_API_KEY.length + ' chars)' : 'Not set');
console.log('CHAT_API_URL:', CHAT_API_URL || 'Not set');
console.log('CHAT_MODEL:', CHAT_MODEL || 'Not set');

const testChatApi = async () => {
  console.log('\n=== Testing Chat API ===');
  
  if (!CHAT_API_KEY || !CHAT_API_URL || !CHAT_MODEL) {
    console.error('❌ Missing required environment variables');
    return;
  }

  const requestData = {
    model: CHAT_MODEL,
    stream: false,
    messages: [
      {
        role: 'user',
        content: [{ type: 'text', text: 'Hello, how are you?' }]
      }
    ]
  };

  console.log('Request URL:', CHAT_API_URL);
  console.log('Request Body:', JSON.stringify(requestData, null, 2));

  try {
    const response = await fetch(CHAT_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CHAT_API_KEY}`
      },
      body: JSON.stringify(requestData),
      timeout: 30000
    });

    console.log('Response Status:', response.status);
    console.log('Response Headers:', JSON.stringify(Object.fromEntries(response.headers), null, 2));
    
    const responseBody = await response.json();
    console.log('Response Body:', JSON.stringify(responseBody, null, 2));
    
    if (response.ok) {
      console.log('✅ API call successful');
    } else {
      console.log('❌ API call failed with status:', response.status);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Error details:', error);
  }
};

testChatApi();