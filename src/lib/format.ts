export function formatPrice(
  price: number | null | undefined,
  currency: string = 'USD',
  isFree: boolean = false
): string {
  if (isFree || price === 0) {
    return 'Free';
  }
  if (price === null || price === undefined || isNaN(price)) {
    return 'N/A';
  }

  const symbol = currency === 'CAD' ? 'CA$' : currency === 'USD' ? '$' : `${currency} `;
  return `${symbol}${price.toFixed(2)}`;
}

export function calculateDiscount(original: number | null, current: number | null): number | null {
  if (original === null || current === null || original <= 0) {
    return null;
  }
  if (current >= original) {
    return 0;
  }
  const discount = Math.round(((original - current) / original) * 100);
  return Math.min(100, Math.max(0, discount));
}

export function isValidIsoDate(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return !isNaN(d.getTime());
}

export function formatTimeRemaining(endDateIso: string | null | undefined): {
  isUrgent: boolean;
  label: string;
  isExpired: boolean;
} {
  if (!isValidIsoDate(endDateIso)) {
    return { isUrgent: false, label: '', isExpired: false };
  }

  const diffMs = new Date(endDateIso!).getTime() - Date.now();
  if (diffMs <= 0) {
    return { isUrgent: false, label: 'Promotion Ended', isExpired: true };
  }

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  const minutes = Math.floor((diffMs / (1000 * 60)) % 60);

  const isUrgent = diffMs <= 48 * 60 * 60 * 1000; // <= 48 hours

  if (days > 0) {
    return { isUrgent, label: `${days}d ${remainingHours}h left`, isExpired: false };
  }
  if (hours > 0) {
    return { isUrgent, label: `${hours}h ${minutes}m left`, isExpired: false };
  }
  return { isUrgent, label: `${minutes}m left`, isExpired: false };
}
