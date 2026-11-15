// src/config/festive.ts
// Centralized configuration for Festive, Diwali & Seasonal Offers.
// To disable the festival theme after Diwali/offer ends, simply change `enabled: false`.

export interface FestiveConfig {
  enabled: boolean;
  festivalName: string;
  badgeText: string;
  bannerTitle: string;
  bannerSubtitle: string;
  discountPercent: number;
  promoCode: string;
  diwaliGlow: boolean;
  expiryNotice: string;
}

export const FESTIVE_CONFIG: FestiveConfig = {
  enabled: false, // Set to false to disable festive look and return to standard theme anytime
  festivalName: 'Diwali & Festive Season',
  badgeText: '🪔 Diwali Dhamaka Offer',
  bannerTitle: 'Diwali Study Dhamaka: Flat 50% OFF on all Plans!',
  bannerSubtitle: 'Unlock unlimited syllabus storage, 500 AI questions/day, and auto-graded mock tests at half price.',
  discountPercent: 50,
  promoCode: 'DIWALI50',
  diwaliGlow: true,
  expiryNotice: 'Special Festive Discount • Auto-applied at checkout',
};

