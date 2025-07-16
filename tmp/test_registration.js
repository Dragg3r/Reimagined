const fs = require('fs');
const FormData = require('form-data');
const fetch = require('node-fetch');

// Create a simple test image (1x1 pixel PNG)
const testImageBuffer = Buffer.from([
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
  0x89, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9C, 0x63, 0x60, 0x60, 0xF8, 0x0F,
  0x00, 0x00, 0x84, 0x02, 0x3D, 0x8D, 0x7F, 0xC8, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44,
  0xAE, 0x42, 0x60, 0x82
]);

async function testRegistration() {
  const form = new FormData();
  
  // Add form fields
  form.append('fullName', 'Test User');
  form.append('email', 'testuser2@example.com');
  form.append('hashedPassword', 'testpassword123');
  form.append('phone', '+60123456789');
  form.append('address', 'Test Address');
  form.append('icPassportNumber', '123456789012');
  form.append('socialMediaHandle', '@testuser');
  
  // Add file uploads
  form.append('icPassport', testImageBuffer, {
    filename: 'test.png',
    contentType: 'image/png'
  });
  form.append('utilityBill', testImageBuffer, {
    filename: 'test.png',
    contentType: 'image/png'
  });

  try {
    const response = await fetch('http://localhost:5000/api/customers/register', {
      method: 'POST',
      body: form
    });
    
    console.log('Status:', response.status);
    const result = await response.text();
    console.log('Response:', result);
  } catch (error) {
    console.error('Error:', error);
  }
}

testRegistration();