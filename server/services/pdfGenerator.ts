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
      const doc = new PDFDocument({ margin: 50 });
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

    // Header
    doc.fontSize(20).font('Helvetica-Bold').text('BUDGET PLUS TRANSPORTATION SDN BHD', { align: 'center' });
    doc.fontSize(16).font('Helvetica').text('CAR RENTAL AGREEMENT', { align: 'center' });
    doc.moveDown();

    // Customer Information
    doc.fontSize(14).font('Helvetica-Bold').text('CUSTOMER INFORMATION');
    doc.fontSize(12).font('Helvetica');
    doc.text(`Full Name: ${customer.fullName}`);
    doc.text(`IC/Passport Number: ${customer.icPassportNumber || 'N/A'}`);
    doc.text(`Email: ${customer.email}`);
    doc.text(`Phone: ${customer.phone}`);
    doc.text(`Address: ${customer.address}`);
    doc.moveDown();

    // Add customer IC/Passport photo
    if (customer.icPassportUrl && fs.existsSync(path.join(process.cwd(), customer.icPassportUrl.replace('/', '')))) {
      try {
        doc.fontSize(12).font('Helvetica-Bold').text('IC/PASSPORT PHOTO:');
        doc.image(path.join(process.cwd(), customer.icPassportUrl.replace('/', '')), 50, doc.y + 10, { 
          width: 200, 
          height: 150 
        });
        doc.moveDown(10);
      } catch (error) {
        console.error('Error adding IC/Passport photo:', error);
        doc.moveDown();
      }
    } else {
      doc.moveDown();
    }

    // Vehicle Information
    doc.fontSize(14).font('Helvetica-Bold').text('VEHICLE INFORMATION');
    doc.fontSize(12).font('Helvetica');
    doc.text(`Vehicle: ${rental.vehicle}`);
    doc.text(`Color: ${rental.color}`);
    doc.text(`Mileage Limit: ${rental.mileageLimit} KM`);
    doc.text(`Extra Mileage Charge: RM ${rental.extraMileageCharge}/km`);
    doc.text(`Fuel Level at Pickup: ${this.getFuelLevelText(rental.fuelLevel)}`);
    doc.text(`Current Mileage: ${rental.currentMileage ? rental.currentMileage.toLocaleString() : 'N/A'} km`);
    doc.moveDown();

    // Rental Details
    doc.fontSize(14).font('Helvetica-Bold').text('RENTAL DETAILS');
    doc.fontSize(12).font('Helvetica');
    doc.text(`Start Date: ${new Date(rental.startDate).toLocaleDateString()}`);
    doc.text(`End Date: ${new Date(rental.endDate).toLocaleDateString()}`);
    doc.text(`Total Days: ${rental.totalDays}`);
    doc.moveDown();

    // Payment Information
    doc.fontSize(14).font('Helvetica-Bold').text('PAYMENT INFORMATION');
    doc.fontSize(12).font('Helvetica');
    doc.text(`Rental Per Day: RM ${rental.rentalPerDay}`);
    doc.text(`Deposit: RM ${rental.deposit}`);
    doc.text(`Discount: RM ${rental.discount}`);
    doc.fontSize(14).font('Helvetica-Bold').text(`GRAND TOTAL: RM ${rental.grandTotal}`);
    doc.moveDown();

    // Terms and Conditions
    doc.addPage();
    doc.fontSize(16).font('Helvetica-Bold').text('TERMS AND CONDITIONS', { align: 'center' });
    doc.moveDown();
    
    this.addTermsAndConditions(doc);

    // Vehicle Photos
    doc.addPage();
    doc.fontSize(14).font('Helvetica-Bold').text('VEHICLE CONDITION PHOTOS');
    doc.moveDown();

    // Add photos if they exist
    const photos = rental.vehiclePhotos as Record<string, string>;
    let yPosition = doc.y;
    let xPosition = 50;
    let photosPerRow = 2;
    let photoCount = 0;

    for (const [photoType, photoUrl] of Object.entries(photos)) {
      if (photoUrl && fs.existsSync(path.join(process.cwd(), photoUrl.replace('/', '')))) {
        try {
          doc.fontSize(10).text(photoType, xPosition, yPosition);
          doc.image(path.join(process.cwd(), photoUrl.replace('/', '')), xPosition, yPosition + 15, { 
            width: 200, 
            height: 150 
          });
          
          photoCount++;
          if (photoCount % photosPerRow === 0) {
            yPosition += 180;
            xPosition = 50;
          } else {
            xPosition += 250;
          }

          if (yPosition > 650) {
            doc.addPage();
            yPosition = 50;
            xPosition = 50;
          }
        } catch (error) {
          console.error(`Error adding image ${photoType}:`, error);
        }
      }
    }

    // Signature
    doc.addPage();
    doc.fontSize(14).font('Helvetica-Bold').text('DIGITAL SIGNATURE');
    doc.moveDown();

    if (rental.signatureUrl && fs.existsSync(path.join(process.cwd(), rental.signatureUrl.replace('/', '')))) {
      try {
        doc.image(path.join(process.cwd(), rental.signatureUrl.replace('/', '')), 50, doc.y, { 
          width: 300, 
          height: 100 
        });
      } catch (error) {
        console.error('Error adding signature:', error);
      }
    }

    doc.moveDown(8);
    doc.text(`Customer Name: ${customer.fullName}`);
    doc.text(`Date: ${new Date().toLocaleDateString()}`);

    // Finalize the PDF
    doc.end();
    });
  }

  private getFuelLevelText(level: number): string {
    const levels = ['Empty', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8', 'Full'];
    return levels[level] || 'Unknown';
  }

  private addTermsAndConditions(doc: PDFKit.PDFDocument) {
    doc.fontSize(12).font('Helvetica');
    
    const terms = `
This Agreement outlines the terms for vehicle rental from Budget Plus Transportation Sdn Bhd. By signing, the Renter agrees to these clauses. Breaches may lead to penalties, deposit forfeiture, agreement termination, and legal action.

1. RENTAL PERIOD AND VEHICLE USAGE

1.1. Genting Highland Usage Fee: An additional surcharge (RM150-RM350, vehicle-dependent) applies for Genting Highlands travel. Declare and settle this fee with Budget Plus Transportation Sdn Bhd before departure.

1.2. Early Termination of Rental: No refunds or partial refunds are provided for early returns. The Renter must honor the original booking duration.

1.3. Late Return Penalty: Vehicles returned late incur a RM 25-300 per hour penalty, unless Budget Plus Transportation Sdn Bhd provides prior written agreement.

1.4. Mileage Limits & Charges: Exceeding any daily mileage cap results in an overage charge (RM1.50–RM5.00/km), payable to Budget Plus Transportation Sdn Bhd.

1.5. Fuel Level Requirement: Return vehicles with the same fuel level as received. Budget Plus Transportation Sdn Bhd will impose a RM50–RM200 refueling charge if not met.

2. DRIVER AUTHORIZATION & RESPONSIBILITIES

2.1. Unregistered Drivers Prohibited: Only authorized individuals listed in this Agreement may drive the vehicle. Any unregistered driver voids this Agreement and forfeits the full deposit to Budget Plus Transportation Sdn Bhd.

2.2. Traffic Violations & Summons: The Renter is solely responsible for all traffic fines, parking summons, and toll charges incurred during the rental period. Outstanding penalties will be deducted from the deposit by Budget Plus Transportation Sdn Bhd.

3. VEHICLE CARE AND PROHIBITED ACTIONS

3.1. Unauthorized Workshop Visits: Renters are strictly prohibited from sending the vehicle to any external workshop. Violations result in immediate agreement termination by Budget Plus Transportation Sdn Bhd and full deposit forfeiture. All repairs must be coordinated with Budget Plus Transportation Sdn Bhd.

3.2. Vehicle Misuse & Reckless Behavior: Vehicle abuse (e.g., drifting, burnouts, unauthorized decals/stickers, aggressive revving, off-road use, redlining while idle) is strictly forbidden. This results in full deposit forfeiture to Budget Plus Transportation Sdn Bhd and potential legal action.

3.3. Speed Limit Violations: Speeding is monitored via GPS/dash cam. A first offense results in a written warning from Budget Plus Transportation Sdn Bhd. A second offense leads to immediate rental termination and full deposit forfeiture, with no exceptions.

3.4. Smoking & Vaping Strictly Prohibited: A RM300 cleaning fee will be charged by Budget Plus Transportation Sdn Bhd if the interior smells of smoke, vape, or strong odors.

4. INSURANCE COVERAGE AND DAMAGES

All rental vehicles are covered by comprehensive insurance. However, the Renter is responsible for the first RM2,000-RM5,000 of any damage claim, depending on the vehicle category. This excess amount will be deducted from the deposit.

By signing below, the Renter acknowledges reading, understanding, and agreeing to all terms and conditions outlined in this Agreement.
    `;

    doc.text(terms, {
      width: 500,
      align: 'justify'
    });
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
      doc.fontSize(20).font('Helvetica-Bold').text('DRIVE KL EXECUTIVE SDN BHD', { align: 'center' });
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
          doc.image(logoPath, 50, 50, { width: 60, height: 60 });
        } catch (error) {
          console.error('Error adding logo:', error);
        }
      }

      // Company Header
      doc.fontSize(24).font('Helvetica-Bold').text('BUDGET PLUS TRANSPORTATION SDN BHD', 120, 60, { align: 'left' });
      doc.fontSize(12).font('Helvetica').text('Executive Car Rental Services', 120, 85);
      doc.fontSize(10).text('Phone: +60 17-382 8678 | Email: info@budgetplus.com', 150, 110);
      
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
      
      doc.fontSize(12).font('Helvetica-Bold').text('Bank Transfer Details:', 60, paymentY + 35);
      doc.font('Helvetica');
      doc.text('Bank Name: Maybank', 60, paymentY + 55);
      doc.text('Account Number: 564427995291', 60, paymentY + 70);
      doc.text('Account Name: Budget Plus Enterprise', 60, paymentY + 85);
      doc.text('Currency: Malaysian Ringgit (MYR)', 60, paymentY + 100);
      doc.text('Swift Code: MBBEMYKL', 60, paymentY + 115);
      
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#dc2626');
      doc.text('Important: Please include your invoice number (INV-' + String(invoice.id).padStart(4, '0') + ') in payment reference.', 60, paymentY + 120);
      doc.fillColor('#000000');

      // Footer
      const footerY = doc.page.height - 100;
      doc.fontSize(10).font('Helvetica').fillColor('#6b7280');
      doc.text('Thank you for choosing Budget Plus Transportation!', 50, footerY);
      doc.text('For enquiries, contact us at +60 17-382 8678 or info@budgetplus.com', 50, footerY + 15);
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
      doc.fontSize(20).font('Helvetica-Bold').text('DRIVE KL EXECUTIVE SDN BHD', { align: 'center' });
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
