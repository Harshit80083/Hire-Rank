import axios from 'axios';

const API_URL = 'http://localhost:3001/api';

async function verify() {
  console.log('--- Verification Started ---');
  
  const email = `test-user-${Date.now()}@example.com`;
  const password = 'Password123!';
  
  try {
    // 1. Register
    console.log('1. Registering new user...');
    await axios.post(`${API_URL}/auth/register`, {
      email,
      password,
      role: 'job_seeker'
    });
    
    // 2. Login
    console.log('2. Logging in...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
      email,
      password
    });
    const token = loginRes.data.accessToken;
    const authHeaders = { Authorization: `Bearer ${token}` };
    
    // 3. Update Profile with structured education
    console.log('3. Updating profile with structured education (UG/PG)...');
    const updateRes = await axios.put(`${API_URL}/profile`, {
      fullName: 'Verification Test User',
      location: 'New York',
      skills: ['TypeScript', 'Node.js'],
      workHistory: ['Software Engineer at Google'],
      education: [
        { type: 'UG', degree: 'B.Tech Computer Science', college: 'Stanford University' },
        { type: 'PG', degree: 'M.S. Artificial Intelligence', college: 'MIT' }
      ]
    }, { headers: authHeaders });
    
    // 4. Verify Profile
    console.log('4. Verifying saved profile data...');
    const profileRes = await axios.get(`${API_URL}/profile`, { headers: authHeaders });
    const savedEdu = profileRes.data.education;
    
    const ug = savedEdu.find((e: any) => e.type === 'UG');
    const pg = savedEdu.find((e: any) => e.type === 'PG');
    
    if (ug.college === 'Stanford University' && pg.college === 'MIT') {
      console.log('✅ Structured education saved correctly!');
    } else {
      console.error('❌ Data mismatch in saved profile:', savedEdu);
      throw new Error('Verification failed at step 4');
    }
    
    // 5. Verify AI Resume Generation (Mock Response)
    console.log('5. Verifying AI Resume generation...');
    const resumeRes = await axios.post(`${API_URL}/profile/generate-resume`, {}, { headers: authHeaders });
    const markdown = resumeRes.data.markdown;
    
    if (markdown.includes('Stanford University') && markdown.includes('MIT')) {
      console.log('✅ AI Resume includes structured education!');
    } else {
      console.error('❌ Structured education not found in AI resume:', markdown);
      throw new Error('Verification failed at step 5');
    }
    
    console.log('\n--- ✅ ALL VERIFICATIONS PASSED! ---');
    
  } catch (err: any) {
    console.error('❌ Verification failed:', err.response?.data || err.message);
    process.exit(1);
  }
}

verify();
