
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

async function test() {
  try {
    const hash = await bcrypt.hash('password123', 10);
    console.log('Bcrypt hash successful:', hash);
    const match = await bcrypt.compare('password123', hash);
    console.log('Bcrypt compare successful:', match);
    
    const token = jwt.sign({ test: true }, 'secret');
    console.log('JWT sign successful:', token);
    const decoded = jwt.verify(token, 'secret');
    console.log('JWT verify successful:', decoded);
    
    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
}

test();
