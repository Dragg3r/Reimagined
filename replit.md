# replit.md

## Overview
This is a comprehensive car rental management system for Drive KL Executive Sdn Bhd, built with a modern full-stack architecture. The system handles the complete rental workflow from customer registration and vehicle booking to PDF agreement generation and staff administration.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Framework**: Radix UI components with shadcn/ui design system
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **File Handling**: Multer for multipart/form-data processing
- **Image Processing**: Sharp for image compression and watermarking
- **PDF Generation**: PDFKit for rental agreement documents
- **Email Service**: Nodemailer for automated email delivery
- **Authentication**: bcrypt for password hashing

## Key Components

### Database Schema (PostgreSQL + Drizzle)
- **customers**: User accounts with hashed passwords, IC/passport uploads, and status management
- **rentals**: Complete rental records with vehicle details, pricing, and document URLs
- **staff**: Administrative user accounts for system management

### Multi-Step User Flows
1. **Role Selection**: Initial user identification (existing customer, new customer, staff)
2. **Customer Registration**: Account creation with IC/passport verification
3. **Login & Authentication**: Secure login with terms acceptance tracking
4. **Rental Booking**: Multi-step form with vehicle selection, photo uploads, and digital signatures
5. **Staff Dashboard**: Administrative interface for customer and rental management

### File Management System
- **Image Processing**: Automatic compression, resizing, and watermarking for IC/passport uploads
- **PDF Generation**: Automated rental agreement creation with customer and vehicle details
- **File Storage**: Local filesystem storage with organized directory structure (/uploads, /backups)

### External Integrations
- **Neon Database**: Serverless PostgreSQL hosting
- **Email Service**: SMTP-based email delivery for rental agreements
- **Replit Development**: Development environment integration with runtime error handling

## Data Flow

### Customer Registration Flow
1. User uploads IC/passport image → Server processes and watermarks image → Stores in /uploads directory
2. Form validation with Zod schemas → Password hashing with bcrypt → Database insertion
3. Automatic account activation (removed approval workflow for streamlined experience)

### Rental Booking Flow
1. Multi-step form collection (vehicle details, photos, payment proof, signature)
2. Real-time cost calculations based on vehicle category and rental duration
3. File uploads processing (7 vehicle photos + payment proof + digital signature)
4. PDF agreement generation with all rental details and customer information
5. Email delivery of completed agreement to customer

### Staff Administration Flow
1. Secure staff authentication with hardcoded credentials
2. Customer management (status updates, password resets, blacklisting)
3. Rental history viewing and PDF agreement access
4. Real-time data updates with React Query invalidation

## External Dependencies

### Production Dependencies
- **Database**: @neondatabase/serverless for PostgreSQL connectivity
- **UI Components**: Extensive Radix UI component library
- **Form Handling**: @hookform/resolvers, react-hook-form, zod
- **File Processing**: multer, sharp for image handling
- **PDF & Email**: pdfkit, nodemailer for document generation and delivery
- **Security**: bcrypt for password hashing

### Development Dependencies
- **Build Tools**: vite, esbuild for development and production builds
- **TypeScript**: Full TypeScript support across client and server
- **Database Tools**: drizzle-kit for schema management and migrations

## Deployment Strategy

### Build Process
- **Development**: `npm run dev` - Concurrent client and server development with hot reload
- **Production Build**: `npm run build` - Vite frontend build + esbuild server bundle
- **Database**: `npm run db:push` - Drizzle schema synchronization

### Environment Configuration
- **DATABASE_URL**: Required PostgreSQL connection string (Neon serverless)
- **SMTP Configuration**: Email service credentials for agreement delivery
- **File System**: Automatic directory creation for uploads and backups

### Production Deployment
- **Server**: Express.js application serving both API and static frontend files
- **Database**: Drizzle ORM with connection pooling for production workloads
- **File Storage**: Local filesystem with organized directory structure

## Changelog
- June 30, 2025. Initial setup
- June 30, 2025. Fixed rental form validation and generate agreement functionality:
  - Updated form schema to match expected data types
  - Added automatic date calculation for total rental days
  - Fixed server-side rental retrieval for PDF generation
  - Added progress indicators for file uploads and PDF generation
  - Made pricing fields number-only inputs
  - Fixed signature pad scrolling issues by preventing touch event propagation
  - Implemented proper form validation with detailed error logging
- June 30, 2025. Added IC/Passport number display in rental agreements:
  - Added icPassportNumber field to customer database schema
  - Updated customer registration form to include IC/Passport number input
  - Modified PDF generator to display IC/Passport number in customer information section
  - Applied database schema changes with migration handling for existing data
- June 30, 2025. Enhanced customer verification and mobile app conversion:
  - Added utility bill upload requirement for enhanced customer verification
  - Added social media handle field (Instagram username or Facebook ID)
  - Converted branding from "Drive KL Executive" to "Drive KL Rental System by Akib"
  - Updated header with AK13 logo positioning and red color scheme
  - Created mobile iOS app structure using Expo React Native
  - Developed mobile screens: home, registration, login, rental booking, staff dashboard
  - Integrated mobile image picker for document uploads
  - Added comprehensive mobile setup instructions for iOS deployment
- July 16, 2025. Major system improvements and enhancements:
  - Implemented vehicle scheduling system to prevent double bookings
  - Added real-time availability checking in rental form with visual warnings
  - Created interactive calendar view for staff to see vehicle bookings
  - Upgraded UI to modern glass-morphism 3D design with clean interface
  - Fixed PDF generation bug that was creating empty files in backup system
  - Enhanced staff dashboard with tabbed interface (Customers, Rentals, Vehicle Schedule)
  - Added vehicle availability API endpoints for conflict detection
  - Improved background gradients and visual effects throughout the system
  - Successfully configured Codemagic for iOS sideloading deployment
- July 16, 2025. Enhanced staff dashboard with advanced user management:
  - Added comprehensive customer editing functionality with full form validation
  - Implemented customer deletion with cascading rental agreement removal
  - Added rental agreement deletion capability for staff users
  - Enhanced booking calendar with real-time rental data display
  - Added customer IC/passport photo inclusion in PDF rental agreements
  - Fixed calendar booking display with proper vehicle color coding
  - Added user management modals with edit/delete confirmation dialogs
  - Improved API endpoints for customer updates and deletions
- July 16, 2025. Fixed UI issues and enhanced user experience:
  - Fixed Calendar import error in BookingCalendar component
  - Fixed signature pad scrolling issue by adding touchAction: 'none' and preventDefault
  - Added current mileage input field in rental form after fuel level
  - Updated UI to more fluid glass morphism theme with enhanced transitions
  - Added hover effects and improved visual depth for glass components
  - Updated database schema to include currentMileage field with default value
  - Enhanced PDF generator to include current mileage information
- July 16, 2025. Resolved PDF agreement access issues:
  - Fixed missing PDF files in admin dashboard by implementing automatic regeneration
  - Added static file serving for /backups directory to enable direct PDF access
  - Created bulk PDF regeneration endpoint for missing agreements
  - Enhanced download endpoint to auto-regenerate missing PDFs on demand
  - Successfully restored access to all rental agreement PDFs
  - All previous rental agreements are now viewable and downloadable from admin dashboard
- July 16, 2025. Added Dark and Light Theme Support:
  - Implemented comprehensive dark/light theme system with React context
  - Added theme toggle button in application header with sun/moon icons
  - Enhanced CSS with dark mode variants for all glass morphism components
  - Added automatic theme persistence in localStorage with system preference detection
  - Updated all UI components with proper dark mode styling
  - Improved visual consistency with blue accent colors for dark theme
  - Theme toggle provides seamless switching between light and dark modes
- July 16, 2025. Enhanced Dark Mode Implementation:
  - Removed vehicle schedule tab from staff dashboard, kept booking calendar
  - Updated dark mode UI to use darker backgrounds (black/dark grey)
  - Fixed text colors in dark mode to use white/bright text for better contrast
  - Enhanced all glass morphism components with proper dark mode styling
  - Improved table headers, customer names, and modal text visibility in dark mode
  - Applied consistent dark mode styling across all UI components
- July 17, 2025. Fixed IC/Passport Viewing Issues and Added File Integrity Check:
  - Fixed View IC button functionality with proper error handling for missing files
  - Added customer file integrity checking system in admin dashboard
  - Created comprehensive file check endpoint to identify missing IC/passport and utility bill files
  - Added visual indicators in customer database for missing IC/passport files
  - Implemented File Check tab in staff dashboard with detailed issue reporting
  - Enhanced error handling with toast notifications for failed file access
  - Added proper validation to prevent blank pages when viewing missing files
  - Fixed booking calendar to show customer names instead of customer IDs
  - Added IC/Passport reupload functionality for staff users with file upload capability
  - Improved image processing quality from 80% to 92% for better readability while maintaining compression
  - Enhanced calendar API to include customer names in booking data
  - Fixed missing IC file issue for Customer ID:7 (Haider waqas) by adding reupload functionality
- July 17, 2025. Added Vehicle Management System:
  - Created comprehensive vehicle management database schema with name, category, mileage limit, and active status
  - Added Vehicle Management tab to staff dashboard with full CRUD operations
  - Implemented vehicle creation, editing, and deletion functionality with proper validation
  - Added vehicle listing with sortable table showing all vehicle information
  - Created modal forms for adding/editing vehicles with category and mileage limit fields
  - Integrated vehicle management with existing booking system for future enhancements
  - Added proper API endpoints for vehicle management operations
  - Enhanced staff dashboard with vehicle management capabilities alongside customer and rental management
- July 17, 2025. Fixed PDF Agreement Access and Mobile Upload Issues:
  - Enhanced image processing with comprehensive error handling and logging for mobile uploads
  - Added file verification after processing to ensure IC/passport and utility bill files are saved correctly
  - Improved PDF generation with better error handling and automatic file verification
  - Fixed missing PDF files issue by implementing automatic regeneration functionality
  - Added bulk PDF regeneration endpoint for restoring missing rental agreements
  - Enhanced PDF download functionality with automatic regeneration when files are missing
  - Successfully restored access to all rental agreement PDFs through regeneration system
- July 21, 2025. Complete System Enhancement and Bug Fixes:
  - Fixed terms acceptance navigation to properly redirect to rental booking form instead of home page
  - Enhanced invoice PDF generation with professional layout, DKL logo integration, and proper branding
  - Updated invoice PDFs to include "Executive Car Rental Services", "Vehicle Rental Service", and "PAID" status
  - Added comprehensive bank transfer details including Swift code for UOB Bank payment information
  - Fixed rental form initialization to start at step 1 with terms already accepted
  - Resolved delivery form submission issues with proper data type validation
  - Improved PDF quality and file size (25.9KB vs previous 1.8KB) with proper formatting and logo positioning
  - Enhanced invoice layout with customer details, professional table structure, and payment instructions

## User Preferences
Preferred communication style: Simple, everyday language.