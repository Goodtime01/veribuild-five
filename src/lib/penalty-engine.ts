export const TIER_FEE_BPS: Record<string, number> = {
  basic_2_5: 250,
  pro_4_0: 400,
  vip_6_0: 600,
  co_building_estate: 1000,
};

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateMilestoneSettlement(params: {
  milestoneAmountMinor: number;
  deadlineAt: Date;
  proofSubmittedAt: Date;
  penaltyPerHourBps: number;
  maxPenaltyBps: number;
  tithePercentBps?: number;
}) {
  const diffMs = params.proofSubmittedAt.getTime() - params.deadlineAt.getTime();
  const hoursLate = diffMs > 0 ? Math.ceil(diffMs / (1000 * 60 * 60)) : 0;
  const penaltyBpsApplied = Math.min(
    hoursLate * params.penaltyPerHourBps,
    params.maxPenaltyBps
  );
  const penaltyDeductedMinor = Math.round(
    (params.milestoneAmountMinor * penaltyBpsApplied) / 10_000
  );
  const postPenaltyMinor = params.milestoneAmountMinor - penaltyDeductedMinor;
  const titheAllocatedMinor = params.tithePercentBps
    ? Math.round((postPenaltyMinor * params.tithePercentBps) / 10_000)
    : 0;
  const contractorNetPayoutMinor = postPenaltyMinor - titheAllocatedMinor;

  return {
    hoursLate,
    penaltyBpsApplied,
    penaltyDeductedMinor,
    titheAllocatedMinor,
    contractorNetPayoutMinor,
  };
}