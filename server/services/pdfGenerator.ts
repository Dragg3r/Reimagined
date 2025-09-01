import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { Rental, Customer } from "@shared/schema";

export class PDFGenerator {
  private backupsDir = path.join(process.cwd(), "backups");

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
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const stream = fs.createWriteStream(filePath);
      
      stream.on('error', (error) => {
        console.error('Stream error:', error);
        reject(error);
      });
      
      stream.on('finish', () => {
        console.log('PDF generated successfully:', filePath);
        // Verify the file exists and has content
        if (fs.existsSync(filePath)) {
          const stats = fs.statSync(filePath);
          console.log('PDF file size:', stats.size, 'bytes');
          if (stats.size > 0) {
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
      
      // Add customer information section with modern styling
      this.addCustomerSection(doc, customer);
      
      // Add vehicle information section
      this.addVehicleSection(doc, rental);
      
      // Add rental details section
      this.addRentalDetailsSection(doc, rental);
      
      // Add payment information section with highlighted total
      this.addPaymentSection(doc, rental);

      // Terms and Conditions on new page with modern formatting
      doc.addPage();
      this.addModernTermsSection(doc);

      // Vehicle Photos with improved layout
      doc.addPage();
      this.addModernPhotosSection(doc, rental);

      // Digital signature section with professional styling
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
    // Add Budget Plus logo with professional positioning
    const logoPath = path.join(process.cwd(), 'server/assets/budget-plus-logo.png');
    if (fs.existsSync(logoPath)) {
      try {
        doc.image(logoPath, 50, 50, { width: 140, height: 50 });
      } catch (error) {
        console.error('Error adding logo:', error);
      }
    }

    // Modern header styling with Budget Plus branding
    doc.fontSize(26).font('Helvetica-Bold')
       .fillColor('#1a365d')
       .text('BUDGET PLUS TRANSPORT SDN BHD', 220, 55, { align: 'left' });
    
    

    // Professional subtitle with accent color
    doc.fontSize(22).font('Helvetica-Bold')
       .fillColor('#c53030')
       .text('VEHICLE RENTAL AGREEMENT', 200, 125, { align: 'center' });
    
    // Reset color for body text
    doc.fillColor('#000000');
    
    // Add decorative line
    doc.strokeColor('#e2e8f0')
       .lineWidth(2)
       .moveTo(50, 150)
       .lineTo(550, 150)
       .stroke();
    
    doc.y = 170; // Set position for next content
  }

  private addCustomerSection(doc: PDFKit.PDFDocument, customer: Customer) {
    // Add some spacing before section
    doc.y += 10;
    
    // Section header with proper positioning
    const headerY = doc.y;
    doc.rect(50, headerY, 500, 30)
       .fillAndStroke('#f7fafc', '#e2e8f0');
    
    doc.fontSize(14).font('Helvetica-Bold')
       .fillColor('#2d3748')
       .text('CUSTOMER INFORMATION', 60, headerY + 8);
    
    doc.fillColor('#000000');
    doc.y = headerY + 45;
    
    // Customer details in a clean grid layout
    const startY = doc.y;
    doc.fontSize(11).font('Helvetica-Bold')
       .fillColor('#4a5568');
    
    // Left column
    doc.text('Full Name:', 60, startY);
    doc.text('IC/Passport:', 60, startY + 20);
    doc.text('Email Address:', 60, startY + 40);
    
    // Right column headers
    doc.text('Phone Number:', 320, startY);
    doc.text('Address:', 320, startY + 20);
    
    // Values with different styling
    doc.fontSize(11).font('Helvetica')
       .fillColor('#1a202c');
    
    doc.text(customer.fullName, 130, startY);
    doc.text(customer.icPassportNumber || 'N/A', 130, startY + 20);
    doc.text(customer.email, 130, startY + 40);
    doc.text(customer.phone, 400, startY);
    
    // Address with word wrap
    doc.text(customer.address, 320, startY + 40, {
      width: 230,
      align: 'left'
    });
    
    doc.y = startY + 80;
    
    // Add customer IC/Passport photo with modern frame
    if (customer.icPassportUrl && fs.existsSync(path.join(process.cwd(), customer.icPassportUrl.replace('/', '')))) {
      try {
        // Modern photo section with proper spacing
        doc.y += 10;
        const photoHeaderY = doc.y;
        
        doc.fontSize(12).font('Helvetica-Bold')
           .fillColor('#2b6cb0')
           .text('IDENTIFICATION DOCUMENT', 60, photoHeaderY);
        
        // Photo frame with border
        const photoFrameY = photoHeaderY + 25;
        doc.rect(60, photoFrameY, 220, 140)
           .lineWidth(2)
           .strokeColor('#e2e8f0')
           .stroke();
        
        doc.image(path.join(process.cwd(), customer.icPassportUrl.replace('/', '')), 65, photoFrameY + 5, { 
          width: 210, 
          height: 130,
          fit: [210, 130],
          align: 'center',
          valign: 'center'
        });
        
        doc.y = photoFrameY + 150;
      } catch (error) {
        console.error('Error adding IC/Passport photo:', error);
        doc.y += 20;
      }
    }

    // Add customer Driver's License photo with modern frame
    if (customer.driversLicenseUrl && fs.existsSync(path.join(process.cwd(), customer.driversLicenseUrl.replace('/', '')))) {
      try {
        // Modern photo section with proper spacing
        doc.y += 10;
        const photoHeaderY = doc.y;
        
        doc.fontSize(12).font('Helvetica-Bold')
           .fillColor('#2b6cb0')
           .text('DRIVER\'S LICENSE', 60, photoHeaderY);
        
        // Photo frame with border
        const photoFrameY = photoHeaderY + 25;
        doc.rect(60, photoFrameY, 220, 140)
           .lineWidth(2)
           .strokeColor('#e2e8f0')
           .stroke();
        
        doc.image(path.join(process.cwd(), customer.driversLicenseUrl.replace('/', '')), 65, photoFrameY + 5, { 
          width: 210, 
          height: 130,
          fit: [210, 130],
          align: 'center',
          valign: 'center'
        });
        
        doc.y = photoFrameY + 150;
      } catch (error) {
        console.error('Error adding Driver\'s License photo:', error);
        doc.y += 20;
      }
    }
    
    doc.y += 30; // Section spacing
  }

  private addVehicleSection(doc: PDFKit.PDFDocument, rental: Rental) {
    // Add spacing before section
    doc.y += 15;
    
    // Section header with proper positioning
    const headerY = doc.y;
    doc.rect(50, headerY, 500, 30)
       .fillAndStroke('#f0fff4', '#9ae6b4');
    
    doc.fontSize(14).font('Helvetica-Bold')
       .fillColor('#2d3748')
       .text('VEHICLE INFORMATION', 60, headerY + 8);
    
    doc.fillColor('#000000');
    doc.y = headerY + 45;
    
    const startY = doc.y;
    doc.fontSize(11).font('Helvetica-Bold')
       .fillColor('#4a5568');
    
    // Vehicle details in organized layout
    doc.text('Vehicle Model:', 60, startY);
    doc.text('Color:', 60, startY + 25);
    doc.text('Mileage Limit:', 60, startY + 50);
    
    doc.text('Extra Mileage Fee:', 320, startY);
    doc.text('Fuel Level (Pickup):', 320, startY + 25);
    doc.text('Current Mileage:', 320, startY + 50);
    
    // Values
    doc.fontSize(11).font('Helvetica')
       .fillColor('#1a202c');
    
    doc.text(rental.vehicle, 150, startY);
    doc.text(rental.color, 150, startY + 25);
    doc.text(`${rental.mileageLimit.toLocaleString()} KM`, 150, startY + 50);
    
    doc.text(`RM ${rental.extraMileageCharge}/km`, 430, startY);
    doc.text(this.getFuelLevelText(rental.fuelLevel), 430, startY + 25);
    doc.text(`${rental.currentMileage || 0} km`, 430, startY + 50);
    
    doc.y = startY + 90;
  }

  private addRentalDetailsSection(doc: PDFKit.PDFDocument, rental: Rental) {
    // Add spacing before section
    doc.y += 15;
    
    // Section header with proper positioning
    const headerY = doc.y;
    doc.rect(50, headerY, 500, 30)
       .fillAndStroke('#fff5f5', '#fc8181');
    
    doc.fontSize(14).font('Helvetica-Bold')
       .fillColor('#2d3748')
       .text('RENTAL PERIOD', 60, headerY + 8);
    
    doc.fillColor('#000000');
    doc.y = headerY + 45;
    
    const startY = doc.y;
    
    // Rental period in a modern card layout with proper spacing
    const cardY = doc.y;
    doc.rect(60, cardY, 480, 55)
       .fillAndStroke('#f8fafc', '#cbd5e0');
    
    doc.fontSize(11).font('Helvetica-Bold')
       .fillColor('#2b6cb0');
    
    doc.text('Start Date', 80, cardY + 12);
    doc.text('End Date', 250, cardY + 12);
    doc.text('Duration', 420, cardY + 12);
    
    doc.fontSize(12).font('Helvetica')
       .fillColor('#1a202c');
    
    doc.text(new Date(rental.startDate).toLocaleDateString('en-GB'), 80, cardY + 30);
    doc.text(new Date(rental.endDate).toLocaleDateString('en-GB'), 250, cardY + 30);
    doc.text(`${rental.totalDays} Days`, 420, cardY + 30);
    
    doc.y = cardY + 70;
  }

  private addPaymentSection(doc: PDFKit.PDFDocument, rental: Rental) {
    // Check if we need a new page
    if (doc.y > 650) {
      doc.addPage();
      doc.y = 50;
    }
    
    // Add spacing before section
    doc.y += 15;
    
    // Section header with proper positioning
    const headerY = doc.y;
    doc.rect(50, headerY, 500, 30)
       .fillAndStroke('#fffaf0', '#f6ad55');
    
    doc.fontSize(14).font('Helvetica-Bold')
       .fillColor('#2d3748')
       .text('PAYMENT BREAKDOWN', 60, headerY + 8);
    
    doc.fillColor('#000000');
    doc.y = headerY + 45;
    
    // Payment table
    const tableY = doc.y;
    
    // Table header
    doc.rect(60, tableY, 480, 30)
       .fillAndStroke('#2b6cb0', '#2b6cb0');
    
    doc.fontSize(12).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('Description', 80, tableY + 10)
       .text('Amount (RM)', 450, tableY + 10);
    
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
      const rowY = tableY + 30 + (index * 25);
      const isEven = index % 2 === 0;
      
      doc.rect(60, rowY, 480, 25)
         .fillAndStroke(isEven ? '#f8fafc' : '#ffffff', '#e2e8f0');
      
      doc.fontSize(11).font('Helvetica')
         .fillColor('#4a5568')
         .text(row[0], 80, rowY + 8)
         .text(row[1], 450, rowY + 8);
    });
    
    // Grand total with emphasis
    const totalY = tableY + 30 + (rows.length * 25);
    doc.rect(60, totalY, 480, 35)
       .fillAndStroke('#2d5a27', '#2d5a27');
    
    doc.fontSize(14).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('GRAND TOTAL', 80, totalY + 10)
       .text(`RM ${parseFloat(rental.grandTotal).toFixed(2)}`, 420, totalY + 10);
    
    doc.y = totalY + 55;
  }

  private addModernTermsSection(doc: PDFKit.PDFDocument) {
    // Modern terms header
    doc.rect(50, 50, 500, 40)
       .fillAndStroke('#1a365d', '#1a365d');
    
    doc.fontSize(18).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('TERMS & CONDITIONS', 60, 65, { align: 'left' });
    
    doc.fillColor('#000000');
    doc.y = 110;
    
    // Introduction with modern styling
    doc.fontSize(11).font('Helvetica')
       .fillColor('#4a5568')
       .text('This Agreement outlines the terms for vehicle rental from Budget Plus Transport Sdn Bhd. By signing, the Renter agrees to these clauses. Breaches may lead to penalties, deposit forfeiture, agreement termination, and legal action.', {
         width: 500,
         align: 'justify'
       });
    
    doc.moveDown(1.5);
    
    const sections = [
      {
        title: '1. RENTAL PERIOD AND VEHICLE USAGE',
        items: [
          '1.1. Genting Highland Usage Fee: An additional surcharge (RM150-RM350, vehicle-dependent) applies for Genting Highlands travel. Declare and settle this fee before departure.',
          '1.2. Early Termination: No refunds or partial refunds are provided for early returns. The Renter must honor the original booking duration.',
          '1.3. Late Return Penalty: Vehicles returned late incur a RM 25-300 per hour penalty, unless prior written agreement is provided.',
          '1.4. Mileage Limits: Exceeding daily mileage cap results in overage charge (RM1.50–RM5.00/km).',
          '1.5. Fuel Level Requirement: Return vehicles with same fuel level as received. RM50–RM200 refueling charge if not met.'
        ]
      },
      {
        title: '2. DRIVER AUTHORIZATION & RESPONSIBILITIES',
        items: [
          '2.1. Unregistered Drivers Prohibited: Only authorized individuals listed in this Agreement may drive the vehicle. Violations void this Agreement and forfeit the full deposit.',
          '2.2. Traffic Violations: The Renter is solely responsible for all traffic fines, parking summons, and toll charges. Outstanding penalties will be deducted from the deposit.'
        ]
      },
      {
        title: '3. VEHICLE CARE AND PROHIBITED ACTIONS',
        items: [
          '3.1. Unauthorized Workshop Visits: Renters are prohibited from sending the vehicle to external workshops. Violations result in immediate termination and full deposit forfeiture.',
          '3.2. Vehicle Misuse: Abuse (drifting, burnouts, unauthorized modifications, aggressive driving, off-road use) is forbidden. Results in full deposit forfeiture and potential legal action.',
          '3.3. Speed Limit Violations: Monitored via GPS/dash cam. First offense = warning. Second offense = immediate termination and deposit forfeiture.',
          '3.4. Smoking & Vaping Prohibited: RM300 cleaning fee charged if interior smells of smoke, vape, or strong odors.'
        ]
      },
      {
        title: '4. INSURANCE COVERAGE AND DAMAGES',
        items: [
          'All rental vehicles are covered by comprehensive insurance. However, the Renter is responsible for the first RM2,000-RM5,000 of any damage claim, depending on vehicle category. This excess amount will be deducted from the deposit.'
        ]
      }
    ];
    
    sections.forEach((section, sectionIndex) => {
      // Section header with modern styling
      doc.fontSize(13).font('Helvetica-Bold')
         .fillColor('#2b6cb0')
         .text(section.title, { width: 500 });
      
      doc.moveDown(0.5);
      
      section.items.forEach((item, itemIndex) => {
        doc.fontSize(10).font('Helvetica')
           .fillColor('#2d3748')
           .text(item, { 
             width: 500, 
             align: 'justify',
             indent: 10
           });
        
        doc.moveDown(0.3);
      });
      
      if (sectionIndex < sections.length - 1) {
        doc.moveDown(1);
      }
    });
    
    doc.moveDown(1.5);
    
    // Signature acknowledgment
    doc.fontSize(11).font('Helvetica-Bold')
       .fillColor('#c53030')
       .text('IMPORTANT: By signing below, the Renter acknowledges reading, understanding, and agreeing to all terms and conditions outlined in this Agreement.', {
         width: 500,
         align: 'center'
       });
  }

  private addTermsAndConditions(doc: PDFKit.PDFDocument) {
    // This method is kept for backward compatibility
    this.addModernTermsSection(doc);
  }

  private addModernPhotosSection(doc: PDFKit.PDFDocument, rental: Rental) {
    // Modern photos header
    doc.rect(50, 50, 500, 40)
       .fillAndStroke('#2d5a27', '#2d5a27');
    
    doc.fontSize(18).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('VEHICLE CONDITION DOCUMENTATION', 60, 65);
    
    doc.fillColor('#000000');
    doc.y = 110;
    
    const photos = rental.vehiclePhotos as Record<string, string>;
    
    if (!photos || Object.keys(photos).length === 0) {
      doc.fontSize(12).font('Helvetica')
         .fillColor('#718096')
         .text('No vehicle photos available for this rental.', { align: 'center' });
      return;
    }
    
    let currentY = doc.y;
    let currentX = 60;
    let photoCount = 0;
    const photosPerRow = 2;
    const photoWidth = 220;
    const photoHeight = 165;
    const photoSpacing = 30;
    
    for (const [photoType, photoUrl] of Object.entries(photos)) {
      if (photoUrl && fs.existsSync(path.join(process.cwd(), photoUrl.replace('/', '')))) {
        try {
          // Photo title with modern styling
          doc.fontSize(12).font('Helvetica-Bold')
             .fillColor('#2b6cb0')
             .text(this.formatPhotoLabel(photoType), currentX, currentY);
          
          // Photo frame with shadow effect
          const frameY = currentY + 20;
          
          // Shadow effect
          doc.rect(currentX + 3, frameY + 3, photoWidth, photoHeight)
             .fillAndStroke('#00000020', '#00000020');
          
          // Main photo frame
          doc.rect(currentX, frameY, photoWidth, photoHeight)
             .lineWidth(2)
             .strokeColor('#e2e8f0')
             .stroke();
          
          // Add photo with proper scaling and centering
          doc.image(path.join(process.cwd(), photoUrl.replace('/', '')), 
                   currentX + 5, frameY + 5, { 
                     width: photoWidth - 10, 
                     height: photoHeight - 10,
                     fit: [photoWidth - 10, photoHeight - 10],
                     align: 'center',
                     valign: 'center'
                   });
          
          photoCount++;
          
          // Position for next photo
          if (photoCount % photosPerRow === 0) {
            currentY += photoHeight + 50;
            currentX = 60;
            
            // Check if we need a new page
            if (currentY > 650) {
              doc.addPage();
              currentY = 80;
            }
          } else {
            currentX += photoWidth + photoSpacing;
          }
          
        } catch (error) {
          console.error(`Error adding photo ${photoType}:`, error);
          doc.fontSize(10).font('Helvetica')
             .fillColor('#e53e3e')
             .text(`❌ Failed to load ${photoType} photo`, currentX, currentY);
          
          photoCount++;
          if (photoCount % photosPerRow === 0) {
            currentY += 30;
            currentX = 60;
          } else {
            currentX += photoWidth + photoSpacing;
          }
        }
      }
    }
    
    doc.y = currentY + 50;
  }

  private addModernSignatureSection(doc: PDFKit.PDFDocument, rental: Rental, customer: Customer) {
    // Always start signature section on a new page to avoid overlap
    doc.addPage();
    
    // Modern signature header
    doc.rect(50, doc.y, 500, 40)
       .fillAndStroke('#553c9a', '#553c9a');
    
    doc.fontSize(18).font('Helvetica-Bold')
       .fillColor('#ffffff')
       .text('DIGITAL SIGNATURE & AGREEMENT', 60, doc.y - 25);
    
    doc.fillColor('#000000');
    doc.y += 50;
    
    // Agreement confirmation text
    doc.fontSize(11).font('Helvetica')
       .fillColor('#4a5568')
       .text('By providing the digital signature below, I confirm that I have read, understood, and agree to abide by all terms and conditions of this rental agreement. I acknowledge that I am legally bound by this contract.', {
         width: 500,
         align: 'justify'
       });
    
    doc.moveDown(2);
    
    if (rental.signatureUrl && fs.existsSync(path.join(process.cwd(), rental.signatureUrl.replace('/', '')))) {
      try {
        // Signature frame with professional styling
        const signatureY = doc.y;
        
        doc.fontSize(12).font('Helvetica-Bold')
           .fillColor('#2b6cb0')
           .text('Customer Signature:', 60, signatureY);
        
        // Signature box with border
        doc.rect(60, signatureY + 20, 350, 120)
           .lineWidth(2)
           .strokeColor('#cbd5e0')
           .stroke();
        
        // Add signature image
        doc.image(path.join(process.cwd(), rental.signatureUrl.replace('/', '')), 
                 65, signatureY + 25, { 
                   width: 340, 
                   height: 110,
                   fit: [340, 110],
                   align: 'center',
                   valign: 'center'
                 });
        
        doc.y = signatureY + 150;
        
      } catch (error) {
        console.error('Error adding signature:', error);
        doc.fontSize(12).font('Helvetica')
           .fillColor('#e53e3e')
           .text('❌ Signature could not be loaded', 60, doc.y);
        doc.y += 30;
      }
    } else {
      doc.fontSize(12).font('Helvetica')
         .fillColor('#718096')
         .text('No digital signature provided', 60, doc.y);
      doc.y += 30;
    }
    
    // Signature details in professional format
    doc.moveDown(2);
    
    const detailsY = doc.y;
    
    // Left column
    doc.fontSize(11).font('Helvetica-Bold')
       .fillColor('#4a5568')
       .text('Customer Name:', 60, detailsY)
       .text('Agreement Date:', 60, detailsY + 25)
       .text('Document ID:', 60, detailsY + 50);
    
    // Right column values
    doc.font('Helvetica')
       .fillColor('#1a202c')
       .text(customer.fullName, 150, detailsY)
       .text(new Date().toLocaleDateString('en-GB'), 150, detailsY + 25)
       .text(`RENTAL-${rental.id.toString().padStart(4, '0')}`, 150, detailsY + 50);
    
    // Footer with professional note
    doc.moveDown(4);
    doc.fontSize(9).font('Helvetica')
       .fillColor('#718096')
       .text('This document was digitally generated and contains legally binding terms. For inquiries, contact Budget Plus Transport Sdn Bhd at info@budgetplus.com.my', 60, doc.y, {
         width: 500,
         align: 'center'
       });
  }

  private formatPhotoLabel(photoType: string): string {
    const labels: { [key: string]: string } = {
      'front': 'Front View',
      'back': 'Rear View',
      'left': 'Left Side',
      'right': 'Right Side', 
      'interior': 'Interior View',
      'frontWithCustomer': 'Customer with Vehicle',
      'dashboard': 'Dashboard',
      'engine': 'Engine Bay'
    };
    
    return labels[photoType] || `${photoType.charAt(0).toUpperCase() + photoType.slice(1)}`;
  }

  // Generate invoice PDF (saves to file)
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
      doc.fontSize(20).font('Helvetica-Bold').text('BUDGET PLUS CAR RENTAL', { align: 'center' });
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

  // Generate invoice PDF (returns buffer for download)
  async generateInvoicePDF(invoice: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];
      
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Add BPCR logo if available
      const logoPath = path.join(process.cwd(), 'server/assets/bpcr-logo.png');
      if (fs.existsSync(logoPath)) {
        try {
          doc.image(logoPath, 50, 50, { width: 100, height: 100 });
        } catch (error) {
          console.error('Error adding logo:', error);
        }
      }

      // Company Header (adjusted position to avoid logo overlap)
      doc.fontSize(24).font('Helvetica-Bold').text('BUDGET PLUS CAR RENTAL', 160, 60, { align: 'left' });
      doc.fontSize(12).font('Helvetica').text('Executive Car Rental Services', 160, 85);
      
      // Invoice Title
      doc.fontSize(28).font('Helvetica-Bold').fillColor('#2563eb').text('INVOICE', 400, 70);
      doc.fillColor('#000000');
      
      // Invoice details box
      doc.rect(350, 100, 200, 80).stroke();
      doc.fontSize(10).font('Helvetica-Bold').text('Invoice #:', 360, 110);
      doc.font('Helvetica').text(`INV-${String(invoice.id).padStart(4, '0')}`, 420, 110);
      
      doc.font('Helvetica-Bold').text('Date:', 360, 125);
      doc.font('Helvetica').text(new Date(invoice.invoiceDate).toLocaleDateString('en-GB'), 420, 125);
      
      doc.font('Helvetica-Bold').text('Due Date:', 360, 140);
      doc.font('Helvetica').text(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-GB'), 420, 140);
      
      doc.font('Helvetica-Bold').text('Status:', 360, 155);
      doc.font('Helvetica').fillColor('#059669').text('PAID', 420, 155);
      doc.fillColor('#000000');

      // Customer details
      doc.fontSize(14).font('Helvetica-Bold').text('Bill To:', 50, 220);
      doc.fontSize(12).font('Helvetica').text(invoice.customerName, 50, 240);

      // Invoice items table
      const tableTop = 300;
      doc.fontSize(12).font('Helvetica-Bold');
      
      // Table header
      doc.rect(50, tableTop, 500, 25).fillAndStroke('#f3f4f6', '#e5e7eb');
      doc.fillColor('#374151').text('Description', 60, tableTop + 8);
      doc.text('Vehicle', 200, tableTop + 8);
      doc.text('Days', 350, tableTop + 8);
      doc.text('Amount (RM)', 450, tableTop + 8);
      
      // Table content
      doc.fillColor('#000000').font('Helvetica');
      const itemY = tableTop + 35;
      doc.rect(50, itemY, 500, 25).stroke();
      doc.text('Vehicle Rental Service', 60, itemY + 8);
      doc.text(invoice.vehicleRented, 200, itemY + 8);
      doc.text(invoice.totalDays.toString(), 350, itemY + 8);
      doc.text(parseFloat(invoice.totalAmount).toFixed(2), 450, itemY + 8);

      // Total section
      const totalY = itemY + 50;
      doc.fontSize(14).font('Helvetica-Bold');
      doc.text('Total Amount:', 350, totalY);
      doc.fontSize(16).fillColor('#2563eb').text(`RM ${parseFloat(invoice.totalAmount).toFixed(2)}`, 450, totalY);
      doc.fillColor('#000000');

      // Payment details section
      const paymentY = totalY + 60;
      doc.fontSize(16).font('Helvetica-Bold').fillColor('#1f2937').text('Payment Information', 50, paymentY);
      doc.fillColor('#000000');
      
      doc.rect(50, paymentY + 20, 500, 120).fillAndStroke('#f9fafb', '#e5e7eb');
      
      doc.fontSize(12).font('Helvetica-Bold').text('Title: Budget Plus Enterprise', 60, paymentY + 35);
      doc.font('Helvetica');
      doc.text('Bank: Maybank', 60, paymentY + 55);
      doc.text('Account#: 564427995291', 60, paymentY + 75);
      
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#dc2626');
      doc.text('Important: Please include your invoice number (INV-' + String(invoice.id).padStart(4, '0') + ') in payment reference.', 60, paymentY + 120);
      doc.fillColor('#000000');

      // Footer
      const footerY = doc.page.height - 100;
      doc.fontSize(10).font('Helvetica').fillColor('#6b7280');
      doc.text('Thank you for choosing Budget Plus Car Rental!', 50, footerY);
      doc.text('For enquiries, contact us at +60 17-382 8678 or info@bpcr.com', 50, footerY + 15);
      doc.text('This is a computer-generated invoice. No signature required.', 50, footerY + 30);

      doc.end();
    });
  }

  // Generate rental report PDF
  async generateRentalReportPDF(rentals: any[], filter?: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];
      
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('BUDGET PLUS CAR RENTAL', { align: 'center' });
      doc.fontSize(16).font('Helvetica').text('RENTAL AGREEMENTS REPORT', { align: 'center' });
      doc.moveDown();

      // Filter info
      if (filter && filter !== 'ALL') {
        doc.fontSize(12).text(`Filter: ${filter.replace(/(\d+)/, '$1 ')}`);
      }
      doc.text(`Generated: ${new Date().toLocaleDateString()}`);
      doc.text(`Total Rentals: ${rentals.length}`);
      doc.moveDown();

      // Rentals list
      rentals.forEach((rental, index) => {
        if (index > 0) doc.moveDown();
        
        doc.fontSize(12).font('Helvetica-Bold').text(`Rental #${rental.id}`);
        doc.font('Helvetica');
        doc.text(`Customer ID: ${rental.customerId}`);
        doc.text(`Vehicle: ${rental.vehicle}`);
        doc.text(`Start: ${new Date(rental.startDate).toLocaleDateString()}`);
        doc.text(`End: ${new Date(rental.endDate).toLocaleDateString()}`);
        doc.text(`Total: RM ${rental.totalPrice}`);
        doc.text(`Status: ${rental.status}`);
        
        if (index < rentals.length - 1) {
          doc.text('─'.repeat(50));
        }
      });

      doc.end();
    });
  }
}

export const pdfGenerator = new PDFGenerator();
