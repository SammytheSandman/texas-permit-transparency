import {
  Activity,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Clock3,
  Database,
  ExternalLink,
  FileText,
  Filter,
  Gauge,
  Layers3,
  MapPin,
  Percent,
  Printer,
  RefreshCcw,
  Search,
  ShieldCheck,
  Table2,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AGENCIES, FILTER_DEFAULTS, PARTY_META } from "./data/contracts";
import { TEXAS_OUTLINE_PATH, TEXAS_OUTLINE_VIEWBOX } from "./data/texasOutlinePath";
import {
  getAllMilestones,
  getAllPermitHeaders,
  getEventsForPermit,
  getFilterOptions,
  getMilestonesForPermit,
  getMilestonesForPermitIds,
  getPermitById,
  getReviewerWorkload,
  searchPermits,
} from "./services/permitRepository";
import { addDays, dateDiffDays, formatShortDate, toDateNumber } from "./utils/date";
import { getAgencyMetrics, getManagerMetrics, getProcessingDaysByParty } from "./utils/metrics";

const SCREEN_NAV = [
  { id: "search", label: "Search", icon: Search },
  { id: "timeline", label: "Timeline", icon: CalendarClock },
  { id: "kpi", label: "Agency KPIs", icon: BarChart3 },
  { id: "manager", label: "Manager", icon: ClipboardList },
  { id: "brief", label: "Leave-behind", icon: FileText },
];

const TIMELINE_PARTY_ORDER = ["Applicant", "TCEQ", "Public", "EPA", "Other State Agency"];

function statusTone(status, days) {
  if (status === "Delayed" || days > 14) return "danger";
  if (status === "Watch" || days > 0) return "warning";
  return "success";
}

function statusText(permit) {
  if (permit.days_vs_target < 0) return `${Math.abs(permit.days_vs_target)} days ahead`;
  if (permit.days_vs_target === 0) return "On target";
  return `${permit.days_vs_target} days late`;
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState("search");
  const [filters, setFilters] = useState(FILTER_DEFAULTS);
  const [selectedPermitId, setSelectedPermitId] = useState("TX-TPT-002");

  const filterOptions = useMemo(() => getFilterOptions(), []);
  const results = useMemo(() => searchPermits(filters), [filters]);
  const selectedPermit = getPermitById(selectedPermitId);
  const selectedMilestones = getMilestonesForPermit(selectedPermitId);
  const selectedEvents = getEventsForPermit(selectedPermitId);
  const permits = getAllPermitHeaders();
  const milestones = getAllMilestones();
  const metrics = getAgencyMetrics(permits, milestones);
  const reviewers = getReviewerWorkload();
  const managerMetrics = getManagerMetrics(reviewers);

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function selectPermit(permitId, destination = "timeline") {
    setSelectedPermitId(permitId);
    setActiveScreen(destination);
  }

  return (
    <div className="app-shell">
      <TopUtility />
      <header className="site-header">
        <div className="header-inner">
          <div>
            <div className="breadcrumb">
              Home <ChevronRight size={14} aria-hidden="true" /> Government{" "}
              <ChevronRight size={14} aria-hidden="true" /> Permits
            </div>
            <div className="title-row">
              <TexasStar />
              <div>
                <p className="eyebrow">Texas Permit Transparency</p>
                <h1>TCEQ Pilot Dashboard</h1>
              </div>
            </div>
          </div>
          <div className="refresh-panel" aria-label="Data refresh status">
            <RefreshCcw size={18} aria-hidden="true" />
            <div>
              <span>Data last refreshed</span>
              <strong>{selectedPermit.last_updated}</strong>
            </div>
          </div>
        </div>
        <div className="header-inner header-meta">
          <AgencySwitcher />
          <span className="mock-mark">Illustrative mock data for demo use</span>
        </div>
      </header>

      <main>
        <ScreenTabs activeScreen={activeScreen} setActiveScreen={setActiveScreen} />
        {activeScreen === "search" && (
          <SearchScreen
            filters={filters}
            updateFilter={updateFilter}
            filterOptions={filterOptions}
            results={results}
            selectedPermitId={selectedPermitId}
            selectPermit={selectPermit}
            resetFilters={() => setFilters(FILTER_DEFAULTS)}
          />
        )}
        {activeScreen === "timeline" && (
          <TimelineScreen
            permit={selectedPermit}
            milestones={selectedMilestones}
            events={selectedEvents}
            permits={getAllPermitHeaders()}
            selectPermit={selectPermit}
          />
        )}
        {activeScreen === "kpi" && (
          <KpiScreen
            filterOptions={filterOptions}
            permits={permits}
            selectPermit={selectPermit}
          />
        )}
        {activeScreen === "manager" && (
          <ManagerScreen reviewers={reviewers} managerMetrics={managerMetrics} />
        )}
        {activeScreen === "brief" && <BriefScreen metrics={metrics} permit={selectedPermit} />}
      </main>
    </div>
  );
}

function TopUtility() {
  return (
    <div className="top-utility">
      <div className="utility-inner">
        <span>Texas.gov</span>
        <nav aria-label="Utility navigation">
          <a href="#search">Find services</a>
          <a href="#business">Business</a>
          <a href="#government">Government</a>
        </nav>
      </div>
    </div>
  );
}

function TexasStar() {
  return (
    <div className="texas-star" aria-hidden="true">
      <svg viewBox="0 0 64 64" role="img">
        <path
          d="M32 6l7.4 15 16.6 2.4-12 11.7 2.8 16.5L32 43.8 17.2 51.6 20 35.1 8 23.4 24.6 21 32 6z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

function AgencySwitcher() {
  return (
    <div className="agency-switcher" aria-label="Agency scope">
      {AGENCIES.map((agency) => (
        <button
          key={agency.code}
          className={agency.status === "active" ? "agency-chip active" : "agency-chip"}
          disabled={agency.status !== "active"}
          title={agency.status === "active" ? `${agency.name} active` : `${agency.name} planned`}
          type="button"
        >
          <Building2 size={15} aria-hidden="true" />
          {agency.name}
        </button>
      ))}
    </div>
  );
}

function ScreenTabs({ activeScreen, setActiveScreen }) {
  return (
    <nav className="screen-tabs" aria-label="Dashboard screens">
      {SCREEN_NAV.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            className={activeScreen === item.id ? "screen-tab active" : "screen-tab"}
            type="button"
            onClick={() => setActiveScreen(item.id)}
          >
            <Icon size={18} aria-hidden="true" />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

function SearchScreen({
  filters,
  updateFilter,
  filterOptions,
  results,
  selectedPermitId,
  selectPermit,
  resetFilters,
}) {
  return (
    <section id="search" className="page-section" aria-labelledby="search-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Public permit lookup</p>
          <h2 id="search-title">Search TCEQ pilot permits</h2>
        </div>
        <button className="ghost-button" type="button" onClick={resetFilters}>
          <Filter size={17} aria-hidden="true" />
          Reset filters
        </button>
      </div>

      <div className="search-layout">
        <div className="search-pane">
          <div className="filter-grid" role="search">
            <label className="field wide">
              <span>Facility, applicant, permit number, county</span>
              <div className="input-with-icon">
                <Search size={18} aria-hidden="true" />
                <input
                  value={filters.search}
                  onChange={(event) => updateFilter("search", event.target.value)}
                  placeholder="Search pilot permits"
                />
              </div>
            </label>
            <label className="field">
              <span>County</span>
              <select
                value={filters.county}
                onChange={(event) => updateFilter("county", event.target.value)}
              >
                {filterOptions.counties.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Status</span>
              <select
                value={filters.status}
                onChange={(event) => updateFilter("status", event.target.value)}
              >
                {filterOptions.statuses.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Permit type</span>
              <select
                value={filters.permitType}
                onChange={(event) => updateFilter("permitType", event.target.value)}
              >
                {filterOptions.permitTypes.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="result-summary" aria-live="polite">
            <strong>{results.length}</strong> permits match the current filters
          </div>

          <div className="table-shell">
            <table className="results-table">
              <caption>Permit search results</caption>
              <thead>
                <tr>
                  <th>Permit number</th>
                  <th>Facility</th>
                  <th>Type</th>
                  <th>County</th>
                  <th>Current milestone</th>
                  <th>Days vs. target</th>
                  <th>Expected decision</th>
                </tr>
              </thead>
              <tbody>
                {results.map((permit) => (
                  <tr
                    key={permit.permit_id}
                    className={permit.permit_id === selectedPermitId ? "selected-row" : ""}
                  >
                    <td>
                      <button
                        className="table-link"
                        type="button"
                        onClick={() => selectPermit(permit.permit_id)}
                      >
                        {permit.permit_number}
                      </button>
                    </td>
                    <td>
                      <strong>{permit.facility_name}</strong>
                      <span>{permit.applicant_name}</span>
                    </td>
                    <td>{permit.permit_type}</td>
                    <td>{permit.county}</td>
                    <td>{permit.current_milestone_name}</td>
                    <td>
                      <StatusBadge permit={permit} />
                    </td>
                    <td>{formatShortDate(permit.revised_expected_decision_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="map-panel" aria-label="Pilot permit map">
          <TexasPilotMap permits={results} />
          <div className="scale-note">
            <Layers3 size={18} aria-hidden="true" />
            <span>Pilot: TCEQ wastewater permits. Coming next: TCEQ air, then additional Texas agencies.</span>
          </div>
        </aside>
      </div>
    </section>
  );
}

function StatusBadge({ permit }) {
  const tone = statusTone(permit.status, permit.days_vs_target);
  const Icon = tone === "danger" ? CircleAlert : tone === "warning" ? Clock3 : CheckCircle2;
  return (
    <span className={`status-badge ${tone}`}>
      <Icon size={15} aria-hidden="true" />
      {statusText(permit)}
    </span>
  );
}

function TexasPilotMap({ permits }) {
  const countyCount = new Set(permits.map((permit) => permit.county)).size;

  return (
    <div>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Pilot footprint</p>
          <h3>Current mock records</h3>
        </div>
        <MapPin size={20} aria-hidden="true" />
      </div>
      <svg className="texas-map" viewBox={TEXAS_OUTLINE_VIEWBOX} role="img" aria-labelledby="map-title">
        <title id="map-title">Texas permit locations by county</title>
        <defs>
          <clipPath id="texas-clip">
            <path d={TEXAS_OUTLINE_PATH} />
          </clipPath>
        </defs>
        <rect className="map-water" x="0" y="0" width="1162" height="1134" />
        <path className="texas-map-shape" d={TEXAS_OUTLINE_PATH} />
        <g className="map-county-lines" clipPath="url(#texas-clip)">
          {[-103, -101, -99, -97, -95].map((longitude) => (
            <line
              key={`lon-${longitude}`}
              x1={mapX(longitude)}
              x2={mapX(longitude)}
              y1={5}
              y2={1130}
            />
          ))}
          {[26, 28, 30, 32, 34, 36].map((latitude) => (
            <line
              key={`lat-${latitude}`}
              x1={5}
              x2={1156}
              y1={mapY(latitude)}
              y2={mapY(latitude)}
            />
          ))}
        </g>
        <text className="map-label panhandle" x={mapX(-101.45)} y={mapY(35.45)}>
          Panhandle
        </text>
        <text className="map-label gulf" x={mapX(-95.35)} y={mapY(28.12)}>
          Gulf Coast
        </text>
        {permits.map((permit) => (
          <g key={permit.permit_id}>
            <circle
              className={`map-pin ${statusTone(permit.status, permit.days_vs_target)}`}
              cx={mapX(permit.longitude)}
              cy={mapY(permit.latitude)}
              r="7"
            />
            <title>{`${permit.facility_name}, ${permit.county} County`}</title>
          </g>
        ))}
      </svg>
      <div className="map-counts">
        <span>
          <strong>{permits.length}</strong> shown
        </span>
        <span>
          <strong>{countyCount}</strong> counties
        </span>
      </div>
    </div>
  );
}

function mapX(longitude) {
  const min = -106.65;
  const max = -93.5;
  return 5 + ((longitude - min) / (max - min)) * 1145;
}

function mapY(latitude) {
  const min = 25.84;
  const max = 36.55;
  return 5 + ((max - latitude) / (max - min)) * 1123;
}

function TimelineScreen({ permit, milestones, events, permits, selectPermit }) {
  const partyRows = Object.values(getProcessingDaysByParty(milestones));
  return (
    <section className="page-section" aria-labelledby="timeline-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Permit timeline</p>
          <h2 id="timeline-title">{permit.facility_name}</h2>
        </div>
        <label className="field compact">
          <span>Switch permit</span>
          <select value={permit.permit_id} onChange={(event) => selectPermit(event.target.value)}>
            {permits.map((item) => (
              <option key={item.permit_id} value={item.permit_id}>
                {item.permit_number} - {item.status}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="summary-strip">
        <MetricTile label="Permit number" value={permit.permit_number} icon={FileText} />
        <MetricTile label="Current milestone" value={permit.current_milestone_name} icon={Gauge} />
        <MetricTile label="Completion" value={`${permit.percent_complete}%`} icon={CheckCircle2} />
        <MetricTile
          label="Expected decision"
          value={formatShortDate(permit.revised_expected_decision_date)}
          icon={CalendarClock}
        />
      </div>

      <div className="timeline-layout">
        <div className="timeline-main">
          <TimelineChart permit={permit} milestones={milestones} />
        </div>
        <aside className="permit-facts">
          <h3>Permit details</h3>
          <dl>
            <div>
              <dt>Applicant</dt>
              <dd>{permit.applicant_name}</dd>
            </div>
            <div>
              <dt>Permit type</dt>
              <dd>{permit.permit_type}</dd>
            </div>
            <div>
              <dt>County</dt>
              <dd>{permit.county}</dd>
            </div>
            <div>
              <dt>Target decision</dt>
              <dd>{formatShortDate(permit.target_decision_date)}</dd>
            </div>
          </dl>
          <StatusBadge permit={permit} />
        </aside>
      </div>

      <div className="detail-grid">
        <section className="detail-panel" aria-labelledby="events-title">
          <h3 id="events-title">Decision details</h3>
          <ol className="event-log">
            {events.map(([date, event]) => (
              <li key={`${date}-${event}`}>
                <time>{formatShortDate(date)}</time>
                <span>{event}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="detail-panel" aria-labelledby="party-title">
          <h3 id="party-title">Processing days by party</h3>
          <table className="compact-table">
            <thead>
              <tr>
                <th>Party</th>
                <th>Target days</th>
                <th>Actual or elapsed</th>
                <th>Delay days</th>
              </tr>
            </thead>
            <tbody>
              {partyRows.map((row) => (
                <tr key={row.party}>
                  <td>{PARTY_META[row.party]?.label || row.party}</td>
                  <td>{row.targetDays}</td>
                  <td>{row.actualOrElapsedDays}</td>
                  <td>{row.delayDays}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </section>
  );
}

function MetricTile({ label, value, icon: Icon }) {
  return (
    <div className="metric-tile">
      <Icon size={20} aria-hidden="true" />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TimelineChart({ permit, milestones }) {
  const [tooltip, setTooltip] = useState(null);
  const range = getTimelineRange(permit, milestones);
  const targetLine = getPosition(permit.target_decision_date, range);
  const revisedLine =
    permit.revised_expected_decision_date !== permit.target_decision_date
      ? getPosition(permit.revised_expected_decision_date, range)
      : null;

  function showTooltip(event, payload) {
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltip({
      ...payload,
      x: typeof event.clientX === "number" ? event.clientX : rect.left + rect.width / 2,
      y: typeof event.clientY === "number" ? event.clientY : rect.top,
    });
  }

  function moveTooltip(event) {
    setTooltip((current) =>
      current
        ? {
            ...current,
            x: event.clientX,
            y: event.clientY,
          }
        : current,
    );
  }

  function hideTooltip() {
    setTooltip(null);
  }

  return (
    <div className="timeline-chart peep-chart" aria-label="Permit target and actual milestone chart">
      <div className="timeline-head">
        <div>
          <p className="eyebrow">Target vs. actual</p>
          <h3>{permit.permit_type} Processing Timeline</h3>
          <p className="peep-chart-note">
            Required steps, target timeframes, and current actual timeframes for the selected permit.
          </p>
        </div>
        <div className="peep-legend" aria-label="Legend">
          <div>
            <strong>Target Schedule</strong>
            <span><i className="legend-target" /> Target</span>
          </div>
          <div>
            <strong>Task Assignee</strong>
            <span className="peep-assignee-list">
              {TIMELINE_PARTY_ORDER.map((party) => {
                const meta = PARTY_META[party];
                return meta ? (
                  <span key={party}><i className={meta.className} /> {meta.label}</span>
                ) : null;
              })}
            </span>
          </div>
        </div>
      </div>

      <div className="peep-scroll">
        <div className="peep-grid">
          <div className="peep-marker-layer" aria-hidden="true">
            {range.ticks.map((tick) => (
              <span key={tick} className="peep-gridline" style={{ left: `${getPosition(tick, range)}%` }} />
            ))}
            <div className="peep-decision-marker target" style={{ left: `${targetLine}%` }}>
              <span>Target: {formatAxisDate(permit.target_decision_date)}</span>
            </div>
            {revisedLine !== null && (
              <div className="peep-decision-marker revised" style={{ left: `${revisedLine}%` }}>
                <span>Current Estimate: {formatAxisDate(permit.revised_expected_decision_date)}</span>
              </div>
            )}
          </div>

          <div className="peep-row peep-header-row">
            <div className="peep-task-cell peep-task-heading">Task</div>
            <div className="peep-track peep-track-heading" />
          </div>

          {milestones.map((milestone) => (
            <TimelineRow
              key={milestone.milestone_code}
              milestone={milestone}
              range={range}
              onHideTooltip={hideTooltip}
              onMoveTooltip={moveTooltip}
              onShowTooltip={showTooltip}
            />
          ))}

          <div className="peep-row peep-axis-row" aria-hidden="true">
            <div className="peep-task-cell" />
            <div className="peep-track peep-date-axis">
              {range.ticks.map((tick) => (
                <span key={tick} style={{ left: `${getPosition(tick, range)}%` }}>
                  {formatAxisDate(tick)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {tooltip && (
        <div className="peep-floating-tooltip" style={{ left: tooltip.x, top: tooltip.y }} role="tooltip">
          <strong>{tooltip.title}</strong>
          {tooltip.rows.map((row) => (
            <span key={row}>{row}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function TimelineRow({ milestone, range, onHideTooltip, onMoveTooltip, onShowTooltip }) {
  const targetLeft = getPosition(milestone.target_start_date, range);
  const targetRight = getPosition(milestone.target_end_date, range);
  const actualEnd = getMilestoneActualEnd(milestone);
  const actualLeft = milestone.actual_start_date
    ? getPosition(milestone.actual_start_date, range)
    : null;
  const actualRight = actualEnd ? getPosition(actualEnd, range) : null;
  const partyClass = PARTY_META[milestone.accountable_party]?.className || "party-other";
  const partyLabel = PARTY_META[milestone.accountable_party]?.label || milestone.accountable_party;
  const targetDays = Math.max(1, dateDiffDays(milestone.target_start_date, milestone.target_end_date));
  const actualDays =
    actualEnd && milestone.actual_start_date
      ? Math.max(1, dateDiffDays(milestone.actual_start_date, actualEnd))
      : null;
  const statusLabel = formatMilestoneStatus(milestone.status);
  const varianceLabel = getVarianceLabel(milestone.days_ahead_behind);
  const actualStatusLeft = actualRight !== null ? Math.min(94, actualRight + 1) : 0;
  const hasActual = actualLeft !== null && actualRight !== null;
  const targetTooltip = {
    title: milestone.milestone_name,
    rows: [
      `Target: ${formatShortDate(milestone.target_start_date)} to ${formatShortDate(milestone.target_end_date)}`,
      `Target days: ${targetDays}`,
    ],
  };
  const actualTooltip = {
    title: milestone.milestone_name,
    rows: [
      `Assignee: ${partyLabel}`,
      `Status: ${statusLabel}`,
      actualEnd && milestone.actual_start_date
        ? `Actual/elapsed: ${formatShortDate(milestone.actual_start_date)} to ${formatShortDate(actualEnd)}`
        : "Actual/elapsed: Pending",
      `Processing days: ${actualDays ?? "Pending"}`,
      varianceLabel,
    ],
  };

  return (
    <div className={`peep-row peep-task-row ${milestone.status}`}>
      <div className="peep-task-cell">
        <strong>{milestone.milestone_name}</strong>
      </div>
      <div className="peep-track">
        <button
          type="button"
          className="peep-bar peep-target-bar"
          aria-label={`${milestone.milestone_name} target schedule from ${formatShortDate(
            milestone.target_start_date,
          )} to ${formatShortDate(milestone.target_end_date)}`}
          title={`${milestone.milestone_name}\nTarget: ${formatShortDate(
            milestone.target_start_date,
          )} to ${formatShortDate(milestone.target_end_date)}\nTarget days: ${targetDays}`}
          onBlur={onHideTooltip}
          onFocus={(event) => onShowTooltip(event, targetTooltip)}
          onMouseEnter={(event) => onShowTooltip(event, targetTooltip)}
          onMouseLeave={onHideTooltip}
          onMouseMove={onMoveTooltip}
          style={{
            left: `${targetLeft}%`,
            width: `${Math.max(1, targetRight - targetLeft)}%`,
          }}
        />

        {hasActual && (
          <>
            <button
              type="button"
              className={`peep-bar peep-actual-bar ${partyClass}`}
              aria-label={`${milestone.milestone_name} ${statusLabel}, assigned to ${partyLabel}, ${varianceLabel}`}
              title={`${milestone.milestone_name}\nAssignee: ${partyLabel}\nStatus: ${statusLabel}\nActual/elapsed: ${formatShortDate(
                milestone.actual_start_date,
              )} to ${formatShortDate(actualEnd)}\nProcessing days: ${actualDays}\n${varianceLabel}`}
              onBlur={onHideTooltip}
              onFocus={(event) => onShowTooltip(event, actualTooltip)}
              onMouseEnter={(event) => onShowTooltip(event, actualTooltip)}
              onMouseLeave={onHideTooltip}
              onMouseMove={onMoveTooltip}
              style={{
                left: `${actualLeft}%`,
                width: `${Math.max(1, actualRight - actualLeft)}%`,
              }}
            />
            <span className="peep-status-label" style={{ left: `${actualStatusLeft}%` }}>
              {statusLabel}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function getMilestoneActualEnd(milestone) {
  if (milestone.actual_end_date) return milestone.actual_end_date;
  if (milestone.status !== "in-progress") return null;
  return addDays(milestone.target_end_date, Math.max(0, milestone.days_ahead_behind));
}

function formatMilestoneStatus(status) {
  return status
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("-");
}

function getVarianceLabel(days) {
  if (days > 0) return `${days} days late`;
  if (days < 0) return `${Math.abs(days)} days ahead`;
  return "On target";
}

function formatAxisDate(value) {
  const number = toDateNumber(value);
  if (!number) return "Pending";
  return new Intl.DateTimeFormat("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
  }).format(new Date(number));
}

function getTimelineRange(permit, milestones) {
  const values = milestones.flatMap((item) => [
    item.target_start_date,
    item.target_end_date,
    item.actual_start_date,
    getMilestoneActualEnd(item),
  ]);
  values.push(permit.revised_expected_decision_date, permit.target_decision_date);
  const numbers = values.map(toDateNumber).filter(Boolean);
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  const padding = 12 * 24 * 60 * 60 * 1000;
  const start = min - padding;
  const end = max + padding;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((part) =>
    new Date(start + (end - start) * part).toISOString().slice(0, 10),
  );
  return { start, end, ticks };
}

function getPosition(value, range) {
  const number = toDateNumber(value);
  if (!number) return 0;
  return ((number - range.start) / (range.end - range.start)) * 100;
}

function KpiScreen({ filterOptions, permits, selectPermit }) {
  const [permitQuery, setPermitQuery] = useState("");
  const [officeFilter, setOfficeFilter] = useState("All offices");
  const filteredPermits = useMemo(() => {
    const query = permitQuery.trim().toLowerCase();
    return permits.filter((permit) => {
      const matchesQuery =
        !query ||
        [
          permit.permit_number,
          permit.facility_name,
          permit.applicant_name,
          permit.county,
          permit.permit_type,
          permit.current_milestone_name,
          permit.office_name,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      const matchesOffice = officeFilter === "All offices" || permit.office_name === officeFilter;
      return matchesQuery && matchesOffice;
    });
  }, [officeFilter, permitQuery, permits]);
  const filteredMilestones = useMemo(
    () => getMilestonesForPermitIds(filteredPermits.map((permit) => permit.permit_id)),
    [filteredPermits],
  );
  const metrics = useMemo(
    () => getAgencyMetrics(filteredPermits, filteredMilestones),
    [filteredMilestones, filteredPermits],
  );
  const watchPermits = filteredPermits.filter((permit) => permit.days_vs_target > 0);

  function resetKpiFilters() {
    setPermitQuery("");
    setOfficeFilter("All offices");
  }

  return (
    <section className="page-section" aria-labelledby="kpi-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Agency performance</p>
          <h2 id="kpi-title">TCEQ pilot cycle-time view</h2>
        </div>
        <span className="mock-mark">Target line: 180 days</span>
      </div>

      <div className="kpi-filter-panel" role="search" aria-label="Filter agency KPIs">
        <label className="field wide">
          <span>Permit search</span>
          <div className="input-with-icon">
            <Search size={18} aria-hidden="true" />
            <input
              value={permitQuery}
              onChange={(event) => setPermitQuery(event.target.value)}
              placeholder="Permit number, facility, applicant, county, milestone"
            />
          </div>
        </label>
        <label className="field">
          <span>Responsible office</span>
          <select value={officeFilter} onChange={(event) => setOfficeFilter(event.target.value)}>
            {filterOptions.offices.map((office) => (
              <option key={office}>{office}</option>
            ))}
          </select>
        </label>
        <div className="kpi-filter-actions">
          <span>
            <strong>{filteredPermits.length}</strong> of {permits.length} permits in view
          </span>
          <button className="ghost-button" type="button" onClick={resetKpiFilters}>
            <Filter size={17} aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className="summary-strip">
        <MetricTile label="Median cycle time" value={`${metrics.medianCycle} days`} icon={Gauge} />
        <MetricTile label="90th percentile" value={`${metrics.p90Cycle} days`} icon={BarChart3} />
        <MetricTile label="Milestone SLA hit rate" value={`${metrics.slaHitRate}%`} icon={ShieldCheck} />
        <MetricTile label="Permits in view" value={metrics.permitCount} icon={Database} />
      </div>

      <div className="kpi-grid">
        <section className="detail-panel chart-panel" aria-labelledby="trend-title">
          <h3 id="trend-title">Cycle-time trend</h3>
          <TrendChart data={metrics.pilotTrend} />
        </section>
        <section className="detail-panel chart-panel" aria-labelledby="bottleneck-title">
          <h3 id="bottleneck-title">Milestones late most often</h3>
          <BottleneckChart data={metrics.bottlenecks} />
        </section>
      </div>

      <section className="detail-panel" aria-labelledby="watch-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Leadership watch list</p>
            <h3 id="watch-title">Permits needing attention in current view</h3>
          </div>
          <Table2 size={20} aria-hidden="true" />
        </div>
        <div className="table-shell">
          <table className="results-table compact-results">
            <thead>
              <tr>
                <th>Permit</th>
                <th>Facility</th>
                <th>Office</th>
                <th>Milestone</th>
                <th>Variance</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {watchPermits.length ? (
                watchPermits.map((permit) => (
                  <tr key={permit.permit_id}>
                    <td>{permit.permit_number}</td>
                    <td>{permit.facility_name}</td>
                    <td>{permit.office_name}</td>
                    <td>{permit.current_milestone_name}</td>
                    <td><StatusBadge permit={permit} /></td>
                    <td>
                      <button className="small-button" type="button" onClick={() => selectPermit(permit.permit_id)}>
                        Open timeline
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="empty-cell">
                    No delayed or watch-status permits match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function TrendChart({ data }) {
  const width = 680;
  const height = 250;
  const padding = 36;
  const values = data.flatMap((item) => [item.median, item.p90, 180]);
  const min = Math.min(...values) - 12;
  const max = Math.max(...values) + 12;
  const x = (index) => padding + (index / (data.length - 1)) * (width - padding * 2);
  const y = (value) => height - padding - ((value - min) / (max - min)) * (height - padding * 2);
  const medianPoints = data.map((item, index) => `${x(index)},${y(item.median)}`).join(" ");
  const p90Points = data.map((item, index) => `${x(index)},${y(item.p90)}`).join(" ");

  return (
    <svg className="trend-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Cycle time trend">
      <line x1={padding} x2={width - padding} y1={y(180)} y2={y(180)} className="target-line" />
      <polyline points={p90Points} className="p90-line" />
      <polyline points={medianPoints} className="median-line" />
      {data.map((item, index) => (
        <g key={item.month}>
          <circle cx={x(index)} cy={y(item.median)} r="5" className="median-dot" />
          <circle cx={x(index)} cy={y(item.p90)} r="5" className="p90-dot" />
          <text x={x(index)} y={height - 10} textAnchor="middle">
            {item.month}
          </text>
        </g>
      ))}
      <text x={width - padding} y={y(180) - 8} textAnchor="end" className="chart-label">
        180-day target
      </text>
    </svg>
  );
}

function BottleneckChart({ data }) {
  const rows = data.length ? data : [{ name: "No late milestones", count: 0 }];
  const max = Math.max(...rows.map((row) => row.count), 1);
  return (
    <div className="bottleneck-bars">
      {rows.slice(0, 5).map((row) => (
        <div className="bottleneck-row" key={row.name}>
          <span>{row.name}</span>
          <div className="bar-track">
            <i style={{ width: `${(row.count / max) * 100}%` }} />
          </div>
          <strong>{row.count}</strong>
        </div>
      ))}
    </div>
  );
}

function ManagerScreen({ reviewers, managerMetrics }) {
  const sortedReviewers = [...reviewers].sort((a, b) => b.utilization_rate - a.utilization_rate);
  const attentionRows = sortedReviewers.filter(
    (reviewer) => reviewer.utilization_rate >= 95 || reviewer.utilization_rate < 70,
  );

  return (
    <section className="page-section" aria-labelledby="manager-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Internal back-end view</p>
          <h2 id="manager-title">Manager overview</h2>
        </div>
        <span className="mock-mark">Manager-only mock view</span>
      </div>

      <div className="summary-strip">
        <MetricTile
          label="Assigned permit-hour equivalents"
          value={`${managerMetrics.totalAssigned} hrs`}
          icon={ClipboardList}
        />
        <MetricTile
          label="Average utilization"
          value={`${managerMetrics.averageUtilization}%`}
          icon={Percent}
        />
        <MetricTile label="Reviewers" value={managerMetrics.reviewerCount} icon={Users} />
        <MetricTile
          label="Over capacity"
          value={managerMetrics.overloadedReviewers}
          icon={CircleAlert}
        />
      </div>

      <div className="manager-grid">
        <section className="detail-panel manager-table-panel" aria-labelledby="reviewer-load-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Reviewer workload</p>
              <h3 id="reviewer-load-title">Permit-hour equivalents per reviewer</h3>
            </div>
            <Activity size={20} aria-hidden="true" />
          </div>
          <div className="table-shell">
            <table className="results-table workload-table">
              <caption>Reviewer workload and utilization</caption>
              <thead>
                <tr>
                  <th>Reviewer</th>
                  <th>Office</th>
                  <th>Active permits</th>
                  <th>Permit-hour equivalents</th>
                  <th>Utilization</th>
                  <th>Current focus</th>
                </tr>
              </thead>
              <tbody>
                {sortedReviewers.map((reviewer) => (
                  <tr key={reviewer.reviewer_id}>
                    <td>
                      <strong>{reviewer.reviewer_name}</strong>
                      <span>{reviewer.role}</span>
                    </td>
                    <td>{reviewer.office}</td>
                    <td>{reviewer.active_permits}</td>
                    <td>{reviewer.permit_hour_equivalents} hrs</td>
                    <td>
                      <UtilizationMeter rate={reviewer.utilization_rate} />
                    </td>
                    <td>{reviewer.focus_area}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="detail-panel office-panel" aria-labelledby="office-util-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Office utilization</p>
              <h3 id="office-util-title">Capacity by office</h3>
            </div>
            <Building2 size={20} aria-hidden="true" />
          </div>
          <div className="office-list">
            {managerMetrics.officeSummaries.map((office) => (
              <OfficeUtilizationCard key={office.office} office={office} />
            ))}
          </div>
        </aside>
      </div>

      <section className="detail-panel attention-panel" aria-labelledby="attention-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Manager actions</p>
            <h3 id="attention-title">Capacity signals</h3>
          </div>
          <ShieldCheck size={20} aria-hidden="true" />
        </div>
        <div className="attention-grid">
          {attentionRows.map((reviewer) => (
            <div className="attention-card" key={reviewer.reviewer_id}>
              <strong>{reviewer.reviewer_name}</strong>
              <span>{reviewer.office}</span>
              <UtilizationBadge rate={reviewer.utilization_rate} />
              <p>
                {reviewer.utilization_rate >= 100
                  ? "Candidate for reassignment relief before the next milestone slips."
                  : reviewer.utilization_rate >= 95
                    ? "Near capacity; monitor new assignments this week."
                    : "Available capacity for intake or completeness work."}
              </p>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}

function UtilizationMeter({ rate }) {
  const tone = utilizationTone(rate);
  return (
    <div className="utilization-cell">
      <div className="util-meter" aria-hidden="true">
        <span className={`util-fill ${tone}`} style={{ width: `${Math.min(rate, 125)}%` }} />
      </div>
      <UtilizationBadge rate={rate} />
    </div>
  );
}

function UtilizationBadge({ rate }) {
  return <span className={`util-badge ${utilizationTone(rate)}`}>{rate}%</span>;
}

function OfficeUtilizationCard({ office }) {
  return (
    <article className="office-card">
      <div className="office-head">
        <strong>{office.office}</strong>
        <UtilizationBadge rate={office.utilizationRate} />
      </div>
      <div className="util-meter office-meter" aria-hidden="true">
        <span
          className={`util-fill ${utilizationTone(office.utilizationRate)}`}
          style={{ width: `${Math.min(office.utilizationRate, 125)}%` }}
        />
      </div>
      <dl className="office-metrics">
        <div>
          <dt>Assigned</dt>
          <dd>{office.permitHourEquivalents} hrs</dd>
        </div>
        <div>
          <dt>Capacity</dt>
          <dd>{office.weeklyCapacityHours} hrs</dd>
        </div>
        <div>
          <dt>Reviewers</dt>
          <dd>{office.reviewers}</dd>
        </div>
        <div>
          <dt>Active permits</dt>
          <dd>{office.activePermits}</dd>
        </div>
      </dl>
    </article>
  );
}

function utilizationTone(rate) {
  if (rate >= 100) return "danger";
  if (rate >= 90) return "warning";
  if (rate < 70) return "available";
  return "success";
}

function BriefScreen({ metrics, permit }) {
  return (
    <section className="page-section brief-section" aria-labelledby="brief-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Meeting leave-behind</p>
          <h2 id="brief-title">Two-page summary for circulation</h2>
        </div>
        <button className="primary-button" type="button" onClick={() => window.print()}>
          <Printer size={17} aria-hidden="true" />
          Print brief
        </button>
      </div>

      <div className="brief-pages">
        <article className="brief-page">
          <p className="eyebrow">Texas Permit Transparency</p>
          <h3>Make permitting speed visible, then make it faster.</h3>
          <p>
            Virginia made permitting status public and reported an over 70 percent reduction in
            average DEQ permit processing time since 2022. Texas can use the same pattern:
            start with TCEQ, publish milestone status nightly, and scale the schema agency by agency.
          </p>
          <div className="brief-stat-row">
            <span><strong>{metrics.medianCycle}</strong> median days</span>
            <span><strong>{metrics.slaHitRate}%</strong> SLA hit rate</span>
            <span><strong>{permit.days_vs_target}</strong> days vs. target</span>
          </div>
          <div className="brief-shot">
            <TimelineChart permit={permit} milestones={getMilestonesForPermit(permit.permit_id)} />
          </div>
        </article>

        <article className="brief-page">
          <h3>The ask</h3>
          <ol className="ask-list">
            <li>Name an executive sponsor in the Governor's office or at TCEQ.</li>
            <li>Direct TCEQ to open a milestone-data feed for the TPDES pilot family.</li>
            <li>Release a small pilot budget through an existing DIR vehicle.</li>
            <li>Prepare a 2027 statutory path once the pilot produces results.</li>
          </ol>
          <h3>Roadmap</h3>
          <div className="roadmap">
            {[
              ["0-2 months", "Portfolio census and data dictionary"],
              ["2-4 months", "ETL and staging schema"],
              ["4-5 months", "Public pilot dashboard"],
              ["6-12 months", "Scale across TCEQ and first Phase 2 agency"],
            ].map(([time, label]) => (
              <div key={time}>
                <strong>{time}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <a className="source-link" href="https://permits.virginia.gov/" target="_blank" rel="noreferrer">
            Virginia Permit Transparency <ExternalLink size={15} aria-hidden="true" />
          </a>
        </article>
      </div>
    </section>
  );
}
