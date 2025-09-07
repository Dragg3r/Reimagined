import sharp from "sharp";
import path from "path";
import fs from "fs/promises";

export class ImageProcessor {
  private uploadsDir = path.join(process.cwd(), "uploads");
  private backupsDir = path.join(process.cwd(), "backups");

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
    const processedFilename = `processed_${Date.now()}_${filename}`;
    const outputPath = path.join(this.uploadsDir, processedFilename);

    console.log('Processing image:', filename);
    console.log('Output path:', outputPath);
    console.log('Buffer size:', buffer.length);

    try {
      // Ensure the uploads directory exists
      await this.ensureDirectories();
      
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
      
      if (width && height) {
        // Create a watermark that matches the exact dimensions
        const watermarkSvg = `
          <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
            <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" 
                  font-family="Arial, sans-serif" font-size="24" font-weight="bold" 
                  fill="rgba(255,255,255,0.7)" opacity="0.8" 
                  transform="rotate(-45 ${width/2} ${height/2})">
              FOR DRIVE KL RENTAL SYSTEM USE ONLY
            </text>
          </svg>
        `;

        console.log('Applying watermark and saving to file...');
        // Apply watermark to the processed image
        await sharp(processedImage)
          .composite([{
            input: Buffer.from(watermarkSvg),
            blend: 'overlay'
          }])
          .jpeg({ quality: 92 })
          .toFile(outputPath);
      } else {
        console.log('Dimensions not available, saving without watermark...');
        // Fallback: save without watermark if dimensions are not available
        await sharp(processedImage).toFile(outputPath);
      }

      // Verify the file was created and has content
      try {
        const stats = await fs.stat(outputPath);
        console.log('File saved successfully. Size:', stats.size, 'bytes');
        
        if (stats.size === 0) {
          console.error('File was created but is empty (0 bytes)');
          throw new Error('File was created but contains no data');
        }
        
        if (stats.size < 100) {
          console.error('File size suspiciously small:', stats.size, 'bytes');
          throw new Error('File appears to be corrupted or incomplete');
        }
      } catch (verifyError) {
        console.error('File verification failed:', verifyError);
        throw new Error('File was not saved successfully');
      }

      return `/uploads/${processedFilename}`;
    } catch (error) {
      console.error('Error processing image:', error);
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      
      try {
        // Fallback: save original image without processing if there's an error
        console.log('Attempting fallback save...');
        await sharp(buffer)
          .resize(1200, 1200, { 
            fit: 'inside',
            withoutEnlargement: true 
          })
          .jpeg({ quality: 92 })
          .toFile(outputPath);
        
        // Verify the fallback file was created and has content
        const stats = await fs.stat(outputPath);
        console.log('Fallback file saved successfully. Size:', stats.size, 'bytes');
        
        if (stats.size === 0) {
          throw new Error('Fallback file was created but is empty (0 bytes)');
        }
        
        if (stats.size < 100) {
          throw new Error('Fallback file appears to be corrupted or incomplete');
        }
        
        return `/uploads/${processedFilename}`;
      } catch (fallbackError) {
        console.error('Fallback save also failed:', fallbackError);
        throw new Error(`Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  }

  async processSignature(dataUrl: string, filename: string): Promise<string> {
    const base64Data = dataUrl.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, 'base64');
    
    const processedFilename = `signature_${Date.now()}_${filename}`;
    const outputPath = path.join(this.uploadsDir, processedFilename);

    await sharp(buffer)
      .png()
      .toFile(outputPath);

    // Verify the file was created and has content
    try {
      const stats = await fs.stat(outputPath);
      if (stats.size === 0) {
        throw new Error('Signature file was created but is empty');
      }
    } catch (verifyError) {
      console.error('Signature file verification failed:', verifyError);
      throw new Error('Signature file was not saved successfully');
    }

    return `/uploads/${processedFilename}`;
  }

  async processVehiclePhoto(buffer: Buffer, filename: string): Promise<string> {
    const processedFilename = `vehicle_${Date.now()}_${filename}`;
    const outputPath = path.join(this.uploadsDir, processedFilename);

    // Process with 4:3 aspect ratio (800x600) with high quality optimization
    await sharp(buffer)
      .resize(800, 600, { 
        fit: 'cover', // Ensures exact 4:3 ratio by cropping if necessary
        position: 'center'
      })
      .jpeg({ 
        quality: 92,  // Higher quality for vehicle photos
        progressive: true,
        mozjpeg: true // Better compression
      })
      .toFile(outputPath);

    // Verify the file was created and has content
    try {
      const stats = await fs.stat(outputPath);
      if (stats.size === 0) {
        throw new Error('Vehicle photo file was created but is empty');
      }
    } catch (verifyError) {
      console.error('Vehicle photo file verification failed:', verifyError);
      throw new Error('Vehicle photo file was not saved successfully');
    }

    return `/uploads/${processedFilename}`;
  }
}

export const imageProcessor = new ImageProcessor();
