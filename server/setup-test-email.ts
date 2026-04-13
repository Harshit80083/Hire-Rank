import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';

async function setupTestEmail() {
  console.log('Generating test email account...');
  try {
    const account = await nodemailer.createTestAccount();
    console.log('Test Account Created!');
    console.log('User:', account.user);
    console.log('Pass:', account.pass);

    const envPath = path.join(__dirname, '.env');
    let envContent = fs.readFileSync(envPath, 'utf8');

    // Update SMTP settings
    envContent = envContent.replace(/SMTP_HOST=".*"/, `SMTP_HOST="smtp.ethereal.email"`);
    envContent = envContent.replace(/SMTP_PORT=".*"/, `SMTP_PORT="587"`);
    envContent = envContent.replace(/SMTP_USER=".*"/, `SMTP_USER="${account.user}"`);
    envContent = envContent.replace(/SMTP_PASS=".*"/, `SMTP_PASS="${account.pass}"`);
    envContent = envContent.replace(/EMAIL_FROM=".*"/, `EMAIL_FROM="noreply@jobportal.dev"`);

    fs.writeFileSync(envPath, envContent);
    console.log('.env file updated with Ethereal credentials!');
    console.log('\nIMPORTANT: You can view sent emails at: https://ethereal.email/messages');
  } catch (error) {
    console.error('Failed to create test account:', error);
  }
}

setupTestEmail();
