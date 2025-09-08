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

      // Save to app storage
      console.log('Saving to app storage...');
      const timestamp = Date.now();
      const processedFilename = `processed_${timestamp}_${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      const filePath = path.join(this.uploadsDir, processedFilename);
      
      await fs.writeFile(filePath, finalBuffer);
      console.log('File saved successfully to:', filePath);
      
      return `/uploads/${processedFilename}`;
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
        
        const timestamp = Date.now();
        const fallbackFilename = `fallback_${timestamp}_${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
        const fallbackPath = path.join(this.uploadsDir, fallbackFilename);
        
        await fs.writeFile(fallbackPath, fallbackBuffer);
        console.log('Fallback file saved successfully to:', fallbackPath);
        
        return `/uploads/${fallbackFilename}`;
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

    // Save to app storage
    const timestamp = Date.now();
    const signatureFilename = `signature_${timestamp}_${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = path.join(this.uploadsDir, signatureFilename);
    
    await fs.writeFile(filePath, processedBuffer);
    console.log('Signature saved successfully to:', filePath);
    
    return `/uploads/${signatureFilename}`;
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

    // Save to app storage  
    const timestamp = Date.now();
    const vehicleFilename = `vehicle_${timestamp}_${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = path.join(this.uploadsDir, vehicleFilename);
    
    await fs.writeFile(filePath, processedBuffer);
    console.log('Vehicle photo saved successfully to:', filePath);
    
    return `/uploads/${vehicleFilename}`;
  }
}

export const imageProcessor = new ImageProcessor();
