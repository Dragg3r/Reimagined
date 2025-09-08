import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { Rental, Customer } from "@shared/schema";
import { ObjectStorageService } from "../objectStorage";

export class PDFGenerator {
  private backupsDir = path.join(process.cwd(), "app", "backups");
  private objectStorageService = new ObjectStorageService();

  constructor() {
    this.ensureBackupsDirectory();
  }

  private async ensureBackupsDirectory() {
    try {
      await fs.promises.mkdir(this.backupsDir, { recursive: true });
    } catch (error) {
      console.error("Error creating backups directory:", error);
    }
  }

  // Check if we need a new page and add it if necessary
  private checkPageBreak(doc: PDFKit.PDFDocument, requiredSpace: number = 100) {
    // Reduce max Y position to prevent text overlapping
    if (doc.y > 680 - requiredSpace) {
      doc.addPage();
      doc.y = 50;
      return true;
    }
    return false;
  }

  async generateRentalAgreement(rental: Rental, customer: Customer): Promise<string> {
    const filename = `${customer.fullName.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '')}-${new Date().toISOString().split('T')[0]}-agreement.pdf`;
    const filePath = path.join(this.backupsDir, filename);

    console.log('Generating PDF for rental:', rental.id);
    console.log('Customer:', customer.fullName);
    console.log('PDF filename:', filename);
    console.log('PDF path:', filePath);

    // Ensure the backups directory exists
    await this.ensureBackupsDirectory();

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const stream = fs.createWriteStream(filePath);
      
      stream.on('error', (error) => {
        console.error('Stream error:', error);
        reject(error);
      });
      
      stream.on('finish', async () => {
        console.log('PDF generated successfully:', filePath);
        // Verify the file exists and has content
        if (fs.existsSync(filePath)) {
          const stats = fs.statSync(filePath);
          console.log('PDF file size:', stats.size, 'bytes');
          if (stats.size > 0) {
            // Upload to object storage for permanent storage
            try {
              const pdfBuffer = await fs.promises.readFile(filePath);
              const objectPath = await this.objectStorageService.uploadPDF(pdfBuffer, filename);
              console.log('✅ PDF uploaded to PERMANENT object storage:', objectPath);
            } catch (uploadError) {
              console.error('❌ Failed to upload PDF to object storage:', uploadError);
              // Continue - local file still exists
            }
            resolve(`/backups/${filename}`);
          } else {
            reject(new Error('PDF file was created but is empty'));
          }
        } else {
          reject(new Error('PDF file was not created'));
        }
      });
      
      doc.pipe(stream);

      // Add professional header with logo and styling
      this.addModernHeader(doc);
      
      // Add customer information section
      this.addCustomerSection(doc, customer);
      
      // Add vehicle information section
      this.addVehicleSection(doc, rental);
      
      // Add rental details section
      this.addRentalDetailsSection(doc, rental);
      
      // Add payment information section
      this.addPaymentSection(doc, rental);

      // Terms and Conditions - Start on new page to avoid overlapping
      doc.addPage();
      doc.y = 50;
      this.addModernTermsSection(doc);

      // Vehicle Photos - Start on new page to avoid overlapping
      doc.addPage();
      doc.y = 50;
      this.addModernPhotosSection(doc, rental);

      // Digital signature section - Ensure enough space
      this.checkPageBreak(doc, 250);
      this.addModernSignatureSection(doc, rental, customer);

      // Finalize the PDF
      doc.end();
    });
  }

  private getFuelLevelText(level: number): string {
    const levels = ['Empty', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8', 'Full'];
    return levels[level] || 'Unknown';
  }

  private addModernHeader(doc: PDFKit.PDFDocument) {
    // Add Reimagined Rentalz logo with professional positioning
    const logoPath = path.join(process.cwd(), 'server/assets/reimagined-rentalz-logo.png');
    if (fs.existsSync(logoPath)) {
      try {
        doc.image(logoPath, 50, 50, { width: 120, height: 40 });
      } catch (error) {
        console.error('Error adding logo:', error);
      }
    }

    // Modern header styling with Reimagined Rentalz branding
    doc.fontSize(24).font('Helvetica-Bold')
       .fillColor('#1a365d')
       .text('REIMAGINED RENTALZ', 200, 50);

    // Professional subtitle with accent color
    doc.fontSize(18).font('Helvetica-Bold')
       .fillColor('#c53030')
       .text('VEHICLE RENTAL AGREEMENT', 50, 90, { align: 'center' });
    
    // Reset color for body text
    doc.fillColor('#000000');
    
    // Add decorative line
    doc.strokeColor('#e2e8f0')
       .lineWidth(2)
       .moveTo(50, 120)
       .lineTo(550, 120)
       .stroke();
    
    doc.y = 140; // Set position for next content
  }

  private addCustomerSection(doc: PDFKit.PDFDocument, customer: Customer) {
    // Section header
    doc.rect(50, doc.y, 500, 25)
       .fillAndStroke('#f7fafc', '#e2e8f0');
    
    doc.fontSize(12).font('Helvetica-Bold')
       .fillColor('#2d3748')
       .text('CUSTOMER INFORMATION', 60, doc.y - 15);
    
    doc.fillColor('#000000');
    doc.y += 35;
    
    // Customer details in organized layout
    const startY = doc.y;
    doc.fontSize(10).font('Helvetica-Bold')
       .fillColor('#4a5568');
    
    // Left column
    doc.text('Full Name:', 60, startY);
    doc.text('IC/Passport:', 60, startY + 15);
    doc.text('Email:', 60, startY + 30);
    doc.text('Phone:', 60, startY + 45);
    
    // Right column headers
    doc.text('Address:', 300, startY);
    doc.text('Social Media:', 300, startY + 30);
    
    // Values
    doc.fontSize(10).font('Helvetica')
       .fillColor('#1a202c');
    
    doc.text(customer.fullName, 120, startY);
    doc.text(customer.icPassportNumber || 'N/A', 120, startY + 15);
    doc.text(customer.email, 120, startY + 30);
    doc.text(customer.phone, 120, startY + 45);
    doc.text(customer.address, 350, startY, { width: 200 });
    doc.text(customer.socialMediaHandle || 'N/A', 350, startY + 30);
    
    doc.y = startY + 70;

    // Add customer IC/Passport photo if available
    if (customer.icPassportUrl && fs.existsSync(path.join(process.cwd(), customer.icPassportUrl.replace('/', '')))) {
      try {
        this.checkPageBreak(doc, 100);
        doc.fontSize(10).font('Helvetica-Bold')
           .fillColor('#2b6cb0')
           .text('IDENTIFICATION DOCUMENT', 60, doc.y);
        
        doc.y += 15;
        doc.rect(60, doc.y, 180, 100)
           .lineWidth(1)
           .strokeColor('#e2e8f0')
           .stroke();
        
        doc.image(path.join(process.cwd(), customer.icPassportUrl.replace('/', '')), 65, doc.y + 5, { 
          width: 170, 
          height: 90,
          fit: [170, 90]
        });
        
        doc.y += 110;
      } catch (error) {
        console.error('Error adding IC/Passport photo:', error);
      }
    }
    
    doc.y += 20; // Section spacing
  }

  private addVehicleSection(doc: PDFKit.PDFDocument, rental: Rental) {
    this.checkPageBreak(doc, 80);
    
    // Section header
    doc.rect(50, doc.y, 500, 25)
       .fillAndStroke('#f0fff4', '#9ae6b4');
    
    doc.fontSize(12).font('Helvetica-Bold')
       .fillColor('#2d3748')
       .text('VEHICLE INFORMATION', 60, doc.y - 15);
    
    doc.fillColor('#000000');
    doc.y += 35;
    
    const startY = doc.y;
    doc.fontSize(10).font('Helvetica-Bold')
       .fillColor('#4a5568');
    
    // Vehicle details
    doc.text('Vehicle:', 60, startY);
    doc.text('Color:', 60, startY + 15);
    doc.text('Mileage Limit:', 60, startY + 30);
    
    doc.text('Extra Fee:', 300, startY);
    doc.text('Fuel Level:', 300, startY + 15);
    doc.text('Current Mileage:', 300, startY + 30);
    
    // Values
    doc.fontSize(10).font('Helvetica')
       .fillColor('#1a202c');
    
    doc.text(rental.vehicle, 120, startY);
    doc.text(rental.color, 120, startY + 15);
    doc.text(`${rental.mileageLimit.toLocaleString()} KM`, 120, startY + 30);
    
    doc.text(`RM ${rental.extraMileageCharge}/km`, 370, startY);
    doc.text(this.getFuelLevelText(rental.fuelLevel), 370, startY + 15);
    doc.text(`${rental.currentMileage || 0} km`, 370, startY + 30);
    
    doc.y = startY + 60;
  }

  private addRentalDetailsSection(doc: PDFKit.PDFDocument, rental: Rental) {
    this.checkPageBreak(doc, 80);
    
    // Section header
    doc.rect(50, doc.y, 500, 25)
       .fillAndStroke('#fff5f5', '#fc8181');
    
    doc.fontSize(12).font('Helvetica-Bold')
       .fillColor('#2d3748')
       .text('RENTAL PERIOD', 60, doc.y - 15);
    
    doc.fillColor('#000000');
    doc.y += 35;
    
    // Rental period in card layout
    const cardY = doc.y;
    doc.rect(60, cardY, 480, 40)
       .fillAndStroke('#f8fafc', '#cbd5e0');
    
    doc.fontSize(10).font('Helvetica-Bold')
       .fillColor('#2b6cb0');
    
    doc.text('Start Date', 80, cardY + 8);
    doc.text('End Date', 250, cardY + 8);
    doc.text('Duration', 420, cardY + 8);
    
    doc.fontSize(10).font('Helvetica')
       .fillColor('#1a202c');
    
    doc.text(new Date(rental.startDate).toLocaleDateString('en-GB'), 80, cardY + 22);
    doc.text(new Date(rental.endDate).toLocaleDateString('en-GB'), 250, cardY + 22);
    doc.text(`${rental.totalDays} Days`, 420, cardY + 22);
    
    doc.y = cardY + 55;
  }

  private addPaymentSection(doc: PDFKit.PDFDocument, rental: Rental) {
    this.checkPageBreak(doc, 150);
    
    // Section header
    doc.rect(50, doc.y, 500, 25)
       .fillAndStroke('#fffaf0', '#f6ad55');
    
    doc.fontSize(12).font('Helvetica-Bold')
       .fillColor('#2d3748')
       .text('PAYMENT BREAKDOWN', 60, doc.y - 15);
    
    doc.fillColor('#000000');
    doc.y += 35;
    
    // Payment table
    const tableY = doc.y;
    
    // Table header
    doc.rect(60, tableY, 480, 20)
       .fillAndStroke('#2b6cb0', '#2b6cb0');
    
    doc.fontSize(10).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('Description', 80, tableY + 6)
       .text('Amount (RM)', 450, tableY + 6);
    
    doc.fillColor('#000000');
    
    // Table rows
    const rows = [
      ['Rental Per Day', `${parseFloat(rental.rentalPerDay).toFixed(2)}`],
      ['Total Days', `${rental.totalDays} days`],
      ['Subtotal', `${(parseFloat(rental.rentalPerDay) * rental.totalDays).toFixed(2)}`],
      ['Security Deposit', `${parseFloat(rental.deposit).toFixed(2)}`],
      ['Discount Applied', `-${parseFloat(rental.discount).toFixed(2)}`]
    ];
    
    rows.forEach((row, index) => {
      const rowY = tableY + 20 + (index * 18);
      const isEven = index % 2 === 0;
      
      doc.rect(60, rowY, 480, 18)
         .fillAndStroke(isEven ? '#f8fafc' : '#ffffff', '#e2e8f0');
      
      doc.fontSize(9).font('Helvetica')
         .fillColor('#4a5568')
         .text(row[0], 80, rowY + 5)
         .text(row[1], 450, rowY + 5);
    });
    
    // Grand total
    const totalY = tableY + 20 + (rows.length * 18);
    doc.rect(60, totalY, 480, 25)
       .fillAndStroke('#2d5a27', '#2d5a27');
    
    doc.fontSize(12).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('GRAND TOTAL', 80, totalY + 8)
       .text(`RM ${parseFloat(rental.grandTotal).toFixed(2)}`, 420, totalY + 8);
    
    doc.y = totalY + 40;
  }

  private addModernTermsSection(doc: PDFKit.PDFDocument) {
    // Modern terms header
    doc.rect(50, doc.y, 500, 30)
       .fillAndStroke('#1a365d', '#1a365d');
    
    doc.fontSize(14).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('TERMS & CONDITIONS', 60, doc.y - 20);
    
    doc.fillColor('#000000');
    doc.y += 40;
    
    // Introduction
    doc.fontSize(9).font('Helvetica')
       .fillColor('#4a5568')
       .text('This Agreement outlines the terms for vehicle rental from Reimagined Rentalz. By signing, the Renter agrees to these clauses.', 50, doc.y, {
         width: 500,
         align: 'justify'
       });
    
    doc.y += 25;
    
    const terms = [
      {
        title: '1. RENTAL PERIOD AND VEHICLE USAGE',
        items: [
          'Genting Highland Usage: Additional RM150-350 surcharge applies.',
          'Early Termination: No refunds for early returns.',
          'Late Return: RM25-300/hour penalty for late returns.',
          'Mileage: Overage charge RM1.50-5.00/km for exceeded limits.',
          'Fuel: Return with same fuel level or pay RM50-200 refueling charge.'
        ]
      },
      {
        title: '2. DRIVER AUTHORIZATION & RESPONSIBILITIES',
        items: [
          'Only authorized drivers listed may operate the vehicle.',
          'Renter responsible for all fines, summons, and tolls.',
          'Violations void agreement and forfeit deposit.'
        ]
      },
      {
        title: '3. VEHICLE CARE AND PROHIBITED ACTIONS',
        items: [
          'No unauthorized workshop visits or modifications.',
          'No abuse (drifting, burnouts, off-road use).',
          'No smoking, pets, or illegal activities in vehicle.',
          'Report accidents immediately to authorities and company.'
        ]
      },
      {
        title: '4. FINANCIAL OBLIGATIONS',
        items: [
          'Full payment required upon booking confirmation.',
          'Security deposit held until vehicle return.',
          'Additional charges deducted from deposit.',
          'Outstanding amounts payable immediately.'
        ]
      }
    ];

    terms.forEach(section => {
      this.checkPageBreak(doc, 60);
      
      doc.fontSize(10).font('Helvetica-Bold')
         .fillColor('#2b6cb0')
         .text(section.title, 50, doc.y);
      
      doc.y += 15;
      
      section.items.forEach(item => {
        this.checkPageBreak(doc, 15);
        doc.fontSize(8).font('Helvetica')
           .fillColor('#4a5568')
           .text(`• ${item}`, 60, doc.y, { width: 480 });
        doc.y += 12;
      });
      
      doc.y += 10;
    });
  }

  private addModernPhotosSection(doc: PDFKit.PDFDocument, rental: Rental) {
    // Photos header
    doc.rect(50, doc.y, 500, 30)
       .fillAndStroke('#2d5a27', '#2d5a27');
    
    doc.fontSize(14).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('VEHICLE CONDITION DOCUMENTATION', 60, doc.y - 20);
    
    doc.fillColor('#000000');
    doc.y += 40;
    
    const photos = rental.vehiclePhotos as Record<string, string>;
    
    if (!photos || Object.keys(photos).length === 0) {
      doc.fontSize(10).font('Helvetica')
         .fillColor('#718096')
         .text('No vehicle photos available for this rental.', 50, doc.y, { align: 'center' });
      doc.y += 30;
      return;
    }
    
    let photoCount = 0;
    const photosPerRow = 2;
    const photoWidth = 200;
    const photoHeight = 130;
    
    for (const [photoType, photoUrl] of Object.entries(photos)) {
      if (photoUrl) {
        try {
          // Build proper file path
          let imagePath: string;
          if (photoUrl.startsWith('/uploads/')) {
            imagePath = path.join(process.cwd(), 'app', photoUrl.substring(1));
          } else if (photoUrl.startsWith('/')) {
            imagePath = path.join(process.cwd(), 'app', photoUrl.substring(1));
          } else {
            imagePath = path.join(process.cwd(), 'app', 'uploads', photoUrl);
          }
          
          // Check if file exists
          if (!fs.existsSync(imagePath)) {
            console.log(`Photo not found at: ${imagePath}`);
            continue;
          }
          
          // Check if we need space for a photo
          this.checkPageBreak(doc, photoHeight + 40);
          
          const isLeftColumn = photoCount % photosPerRow === 0;
          const currentX = isLeftColumn ? 60 : 320;
          
          if (isLeftColumn && photoCount > 0) {
            doc.y += 20; // Space between rows
          }
          
          const currentY = doc.y;
          
          // Photo title
          doc.fontSize(9).font('Helvetica-Bold')
             .fillColor('#2b6cb0')
             .text(this.formatPhotoLabel(photoType), currentX, currentY);
          
          // Photo frame
          doc.rect(currentX, currentY + 15, photoWidth, photoHeight)
             .lineWidth(1)
             .strokeColor('#e2e8f0')
             .stroke();
          
          // Add photo
          doc.image(imagePath, 
                   currentX + 5, currentY + 20, { 
                     width: photoWidth - 10, 
                     height: photoHeight - 10,
                     fit: [photoWidth - 10, photoHeight - 10]
                   });
          
          photoCount++;
          
          // Update Y position after completing a row
          if (photoCount % photosPerRow === 0) {
            doc.y = currentY + photoHeight + 25;
          }
          
        } catch (error) {
          console.error('Error adding photo:', error);
        }
      }
    }
    
    // If we ended on an incomplete row, adjust Y position
    if (photoCount % photosPerRow !== 0) {
      doc.y += photoHeight + 25;
    }
  }

  private addModernSignatureSection(doc: PDFKit.PDFDocument, rental: Rental, customer: Customer) {
    this.checkPageBreak(doc, 200);
    
    // Signature header
    doc.rect(50, doc.y, 500, 30)
       .fillAndStroke('#553c9a', '#553c9a');
    
    doc.fontSize(14).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('DIGITAL SIGNATURE & AGREEMENT', 60, doc.y - 20);
    
    doc.fillColor('#000000');
    doc.y += 40;
    
    // Agreement text
    doc.fontSize(9).font('Helvetica')
       .fillColor('#4a5568')
       .text('By signing below, I confirm that I have read and agree to all terms and conditions.', 50, doc.y, {
         width: 500,
         align: 'justify'
       });
    
    doc.y += 25;
    
    if (rental.signatureUrl) {
      try {
        // Build proper signature file path
        let signaturePath: string;
        if (rental.signatureUrl.startsWith('/uploads/')) {
          signaturePath = path.join(process.cwd(), 'app', rental.signatureUrl.substring(1));
        } else if (rental.signatureUrl.startsWith('/')) {
          signaturePath = path.join(process.cwd(), 'app', rental.signatureUrl.substring(1));
        } else {
          signaturePath = path.join(process.cwd(), 'app', 'uploads', rental.signatureUrl);
        }
        
        if (fs.existsSync(signaturePath)) {
          doc.fontSize(10).font('Helvetica-Bold')
             .fillColor('#2b6cb0')
             .text('Customer Signature:', 60, doc.y);
          
          doc.y += 15;
          doc.rect(60, doc.y, 300, 80)
             .lineWidth(1)
             .strokeColor('#cbd5e0')
             .stroke();
          
          doc.image(signaturePath, 
                   65, doc.y + 5, { 
                     width: 290, 
                     height: 70,
                     fit: [290, 70]
                   });
          
          doc.y += 90;
        } else {
          console.log(`Signature file not found at: ${signaturePath}`);
          doc.fontSize(10).font('Helvetica')
             .fillColor('#718096')
             .text('Digital signature file not found', 60, doc.y);
          doc.y += 20;
        }
      } catch (error) {
        console.error('Error adding signature:', error);
        doc.fontSize(10).font('Helvetica')
           .fillColor('#e53e3e')
           .text('❌ Signature could not be loaded', 60, doc.y);
        doc.y += 20;
      }
    } else {
      doc.fontSize(10).font('Helvetica')
         .fillColor('#718096')
         .text('No digital signature provided', 60, doc.y);
      doc.y += 20;
    }
    
    // Customer details
    doc.y += 20;
    
    doc.fontSize(9).font('Helvetica-Bold')
       .fillColor('#4a5568')
       .text('Customer Name:', 60, doc.y)
       .text('Agreement Date:', 60, doc.y + 15)
       .text('Document ID:', 60, doc.y + 30);
    
    doc.fontSize(9).font('Helvetica')
       .fillColor('#1a202c')
       .text(customer.fullName, 140, doc.y - 30)
       .text(new Date().toLocaleDateString('en-GB'), 140, doc.y - 15)
       .text(`AGR-${rental.id}-${new Date().getFullYear()}`, 140, doc.y);
  }

  private formatPhotoLabel(photoType: string): string {
    const labels: Record<string, string> = {
      front: 'Front View',
      back: 'Rear View',
      left: 'Left Side',
      right: 'Right Side',
      interior: 'Interior',
      dashboard: 'Dashboard',
      mileage: 'Mileage Reading'
    };
    return labels[photoType] || photoType.charAt(0).toUpperCase() + photoType.slice(1);
  }

  async generateInvoice(invoice: any): Promise<string> {
    const filename = `invoice-${invoice.id}-${new Date().toISOString().split('T')[0]}.pdf`;
    const filePath = path.join(this.backupsDir, filename);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filePath);
      
      stream.on('error', reject);
      stream.on('finish', () => {
        if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) {
          resolve(`/backups/${filename}`);
        } else {
          reject(new Error('Invoice PDF generation failed'));
        }
      });
      
      doc.pipe(stream);

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('REIMAGINED RENTALZ', { align: 'center' });
      doc.fontSize(16).font('Helvetica').text('INVOICE', { align: 'center' });
      doc.moveDown();

      // Invoice details
      doc.fontSize(12).font('Helvetica');
      doc.text(`Invoice #: ${invoice.id}`);
      doc.text(`Customer: ${invoice.customerName}`);
      doc.text(`Date: ${new Date(invoice.invoiceDate).toLocaleDateString()}`);
      doc.text(`Vehicle: ${invoice.vehicleRented}`);
      doc.text(`Duration: ${invoice.totalDays} days`);
      doc.text(`Total Amount: RM ${invoice.totalAmount}`);
      doc.moveDown();

      // Company bank details
      doc.text('Payment Details:');
      doc.text('Maybank - Account: 564427995291');

      doc.end();
    });
  }
}

export const pdfGenerator = new PDFGenerator();