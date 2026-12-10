import { db } from "@/lib/db";
import { dateAtUtc } from "@/lib/booking";
import { reservationBranchDefaults, slotStarts } from "@/lib/reservation-campaign";

export async function findReservationCampaign(date: string, publicOnly = false) {
  const parsed = dateAtUtc(date);
  if (!parsed) return null;
  return db.bookingCampaign.findFirst({
    where: {
      startsOn: { lte: parsed },
      endsOn: { gte: parsed },
      ...(publicOnly ? { publicEnabled: true } : {})
    },
    include: { rules: { include: { barber: { include: { branch: true } } } }, service: true }
  });
}

function overlaps(start: number, duration: number, occupiedStart: number, occupiedDuration: number) {
  return start < occupiedStart + occupiedDuration && start + duration > occupiedStart;
}

export async function campaignAvailability(campaignId: string, date: string, barberId?: string) {
  const parsed = dateAtUtc(date);
  if (!parsed) return [];
  const rules = await db.bookingProfessionalRule.findMany({
    where: { campaignId, enabled: true, ...(barberId ? { barberId } : {}) },
    include: { barber: { include: { branch: true } } },
    orderBy: [{ priority: "desc" }, { barberId: "asc" }]
  });
  const bookings = await db.booking.findMany({
    where: {
      campaignId,
      localDate: parsed,
      OR: [
        { status: "CONFIRMED" },
        { status: "HOLD", holdUntil: { gt: new Date() } }
      ]
    },
    select: { barberId: true, startMinutes: true, durationMinutes: true }
  });
  const campaign = await db.bookingCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign) return [];
  return rules.flatMap((rule) => {
    const occupied = bookings.filter((booking) => booking.barberId === rule.barberId);
    return slotStarts(campaign.startMinutes, campaign.endMinutes, rule.durationMinutes, rule.reservableSlots, rule.walkInSlots)
      .filter((slot) => slot.reservable && !occupied.some((booking) =>
        overlaps(slot.startMinutes, rule.durationMinutes, booking.startMinutes, booking.durationMinutes)
      ))
      .map((slot) => ({
        ...slot,
        barberId: rule.barberId,
        barberName: rule.barber.name,
        branchId: rule.barber.branchId,
        branchName: rule.barber.branch.name,
        durationMinutes: rule.durationMinutes,
        priority: rule.priority
      }));
  });
}

export async function chooseAutomaticBarber(input: {
  campaignId: string;
  date: string;
  startMinutes: number;
  durationMinutes: number;
  branchId?: string;
}) {
  const parsed = dateAtUtc(input.date);
  if (!parsed) return null;
  const rules = await db.bookingProfessionalRule.findMany({
    where: {
      campaignId: input.campaignId,
      enabled: true,
      ...(input.branchId ? { barber: { branchId: input.branchId } } : {})
    },
    include: { barber: { include: { branch: true } } }
  });
  const bookings = await db.booking.findMany({
    where: {
      campaignId: input.campaignId,
      localDate: parsed,
      OR: [
        { status: "CONFIRMED" },
        { status: "HOLD", holdUntil: { gt: new Date() } }
      ]
    },
    select: { barberId: true, startMinutes: true, durationMinutes: true }
  });
  const campaign = await db.bookingCampaign.findUnique({ where: { id: input.campaignId } });
  if (!campaign) return null;
  const candidates = rules.flatMap((rule) => {
    const slots = slotStarts(campaign.startMinutes, campaign.endMinutes, rule.durationMinutes, rule.reservableSlots, rule.walkInSlots);
    const validSlot = slots.some((slot) => slot.reservable && slot.startMinutes === input.startMinutes &&
      input.durationMinutes <= rule.durationMinutes);
    const occupied = bookings.filter((booking) => booking.barberId === rule.barberId);
    const conflict = occupied.some((booking) => overlaps(input.startMinutes, input.durationMinutes, booking.startMinutes, booking.durationMinutes));
    if (!validSlot || conflict) return [];
    const occupancy = occupied.length / Math.max(rule.reservableSlots, 1);
    return [{ rule, occupancy, barber: rule.barber }];
  });
  candidates.sort((a, b) =>
    b.rule.priority - a.rule.priority ||
    a.occupancy - b.occupancy ||
    (a.rule.lastAutoAssignedAt?.getTime() ?? 0) - (b.rule.lastAutoAssignedAt?.getTime() ?? 0) ||
    a.barber.id.localeCompare(b.barber.id)
  );
  const chosen = candidates[0];
  if (!chosen) return null;
  return {
    barberId: chosen.barber.id,
    branchId: chosen.barber.branchId,
    barberName: chosen.barber.name,
    branchName: chosen.barber.branch.name,
    occupancy: chosen.occupancy,
    priority: chosen.rule.priority
  };
}

export function recommendBranchOrder() {
  return ["pacheco-2", "pacheco-1", "los-troncos"];
}

export function configuredBranchDefaults() {
  return reservationBranchDefaults.map((branch) => ({
    branchSlug: branch.branchSlug,
    branchName: branch.branchName,
    reservableSlots: branch.rules.reduce((sum, rule) => sum + rule.reservableSlots, 0),
    walkInSlots: branch.rules.reduce((sum, rule) => sum + rule.walkInSlots, 0),
    priority: Math.max(...branch.rules.map((rule) => rule.priority))
  }));
}
