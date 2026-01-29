import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const testAdminLogin = async () => {
  try {
    const API_URL = process.env.VITE_API_URL || 'http://localhost:5000/api';
    
    console.log('Testing admin login...');
    console.log('API URL:', API_URL);
    console.log('Endpoint:', `${API_URL}/admin/auth/login`);
    
    const credentials = {
      email: 'tolanicead@gmail.com',
      password: '112Teamall'
    };
    
    console.log('\nAttempting login with:');
    console.log('Email:', credentials.email);
    console.log('Password:', credentials.password);
    
    const response = await fetch(`${API_URL}/admin/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(credentials)
    });
    
    console.log('\nResponse status:', response.status);
    console.log('Response status text:', response.statusText);
    
    const data = await response.json();
    console.log('\nResponse data:', JSON.stringify(data, null, 2));
    
    if (response.ok) {
      console.log('\n✅ Login successful!');
    } else {
      console.log('\n❌ Login failed!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
};

testAdminLogin();
