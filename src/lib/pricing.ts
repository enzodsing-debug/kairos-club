type Offer = { priceMinor: number | null; promoPriceMinor: number | null; promoStartsAt: Date | null; promoEndsAt: Date | null; promoTerms: string | null };
const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

export function visiblePrice(offer: Offer, fallback: string, now = new Date()) {
  const promo = offer.promoPriceMinor !== null && offer.promoStartsAt && offer.promoEndsAt && offer.promoTerms &&
    offer.promoStartsAt <= now && now < offer.promoEndsAt;
  return {
    normal: offer.priceMinor === null ? fallback : ars.format(offer.priceMinor / 100),
    promotion: promo ? ars.format(offer.promoPriceMinor! / 100) : null
  };
}

export function baDateTime(date: Date | null) {
  return date ? new Date(date.getTime() - 3 * 3600000).toISOString().slice(0, 16) : "";
}
