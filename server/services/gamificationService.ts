import { storage } from "../storage";
import type { Customer, InsertCustomerBadge, InsertCustomerActivity } from "@shared/schema";

export class GamificationService {
  private static readonly POINT_VALUES = {
    FIRST_BOOKING: 100,
    BOOKING_COMPLETED: 50,
    REVIEW_SUBMITTED: 25,
    REFERRAL_SUCCESSFUL: 75,
    PROFILE_COMPLETE: 30,
    EARLY_BIRD_BOOKING: 15, // Booking 7+ days in advance
    LONG_RENTAL: 40, // 7+ day rentals
    LOYALTY_BONUS: 10, // Monthly active user bonus
  };

  private static readonly BADGES = {
    FIRST_BOOKING: {
      badgeType: "first_booking",
      badgeTitle: "First Timer",
      badgeDescription: "Completed your first booking with us!",
      badgeIcon: "🎉"
    },
    LOYAL_CUSTOMER: {
      badgeType: "loyal_customer",
      badgeTitle: "Loyal Customer",
      badgeDescription: "Completed 5 bookings with us",
      badgeIcon: "💎"
    },
    BIG_SPENDER: {
      badgeType: "big_spender",
      badgeTitle: "Big Spender",
      badgeDescription: "Spent over RM 1000 with us",
      badgeIcon: "💰"
    },
    REVIEWER: {
      badgeType: "reviewer",
      badgeTitle: "Helpful Reviewer",
      badgeDescription: "Submitted 5 reviews",
      badgeIcon: "⭐"
    },
    EARLY_BIRD: {
      badgeType: "early_bird",
      badgeTitle: "Early Bird",
      badgeDescription: "Consistently books 7+ days in advance",
      badgeIcon: "🐦"
    },
    LEVEL_UP_5: {
      badgeType: "level_up_5",
      badgeTitle: "Rising Star",
      badgeDescription: "Reached Level 5",
      badgeIcon: "🌟"
    },
    LEVEL_UP_10: {
      badgeType: "level_up_10",
      badgeTitle: "Elite Member",
      badgeDescription: "Reached Level 10",
      badgeIcon: "👑"
    }
  };

  static async awardPoints(customerId: number, pointType: keyof typeof GamificationService.POINT_VALUES, metadata: any = {}) {
    const points = this.POINT_VALUES[pointType];
    
    // Get current customer
    const customer = await storage.getCustomerById(customerId);
    if (!customer) return;

    // Calculate new points total
    const newTotalPoints = customer.totalPoints + points;
    
    // Update customer points
    await storage.updateCustomerPoints(customerId, newTotalPoints);
    
    // Create activity log
    const activityData: InsertCustomerActivity = {
      customerId,
      activityType: pointType.toLowerCase(),
      pointsEarned: points,
      description: this.getActivityDescription(pointType, metadata),
      metadata
    };
    
    await storage.addCustomerActivity(activityData);
    
    // Check for level ups and badges
    await this.checkLevelUp(customerId, customer.totalPoints, newTotalPoints);
    await this.checkBadges(customerId, pointType, metadata);
    
    return { pointsAwarded: points, newTotal: newTotalPoints };
  }

  static async updateCustomerBookingStats(customerId: number, amount: number) {
    const customer = await storage.getCustomerById(customerId);
    if (!customer) return;

    const newTotalBookings = customer.totalBookings + 1;
    const newTotalSpent = parseFloat(customer.totalSpent.toString()) + amount;

    await storage.updateCustomerStats(customerId, {
      totalBookings: newTotalBookings,
      totalSpent: newTotalSpent.toString()
    });

    // Check for booking-related badges
    if (newTotalBookings === 1) {
      await this.awardBadge(customerId, this.BADGES.FIRST_BOOKING);
    } else if (newTotalBookings === 5) {
      await this.awardBadge(customerId, this.BADGES.LOYAL_CUSTOMER);
    }

    if (newTotalSpent >= 1000) {
      await this.awardBadge(customerId, this.BADGES.BIG_SPENDER);
    }
  }

  private static async checkLevelUp(customerId: number, oldPoints: number, newPoints: number) {
    const oldLevel = this.getLevel(oldPoints);
    const newLevel = this.getLevel(newPoints);

    if (newLevel > oldLevel) {
      // Update customer level
      await storage.updateCustomerLevel(customerId, newLevel);
      
      // Award level up activity
      await storage.addCustomerActivity({
        customerId,
        activityType: 'level_up',
        pointsEarned: 0,
        description: `Leveled up to Level ${newLevel}!`,
        metadata: { oldLevel, newLevel }
      });

      // Award level badges
      if (newLevel === 5) {
        await this.awardBadge(customerId, this.BADGES.LEVEL_UP_5);
      } else if (newLevel === 10) {
        await this.awardBadge(customerId, this.BADGES.LEVEL_UP_10);
      }
    }
  }

  private static async checkBadges(customerId: number, pointType: keyof typeof GamificationService.POINT_VALUES, metadata: any) {
    // Check review badges
    if (pointType === 'REVIEW_SUBMITTED') {
      const reviews = await storage.getCustomerReviews(customerId);
      if (reviews.length === 5) {
        await this.awardBadge(customerId, this.BADGES.REVIEWER);
      }
    }

    // Check early bird badge
    if (pointType === 'EARLY_BIRD_BOOKING') {
      const activities = await storage.getCustomerActivities(customerId);
      const earlyBirdCount = activities.filter(a => a.activityType === 'early_bird_booking').length;
      if (earlyBirdCount >= 3) {
        await this.awardBadge(customerId, this.BADGES.EARLY_BIRD);
      }
    }
  }

  private static async awardBadge(customerId: number, badge: InsertCustomerBadge) {
    // Check if customer already has this badge
    const existingBadges = await storage.getCustomerBadges(customerId);
    const hasBadge = existingBadges.some(b => b.badgeType === badge.badgeType);
    
    if (!hasBadge) {
      await storage.addCustomerBadge({
        customerId,
        ...badge
      });

      // Add activity for badge earned
      await storage.addCustomerActivity({
        customerId,
        activityType: 'badge_earned',
        pointsEarned: 0,
        description: `Earned badge: ${badge.badgeTitle}`,
        metadata: { badgeType: badge.badgeType }
      });
    }
  }

  private static getLevel(points: number): number {
    const thresholds = [0, 100, 250, 500, 1000, 2000, 3500, 5500, 8000, 12000, 18000];
    for (let i = thresholds.length - 1; i >= 0; i--) {
      if (points >= thresholds[i]) {
        return i + 1;
      }
    }
    return 1;
  }

  private static getActivityDescription(pointType: keyof typeof GamificationService.POINT_VALUES, metadata: any): string {
    switch (pointType) {
      case 'FIRST_BOOKING':
        return 'Welcome bonus for your first booking!';
      case 'BOOKING_COMPLETED':
        return 'Completed a rental booking';
      case 'REVIEW_SUBMITTED':
        return 'Submitted a review';
      case 'REFERRAL_SUCCESSFUL':
        return 'Successfully referred a friend';
      case 'PROFILE_COMPLETE':
        return 'Completed your profile';
      case 'EARLY_BIRD_BOOKING':
        return 'Booked 7+ days in advance';
      case 'LONG_RENTAL':
        return 'Booked a rental for 7+ days';
      case 'LOYALTY_BONUS':
        return 'Monthly loyalty bonus';
      default:
        return 'Earned points';
    }
  }
}

export default GamificationService;