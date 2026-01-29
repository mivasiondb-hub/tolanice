import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

// Log R2 configuration (without secrets)
console.log('R2 Config:', {
  accountId: process.env.R2_ACCOUNT_ID ? '✓ Set' : '✗ Missing',
  accessKeyId: process.env.R2_ACCESS_KEY_ID ? '✓ Set' : '✗ Missing',
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ? '✓ Set' : '✗ Missing',
  bucketName: process.env.R2_BUCKET_NAME || '✗ Missing',
  publicUrl: process.env.R2_PUBLIC_URL || '✗ Missing',
});

// Configure R2 client
const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
});

/**
 * Upload file to Cloudflare R2
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} fileName - Original filename
 * @param {string} mimeType - File MIME type
 * @returns {Promise<string>} - Public URL of uploaded file
 */
export const uploadToR2 = async (fileBuffer, fileName, mimeType) => {
  try {
    // Validate environment variables
    if (!process.env.R2_ACCOUNT_ID || !process.env.R2_ACCESS_KEY_ID || 
        !process.env.R2_SECRET_ACCESS_KEY || !process.env.R2_BUCKET_NAME) {
      throw new Error('R2 configuration is incomplete. Check environment variables.');
    }

    // Generate unique filename
    const fileExtension = fileName.split('.').pop();
    const uniqueFileName = `${uuidv4()}.${fileExtension}`;
    const key = `uploads/${uniqueFileName}`;

    console.log(`📤 Uploading to R2: ${key} (${mimeType}, ${fileBuffer.length} bytes)`);

    // Upload to R2
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      Body: fileBuffer,
      ContentType: mimeType,
    });

    await r2Client.send(command);

    // Return public URL
    const publicUrl = `${process.env.R2_PUBLIC_URL}/${key}`;
    console.log(`✅ Upload successful: ${publicUrl}`);
    return publicUrl;
  } catch (error) {
    console.error('R2 Upload Error:', error.message);
    console.error('R2 Upload Error Details:', error);
    throw new Error(`Failed to upload file to R2: ${error.message}`);
  }
};

/**
 * Upload multiple files to R2
 * @param {Array} files - Array of file objects with buffer, name, and mimeType
 * @returns {Promise<Array<string>>} - Array of public URLs
 */
export const uploadMultipleToR2 = async (files) => {
  try {
    const uploadPromises = files.map(file => 
      uploadToR2(file.buffer, file.name, file.mimeType)
    );
    return await Promise.all(uploadPromises);
  } catch (error) {
    console.error('Multiple R2 Upload Error:', error);
    throw new Error('Failed to upload files to R2');
  }
};
