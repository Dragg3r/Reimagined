import { db } from "./db";
import { loyaltyTiers } from "@shared/schema";

const DEFAULT_TIERS = [
  {
    tierName: "Bronze",
    minPoints: 0,
    maxPoints: 499,
    discountPercentage: "0",
    perks: ["Welcome badge", "Email notifications"],
    tierColor: "#CD7F32",
    tierIcon: "🥉"
  },
  {
    tierName: "Silver", 
    minPoints: 500,
    maxPoints: 1499,
    discountPercentage: "5",
    perks: ["5% discount", "Priority support", "Monthly newsletter"],
    tierColor: "#C0C0C0",
    tierIcon: "🥈"
  },
  {
    tierName: "Gold",
    minPoints: 1500,
    maxPoints: 4999,
    discountPercentage: "10",
    perks: ["10% discount", "Express checkout", "Birthday bonus"],
    tierColor: "#FFD700",
    tierIcon: "🥇"
  },
  {
    tierName: "Platinum",
    minPoints: 5000,
    maxPoints: null,
    discountPercentage: "15",
    perks: ["15% discount", "VIP support", "Exclusive vehicles", "Free upgrades"],
    tierColor: "#E5E4E2",
    tierIcon: "👑"
  }
];

export async function initializeLoyaltyTiers() {
  try {
    // Check if tiers already exist
    const existingTiers = await db.select().from(loyaltyTiers);
    
    if (existingTiers.length === 0) {
      console.log("Initializing loyalty tiers...");
      await db.insert(loyaltyTiers).values(DEFAULT_TIERS);
      console.log("✅ Loyalty tiers initialized successfully");
    } else {
      console.log("🔄 Loyalty tiers already exist");
    }
  } catch (error) {
    console.error("❌ Error initializing loyalty tiers:", error);
  }
}