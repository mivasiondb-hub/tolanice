// Test the conversations API
const userId = '694c2298582a1fe2ddf4f953'; // Big Emerald

fetch(`http://localhost:5000/api/messages/conversations/${userId}`)
  .then(r => {
    console.log('Status:', r.status);
    return r.json();
  })
  .then(data => {
    console.log('\nConversations returned:', data.length);
    console.log(JSON.stringify(data, null, 2));
  })
  .catch(e => console.log('Error:', e.message));
