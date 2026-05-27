import { FILTER_DEFAULTS } from "../data/contracts";
import { milestoneDetails, permitEvents, permitHeaders, reviewerWorkload } from "../data/mockData";

export function getFilterOptions() {
  return {
    counties: [
      FILTER_DEFAULTS.county,
      ...Array.from(new Set(permitHeaders.map((permit) => permit.county))).sort(),
    ],
    statuses: [
      FILTER_DEFAULTS.status,
      ...Array.from(new Set(permitHeaders.map((permit) => permit.status))).sort(),
    ],
    permitTypes: [
      FILTER_DEFAULTS.permitType,
      ...Array.from(new Set(permitHeaders.map((permit) => permit.permit_type))).sort(),
    ],
    offices: [
      "All offices",
      ...Array.from(new Set(permitHeaders.map((permit) => permit.office_name))).sort(),
    ],
  };
}

export function searchPermits(filters) {
  const term = filters.search.trim().toLowerCase();
  return permitHeaders.filter((permit) => {
    const matchesTerm =
      !term ||
      [
        permit.permit_number,
        permit.facility_name,
        permit.applicant_name,
        permit.county,
        permit.current_milestone_name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);

    const matchesCounty =
      filters.county === FILTER_DEFAULTS.county || permit.county === filters.county;
    const matchesStatus =
      filters.status === FILTER_DEFAULTS.status || permit.status === filters.status;
    const matchesType =
      filters.permitType === FILTER_DEFAULTS.permitType ||
      permit.permit_type === filters.permitType;

    return matchesTerm && matchesCounty && matchesStatus && matchesType;
  });
}

export function getPermitById(permitId) {
  return permitHeaders.find((permit) => permit.permit_id === permitId) || permitHeaders[0];
}

export function getMilestonesForPermit(permitId) {
  return milestoneDetails
    .filter((milestone) => milestone.permit_id === permitId)
    .sort((a, b) => a.milestone_seq - b.milestone_seq);
}

export function getEventsForPermit(permitId) {
  return permitEvents[permitId] || [];
}

export function getAllPermitHeaders() {
  return permitHeaders;
}

export function getAllMilestones() {
  return milestoneDetails;
}

export function getMilestonesForPermitIds(permitIds) {
  const permitIdSet = new Set(permitIds);
  return milestoneDetails.filter((milestone) => permitIdSet.has(milestone.permit_id));
}

export function getReviewerWorkload() {
  return reviewerWorkload;
}
