import sharp from "sharp";
import path from "path";
import fs from "fs/promises";
import { ObjectStorageService } from "../objectStorage";

export class ImageProcessor {
  private uploadsDir = path.join(process.cwd(), "app", "uploads");
  private backupsDir = path.join(process.cwd(), "app", "backups");
  private objectStorage = new ObjectStorageService();

  constructor() {
    this.ensureDirectories();
  }

  private async ensureDirectories() {
    try {
      await fs.mkdir(this.uploadsDir, { recursive: true });
      await fs.mkdir(this.backupsDir, { recursive: true });
    } catch (error) {
      console.error("Error creating directories:", error);
    }
  }

  async processAndWatermarkImage(buffer: Buffer, filename: string): Promise<string> {
    console.log('Processing image:', filename);
    console.log('Buffer size:', buffer.length);

    try {
      // Process the image with proper watermark handling
      console.log('Resizing and converting to JPEG...');
      const processedImage = await sharp(buffer)
        .resize(1200, 1200, { 
          fit: 'inside',
          withoutEnlargement: true 
        })
        .jpeg({ quality: 92 })
        .toBuffer();

      console.log('Processed image size:', processedImage.length);

      // Get the exact dimensions of the processed image
      const { width, height } = await sharp(processedImage).metadata();
      console.log('Image dimensions:', { width, height });
      
      let finalBuffer: Buffer;
      
      if (width && height) {
        // Create a watermark that matches the exact dimensions
        const watermarkSvg = `
          <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
            <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" 
                  font-family="Arial, sans-serif" font-size="24" font-weight="bold" 
                  fill="rgba(255,255,255,0.7)" opacity="0.8" 
                  transform="rotate(-45 ${width/2} ${height/2})">
              FOR REIMAGINED RENTALZ USE ONLY
            </text>
          </svg>
        `;

        console.log('Applying watermark...');
        // Apply watermark to the processed image
        finalBuffer = await sharp(processedImage)
          .composite([{
            input: Buffer.from(watermarkSvg),
            blend: 'overlay'
          }])
          .jpeg({ quality: 92 })
          .toBuffer();
      } else {
        console.log('Dimensions not available, using without watermark...');
        finalBuffer = processedImage;
      }

      // Upload to object storage
      console.log('Uploading to object storage...');
      const objectPath = await this.objectStorage.uploadFile(finalBuffer, filename, 'image/jpeg');
      console.log('File uploaded successfully to:', objectPath);
      
      return objectPath;
    } catch (error) {
      console.error('Error processing image:', error);
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      
      try {
        // Fallback: save original image without processing if there's an error
        console.log('Attempting fallback upload...');
        const fallbackBuffer = await sharp(buffer)
          .resize(1200, 1200, { 
            fit: 'inside',
            withoutEnlargement: true 
          })
          .jpeg({ quality: 92 })
          .toBuffer();
        
        const objectPath = await this.objectStorage.uploadFile(fallbackBuffer, filename, 'image/jpeg');
        console.log('Fallback file uploaded successfully to:', objectPath);
        
        return objectPath;
      } catch (fallbackError) {
        console.error('Fallback upload also failed:', fallbackError);
        throw new Error(`Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  }

  async processSignature(dataUrl: string, filename: string): Promise<string> {
    const base64Data = dataUrl.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, 'base64');
    
    const processedBuffer = await sharp(buffer)
      .png()
      .toBuffer();

    // Upload to object storage
    const objectPath = await this.objectStorage.uploadFile(processedBuffer, filename, 'image/png');
    console.log('Signature uploaded successfully to:', objectPath);
    
    return objectPath;
  }

  async processVehiclePhoto(buffer: Buffer, filename: string): Promise<string> {
    // Process with 4:3 aspect ratio (800x600) with high quality optimization
    const processedBuffer = await sharp(buffer)
      .resize(800, 600, { 
        fit: 'cover', // Ensures exact 4:3 ratio by cropping if necessary
        position: 'center'
      })
      .jpeg({ 
        quality: 92,  // Higher quality for vehicle photos
        progressive: true,
        mozjpeg: true // Better compression
      })
      .toBuffer();

    // Upload to object storage
    const objectPath = await this.objectStorage.uploadFile(processedBuffer, filename, 'image/jpeg');
    console.log('Vehicle photo uploaded successfully to:', objectPath);
    
    return objectPath;
  }
}

export const imageProcessor = new ImageProcessor();
