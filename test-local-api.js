const testLocalChatApi = async () => {
  console.log('=== Testing Local /api/chat Endpoint ===');

  const requestData = {
    characterId: 'warm-boy',
    systemPrompt: '你是一个温柔的学长，说话亲切友好',
    messages: [
      { role: 'user', content: '你好呀' }
    ]
  };

  try {
    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestData),
    });

    console.log('Response Status:', response.status);
    const responseBody = await response.json();
    console.log('Response Body:', JSON.stringify(responseBody, null, 2));

    if (response.ok) {
      console.log('✅ Local API call successful');
    } else {
      console.log('❌ Local API call failed');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
};

testLocalChatApi();