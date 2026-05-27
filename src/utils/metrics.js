import { milestoneDetails, permitHeaders, pilotTrend } from "../data/mockData";
import { dateDiffDays } from "./date";

export function cycleDays(permit) {
  const finalDate = permit.actual_decision_date || permit.revised_expected_decision_date;
  return dateDiffDays(permit.application_received_date, finalDate);
}

export function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2) return sorted[middle];
  return Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

export function percentile(values, percentileValue) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((percentileValue / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, index))];
}

export function getAgencyMetrics(headers = permitHeaders, milestones = milestoneDetails) {
  const cycleTimes = headers.map(cycleDays);
  const finishedOrActive = milestones.filter((item) => item.status !== "pending");
  const onTime = finishedOrActive.filter((item) => item.days_ahead_behind <= 0).length;
  const lateByMilestone = milestones.reduce((acc, item) => {
    if (item.days_ahead_behind > 0) {
      acc[item.milestone_name] = (acc[item.milestone_name] || 0) + 1;
    }
    return acc;
  }, {});

  const bottlenecks = Object.entries(lateByMilestone)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    medianCycle: median(cycleTimes),
    p90Cycle: percentile(cycleTimes, 90),
    slaHitRate: finishedOrActive.length ? Math.round((onTime / finishedOrActive.length) * 100) : 0,
    bottlenecks,
    pilotTrend,
    permitCount: headers.length,
  };
}

export function getProcessingDaysByParty(milestones) {
  return milestones.reduce((acc, item) => {
    const key = item.accountable_party;
    if (!acc[key]) {
      acc[key] = { party: key, targetDays: 0, actualOrElapsedDays: 0, delayDays: 0 };
    }
    acc[key].targetDays += Math.max(1, dateDiffDays(item.target_start_date, item.target_end_date));
    const actualEnd = item.actual_end_date || item.target_end_date;
    acc[key].actualOrElapsedDays += Math.max(1, dateDiffDays(item.actual_start_date || item.target_start_date, actualEnd));
    acc[key].delayDays += Math.max(0, item.days_ahead_behind);
    return acc;
  }, {});
}

export function getManagerMetrics(reviewers) {
  const totalCapacity = reviewers.reduce((sum, reviewer) => sum + reviewer.weekly_capacity_hours, 0);
  const totalAssigned = reviewers.reduce((sum, reviewer) => sum + reviewer.permit_hour_equivalents, 0);
  const totalActivePermits = reviewers.reduce((sum, reviewer) => sum + reviewer.active_permits, 0);
  const officeMap = reviewers.reduce((acc, reviewer) => {
    if (!acc[reviewer.office]) {
      acc[reviewer.office] = {
        office: reviewer.office,
        reviewers: 0,
        activePermits: 0,
        permitHourEquivalents: 0,
        weeklyCapacityHours: 0,
        overCapacityReviewers: 0,
      };
    }
    acc[reviewer.office].reviewers += 1;
    acc[reviewer.office].activePermits += reviewer.active_permits;
    acc[reviewer.office].permitHourEquivalents += reviewer.permit_hour_equivalents;
    acc[reviewer.office].weeklyCapacityHours += reviewer.weekly_capacity_hours;
    if (reviewer.utilization_rate >= 100) {
      acc[reviewer.office].overCapacityReviewers += 1;
    }
    return acc;
  }, {});

  const officeSummaries = Object.values(officeMap)
    .map((office) => ({
      ...office,
      utilizationRate: Math.round(
        (office.permitHourEquivalents / office.weeklyCapacityHours) * 100,
      ),
    }))
    .sort((a, b) => b.utilizationRate - a.utilizationRate);

  return {
    totalActivePermits,
    totalAssigned,
    totalCapacity,
    averageUtilization: Math.round((totalAssigned / totalCapacity) * 100),
    reviewerCount: reviewers.length,
    overloadedReviewers: reviewers.filter((reviewer) => reviewer.utilization_rate >= 100).length,
    officeSummaries,
  };
}
