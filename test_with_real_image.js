import fs from 'fs';
import FormData from 'form-data';
import fetch from 'node-fetch';
import sharp from 'sharp';

// Create a realistic test image using Sharp
async function createTestImage() {
  const buffer = await sharp({
    create: {
      width: 300,
      height: 400,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
  .png()
  .toBuffer();
  
  return buffer;
}

async function testRegistration() {
  try {
    console.log('Creating test image...');
    const testImageBuffer = await createTestImage();
    
    const form = new FormData();
    
    // Add form fields
    form.append('fullName', 'Test User');
    form.append('email', 'testuser5@example.com');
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

    console.log('Sending registration request...');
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