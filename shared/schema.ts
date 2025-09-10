import { pgTable, text, serial, integer, boolean, timestamp, jsonb, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  icPassportNumber: text("ic_passport_number"),
  icPassportUrl: text("ic_passport_url").notNull(),
  driversLicenseUrl: text("drivers_license_url"),
  utilityBillUrl: text("utility_bill_url"),
  socialMediaHandle: text("social_media_handle"), // Instagram username or Facebook ID
  status: text("status").notNull().default("active"), // active, blacklisted
  // Gamification fields
  totalPoints: integer("total_points").notNull().default(0),
  currentLevel: integer("current_level").notNull().default(1),
  totalBookings: integer("total_bookings").notNull().default(0),
  totalSpent: decimal("total_spent", { precision: 10, scale: 2 }).notNull().default("0"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  lastActivityAt: timestamp("last_activity_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const rentals = pgTable("rentals", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  vehicle: text("vehicle").notNull(),
  color: text("color").notNull(),
  mileageLimit: integer("mileage_limit").notNull(),
  extraMileageCharge: decimal("extra_mileage_charge", { precision: 10, scale: 2 }).notNull(),
  fuelLevel: integer("fuel_level").notNull(),
  currentMileage: integer("current_mileage").notNull().default(0), // 0-8 scale
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  totalDays: integer("total_days").notNull(),
  rentalPerDay: decimal("rental_per_day", { precision: 10, scale: 2 }).notNull(),
  deposit: decimal("deposit", { precision: 10, scale: 2 }).notNull(),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0").notNull(),
  grandTotal: decimal("grand_total", { precision: 10, scale: 2 }).notNull(),
  vehiclePhotos: jsonb("vehicle_photos").default({}), // URLs of photos (optional)
  paymentProofUrl: text("payment_proof_url").default(""),
  signatureUrl: text("signature_url").default(""),
  agreementPdfUrl: text("agreement_pdf_url"),
  status: text("status").notNull().default("pending"), // pending, completed, cancelled
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  hashedPassword: text("hashed_password").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category").notNull(),
  photoUrl: text("photo_url"), // Vehicle photo for public display
  mileageLimit: integer("mileage_limit").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const deliveries = pgTable("deliveries", {
  id: serial("id").primaryKey(),
  staffId: integer("staff_id").references(() => staff.id).notNull(),
  staffName: text("staff_name").notNull(),
  vehicleDelivered: text("vehicle_delivered").notNull(),
  deliveryTime: timestamp("delivery_time").notNull(),
  fromLocation: text("from_location").notNull(),
  toLocation: text("to_location").notNull(),
  totalKm: decimal("total_km", { precision: 10, scale: 2 }).notNull(),
  miscExpense: decimal("misc_expense", { precision: 10, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name").notNull(),
  invoiceDate: timestamp("invoice_date").notNull(),
  vehicleRented: text("vehicle_rented").notNull(),
  totalDays: integer("total_days").notNull(),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const staffLogs = pgTable("staff_logs", {
  id: serial("id").primaryKey(),
  staffId: integer("staff_id").notNull(),
  staffUsername: text("staff_username").notNull(),
  action: text("action").notNull(), // "customer_created", "customer_updated", "customer_deleted", "rental_deleted", etc.
  targetType: text("target_type").notNull(), // "customer", "rental", "vehicle", etc.
  targetId: integer("target_id"), // ID of the affected record
  details: jsonb("details").default({}), // Additional details about the action
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const bookingRequests = pgTable("booking_requests", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  vehicleId: integer("vehicle_id").references(() => vehicles.id).notNull(),
  vehicleName: text("vehicle_name").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  totalDays: integer("total_days").notNull(),
  customerMessage: text("customer_message"), // Optional message from customer
  status: text("status").notNull().default("pending"), // pending, confirmed, rejected, cancelled
  emailSent: boolean("email_sent").notNull().default(false),
  whatsappSent: boolean("whatsapp_sent").notNull().default(false),
  confirmedByStaffId: integer("confirmed_by_staff_id").references(() => staff.id),
  confirmedAt: timestamp("confirmed_at"),
  rejectedReason: text("rejected_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Gamification tables
export const customerBadges = pgTable("customer_badges", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  badgeType: text("badge_type").notNull(), // first_booking, loyal_customer, big_spender, etc.
  badgeTitle: text("badge_title").notNull(),
  badgeDescription: text("badge_description").notNull(),
  badgeIcon: text("badge_icon").notNull(), // emoji or icon name
  earnedAt: timestamp("earned_at").defaultNow().notNull(),
});

export const customerActivity = pgTable("customer_activity", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  activityType: text("activity_type").notNull(), // booking_created, booking_completed, review_submitted, etc.
  pointsEarned: integer("points_earned").notNull().default(0),
  description: text("description").notNull(),
  metadata: jsonb("metadata").default({}), // Additional data like booking_id, amount, etc.
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const customerReviews = pgTable("customer_reviews", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  rentalId: integer("rental_id").references(() => rentals.id),
  rating: integer("rating").notNull(), // 1-5 stars
  reviewText: text("review_text"),
  isPublic: boolean("is_public").notNull().default(true),
  staffResponse: text("staff_response"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const loyaltyTiers = pgTable("loyalty_tiers", {
  id: serial("id").primaryKey(),
  tierName: text("tier_name").notNull(), // Bronze, Silver, Gold, Platinum
  minPoints: integer("min_points").notNull(),
  maxPoints: integer("max_points"),
  discountPercentage: decimal("discount_percentage", { precision: 5, scale: 2 }).notNull().default("0"),
  perks: jsonb("perks").default({}), // Array of perk descriptions
  tierColor: text("tier_color").notNull().default("#64748b"), // Hex color for UI
  tierIcon: text("tier_icon").notNull().default("🏆"),
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  totalPoints: true,
  currentLevel: true,
  totalBookings: true,
  totalSpent: true,
  joinedAt: true,
  lastActivityAt: true,
  createdAt: true,
  status: true,
}).partial({
  driversLicenseUrl: true,
  utilityBillUrl: true,
  socialMediaHandle: true,
});

export const insertRentalSchema = createInsertSchema(rentals).omit({
  id: true,
  createdAt: true,
  status: true,
  agreementPdfUrl: true,
});

export const insertDeliverySchema = createInsertSchema(deliveries).omit({
  id: true,
  createdAt: true,
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
});

export const loginSchema = z.object({
  email: z.string().email(),
});

export const staffLoginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStaffLogSchema = createInsertSchema(staffLogs).omit({
  id: true,
  timestamp: true,
});

export const insertBookingRequestSchema = createInsertSchema(bookingRequests).omit({
  id: true,
  createdAt: true,
  emailSent: true,
  whatsappSent: true,
  confirmedByStaffId: true,
  confirmedAt: true,
  rejectedReason: true,
});

export const insertCustomerBadgeSchema = createInsertSchema(customerBadges).omit({
  id: true,
  earnedAt: true,
});

export const insertCustomerActivitySchema = createInsertSchema(customerActivity).omit({
  id: true,
  createdAt: true,
});

export const insertCustomerReviewSchema = createInsertSchema(customerReviews).omit({
  id: true,
  createdAt: true,
});

export const insertLoyaltyTierSchema = createInsertSchema(loyaltyTiers).omit({
  id: true,
});

export const bookingRequestSchema = z.object({
  customerId: z.number(),
  vehicleId: z.number(),
  vehicleName: z.string(),
  startDate: z.string(), // ISO string from frontend
  endDate: z.string(), // ISO string from frontend
  customerMessage: z.string().optional(),
});

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type StaffLog = typeof staffLogs.$inferSelect;
export type InsertStaffLog = z.infer<typeof insertStaffLogSchema>;
export type Rental = typeof rentals.$inferSelect;
export type InsertRental = z.infer<typeof insertRentalSchema>;
export type Staff = typeof staff.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type Delivery = typeof deliveries.$inferSelect;
export type InsertDelivery = z.infer<typeof insertDeliverySchema>;
export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type BookingRequest = typeof bookingRequests.$inferSelect;
export type InsertBookingRequest = z.infer<typeof insertBookingRequestSchema>;
export type BookingRequestData = z.infer<typeof bookingRequestSchema>;

export type CustomerBadge = typeof customerBadges.$inferSelect;
export type InsertCustomerBadge = z.infer<typeof insertCustomerBadgeSchema>;

export type CustomerActivity = typeof customerActivity.$inferSelect;
export type InsertCustomerActivity = z.infer<typeof insertCustomerActivitySchema>;

export type CustomerReview = typeof customerReviews.$inferSelect;
export type InsertCustomerReview = z.infer<typeof insertCustomerReviewSchema>;

export type LoyaltyTier = typeof loyaltyTiers.$inferSelect;
export type InsertLoyaltyTier = z.infer<typeof insertLoyaltyTierSchema>;
