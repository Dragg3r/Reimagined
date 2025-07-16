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

    try {
      // Process the image with proper watermark handling
      const processedImage = await sharp(buffer)
        .resize(1200, 1200, { 
          fit: 'inside',
          withoutEnlargement: true 
        })
        .jpeg({ quality: 80 })
        .toBuffer();

      // Get the exact dimensions of the processed image
      const { width, height } = await sharp(processedImage).metadata();
      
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

        // Apply watermark to the processed image
        await sharp(processedImage)
          .composite([{
            input: Buffer.from(watermarkSvg),
            blend: 'overlay'
          }])
          .jpeg({ quality: 80 })
          .toFile(outputPath);
      } else {
        // Fallback: save without watermark if dimensions are not available
        await sharp(processedImage).toFile(outputPath);
      }

      return `/uploads/${processedFilename}`;
    } catch (error) {
      console.error('Error processing image:', error);
      // Fallback: save original image without processing if there's an error
      await sharp(buffer)
        .resize(1200, 1200, { 
          fit: 'inside',
          withoutEnlargement: true 
        })
        .jpeg({ quality: 80 })
        .toFile(outputPath);

      return `/uploads/${processedFilename}`;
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

    return `/uploads/${processedFilename}`;
  }

  async processVehiclePhoto(buffer: Buffer, filename: string): Promise<string> {
    const processedFilename = `vehicle_${Date.now()}_${filename}`;
    const outputPath = path.join(this.uploadsDir, processedFilename);

    await sharp(buffer)
      .resize(800, 600, { 
        fit: 'inside',
        withoutEnlargement: true 
      })
      .jpeg({ quality: 85 })
      .toFile(outputPath);

    return `/uploads/${processedFilename}`;
  }
}

export const imageProcessor = new ImageProcessor();
