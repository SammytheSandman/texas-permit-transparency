export const DATA_REFRESHED_AT = "May 16, 2026, 2:15 AM CT";

export const AGENCIES = [
  { code: "TCEQ", name: "TCEQ", status: "active" },
  { code: "TXDOT", name: "Texas DOT", status: "planned" },
  { code: "TPWD", name: "Parks & Wildlife", status: "planned" },
  { code: "ADD", name: "+ add agency", status: "planned" },
];

export const PARTY_META = {
  TCEQ: {
    label: "TCEQ",
    className: "party-tceq",
  },
  Applicant: {
    label: "Applicant",
    className: "party-applicant",
  },
  Public: {
    label: "Public",
    className: "party-public",
  },
  EPA: {
    label: "EPA",
    className: "party-epa",
  },
  "Other State Agency": {
    label: "Other state agency",
    className: "party-other",
  },
};

export const MILESTONE_CATALOG = [
  {
    seq: 1,
    code: "INTAKE",
    name: "Application Received",
    defaultParty: "Applicant",
  },
  {
    seq: 2,
    code: "ADMIN_CHECK",
    name: "Administrative Completeness Review",
    defaultParty: "TCEQ",
  },
  {
    seq: 3,
    code: "TECH_REVIEW",
    name: "Technical Review",
    defaultParty: "TCEQ",
  },
  {
    seq: 4,
    code: "DRAFT_PERMIT",
    name: "Draft Permit Prepared",
    defaultParty: "TCEQ",
  },
  {
    seq: 5,
    code: "PUBLIC_NOTICE",
    name: "Public Notice Published",
    defaultParty: "TCEQ",
  },
  {
    seq: 6,
    code: "COMMENT_END",
    name: "Public Comment Period Closes",
    defaultParty: "Public",
  },
  {
    seq: 7,
    code: "RESP_COMMENT",
    name: "Response to Comments",
    defaultParty: "TCEQ",
  },
  {
    seq: 8,
    code: "FINAL_DECISION",
    name: "Final Permit Decision",
    defaultParty: "TCEQ",
  },
];

export const FILTER_DEFAULTS = {
  search: "",
  county: "All counties",
  status: "All statuses",
  permitType: "All permit types",
};
