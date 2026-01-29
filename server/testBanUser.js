import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const testBanUser = async () => {
  try {
    // First, login as admin to get token
    console.log('1. Logging in as admin...');
    const loginResponse = await fetch('http://localhost:5000/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'tolanicead@gmail.com',
        password: '112Teamall'
      })
    });

    if (!loginResponse.ok) {
      throw new Error('Failed to login');
    }

    const { token } = await loginResponse.json();
    console.log('✅ Logged in successfully\n');

    // Get kane's user ID
    console.log('2. Finding kane\'s user ID...');
    const usersResponse = await fetch('http://localhost:5000/api/admin/users', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const { users } = await usersResponse.json();
    const kane = users.find(u => u.username === 'kane');
    
    if (!kane) {
      throw new Error('Kane not found');
    }

    console.log(`✅ Found kane: ${kane._id}\n`);

    // Ban kane
    console.log('3. Banning kane...');
    const banResponse = await fetch(`http://localhost:5000/api/admin/users/${kane._id}/ban`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        reason: 'Test ban from script',
        duration: 7 // 7 days
      })
    });

    console.log('Ban response status:', banResponse.status);
    const banResult = await banResponse.json();
    console.log('Ban response:', JSON.stringify(banResult, null, 2));

    if (banResponse.ok) {
      console.log('\n✅ Kane banned successfully!');
    } else {
      console.log('\n❌ Failed to ban kane');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
};

testBanUser();
