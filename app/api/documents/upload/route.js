import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { verifyToken } from '@/lib/auth';

export async function POST(request) {
  try {
    const tokenCookie = request.cookies.get('auth_token');
    if (!tokenCookie || !verifyToken(tokenCookie.value)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }

    const { file, name, fileType } = body;
    if (!file) {
      return NextResponse.json({ error: 'No file content received' }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    // Check if Cloudinary is fully configured and not using placeholder mock keys
    const isCloudinaryConfigured = 
      cloudName && 
      apiKey && 
      apiSecret && 
      cloudName !== 'devsamp_cloudinary' && 
      apiSecret !== 'mock_cloudinary_secret';

    if (isCloudinaryConfigured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });

      // Upload base64 string to Cloudinary
      // 'file' parameter must be a dataURI (e.g. data:image/png;base64,iVBORw...)
      const uploadResult = await cloudinary.uploader.upload(file, {
        folder: 'cyber_os_docs',
        resource_type: 'auto',
      });

      return NextResponse.json({
        success: true,
        fileUrl: uploadResult.secure_url,
        cloudinaryId: uploadResult.public_id,
      });
    } else {
      // Fallback: If Cloudinary is not configured, we return the base64 URI as is!
      return NextResponse.json({
        success: true,
        fileUrl: file, // Returns base64 as the file URL
        cloudinaryId: 'local_mock_' + Date.now(),
      });
    }
  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
