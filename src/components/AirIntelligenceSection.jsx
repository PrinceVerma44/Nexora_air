import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Clock,
  Database,
  FileText,
  Layers,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  WifiOff,
  Wind,
  X,
} from 'lucide-react';
import {
  AIR_CORE_FEATURES,
  DEMO_LOCATIONS,
  TIME_WINDOWS,
} from '../data/nexoraData';
import { useScrollReveal } from '../hooks/useScrollReveal';
import {
  API_BASE_URL,
  fetchAirAnomalies,
  fetchAirComparison,
  fetchAirHotspots,
  fetchAirOverview,
  fetchAirSummary,
  fetchAirTrends,
} from '../services/api';
import './AirIntelligenceSection.css';

const CHART_WIDTH = 620;
const CHART_HEIGHT = 230;
const PAD_LEFT = 42;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 32;

function buildLinePath(values, maxVal) {
  if (!values || values.length === 0) return '';
  const plotW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  if (values.length === 1) {
    const x = PAD_LEFT + plotW / 2;
    const y = PAD_TOP + plotH - ((values[0] ?? 0) / maxVal) * plotH;
    return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return values
    .map((val, i) => {
      const x = PAD_LEFT + (i / (values.length - 1)) * plotW;
      const y = PAD_TOP + plotH - ((val ?? 0) / maxVal) * plotH;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

function getPointCoords(values, maxVal) {
  if (!values || values.length === 0) return [];
  const plotW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  return values.map((val, i) => ({
    x:
      values.length === 1
        ? PAD_LEFT + plotW / 2
        : PAD_LEFT + (i / (values.length - 1)) * plotW,
    y: PAD_TOP + plotH - ((val ?? 0) / maxVal) * plotH,
    val,
  }));
}

function formatTickLabel(period, granularity) {
  if (!period) return '';
  if (granularity === 'hourly') {
    const parts = period.split(' ');
    return parts[1] || period;
  }
  return period.slice(5);
}

function computeNormalizedPins(hotspots) {
  if (!hotspots || hotspots.length === 0) return [];
  const lats = hotspots.map((h) => h.latitude);
  const lons = hotspots.map((h) => h.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const latSpan = maxLat - minLat || 1;
  const lonSpan = maxLon - minLon || 1;

  return hotspots.map((h, idx) => {
    const x =
      hotspots.length === 1
        ? 50
        : 18 + ((h.longitude - minLon) / lonSpan) * 64;
    const y =
      hotspots.length === 1
        ? 50
        : 78 - ((h.latitude - minLat) / latSpan) * 56;
    return {
      ...h,
      pinX: Math.round(x),
      pinY: Math.round(y + (idx % 2 === 0 ? -2 : 2)),
    };
  });
}

// Build local demonstration dataset in the same shape as the backend API for serverless / file:// usage
function buildOfflineBundle(selectedLocId, granularity) {
  const hotspots = DEMO_LOCATIONS.map((loc, idx) => ({
    location_id: idx + 1,
    slug: loc.id,
    location_name: loc.name,
    city: loc.zoneType.replace(' (Simulated)', ''),
    state: 'Simulated Site',
    latitude: loc.coords.y,
    longitude: loc.coords.x,
    pinX: loc.coords.x,
    pinY: loc.coords.y,
    latest_pm25: loc.pm25,
    latest_pm10: loc.pm10,
    avg_pm25: Math.round(
      loc.series24h.pm25.reduce((a, b) => a + b, 0) / loc.series24h.pm25.length
    ),
    avg_pm10: Math.round(
      loc.series24h.pm10.reduce((a, b) => a + b, 0) / loc.series24h.pm10.length
    ),
    sample_count: loc.series24h.pm25.length,
    unusual_reading_count: loc.unusualFlag ? 1 : 0,
    status_label: loc.status,
    is_demo: true,
    data_source: 'LOCAL_OFFLINE_DEMO',
    flagReason: loc.flagReason,
    baselineDelta: loc.baselineDelta,
  }));

  const lowestAvg = Math.min(...hotspots.map((h) => h.avg_pm25));
  const comparison = hotspots.map((h) => ({
    location_id: h.location_id,
    delta_vs_lowest_pm25_pct: Math.round(((h.avg_pm25 - lowestAvg) / lowestAvg) * 100),
  }));

  const activeHotspot =
    hotspots.find((h) => h.location_id === selectedLocId) || hotspots[0];
  const rawLoc =
    DEMO_LOCATIONS.find((l) => l.name === activeHotspot.location_name) || DEMO_LOCATIONS[0];

  const windowKey = granularity === 'hourly' ? '24h' : '7d';
  const seriesObj = granularity === 'hourly' ? rawLoc.series24h : rawLoc.series7d;
  const ticks = TIME_WINDOWS[windowKey].ticks;

  const trends = ticks.map((tick, i) => ({
    period: tick,
    pm25_avg: seriesObj.pm25[i],
    pm10_avg: seriesObj.pm10[i],
    sample_count: 1,
    is_demo: true,
  }));

  const avgPm25 = Math.round(
    seriesObj.pm25.reduce((a, b) => a + b, 0) / seriesObj.pm25.length
  );
  const avgPm10 = Math.round(
    seriesObj.pm10.reduce((a, b) => a + b, 0) / seriesObj.pm10.length
  );

  return {
    hotspots,
    comparison,
    activeHotspot,
    trends,
    summary: {
      records_analyzed: seriesObj.pm25.length,
      includes_demo_data: true,
      data_label: 'DEMONSTRATION DATA — SIMULATED READINGS (OFFLINE)',
      pm25: { average: avgPm25 },
      pm10: { average: avgPm10 },
      missing_data: {
        detected_time_gap_count: 0,
        note: 'Offline demonstration bundle active because no backend server is running.',
      },
    },
    anomaliesData: {
      anomalies_detected: rawLoc.unusualFlag ? 1 : 0,
      disclaimer:
        'Demonstration flag only. Statistical outliers do NOT confirm real-world pollution events.',
      anomalies: rawLoc.unusualFlag ? [{ reason: rawLoc.flagReason }] : [],
    },
  };
}

export default function AirIntelligenceSection() {
  const [ref, isVisible] = useScrollReveal();

  const [initialLoading, setInitialLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);

  const [overview, setOverview] = useState(null);
  const [hotspots, setHotspots] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [selectedLocId, setSelectedLocId] = useState(1);

  const [pollutant, setPollutant] = useState('both');
  const [granularity, setGranularity] = useState('hourly');
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [showReportPreview, setShowReportPreview] = useState(false);

  const [trends, setTrends] = useState([]);
  const [summary, setSummary] = useState(null);
  const [anomaliesData, setAnomaliesData] = useState(null);

  const loadBaseData = useCallback(async () => {
    setInitialLoading(true);
    try {
      const [ovRes, hotRes, cmpRes] = await Promise.all([
        fetchAirOverview(),
        fetchAirHotspots(true),
        fetchAirComparison(true),
      ]);
      setOfflineMode(false);
      setOverview(ovRes);
      const hotItems = hotRes?.hotspots || [];
      setHotspots(hotItems);
      setComparison(cmpRes?.locations || []);

      if (hotItems.length > 0) {
        setSelectedLocId((prev) =>
          prev && hotItems.some((h) => h.location_id === prev)
            ? prev
            : hotItems[0].location_id
        );
      } else {
        setSelectedLocId(null);
      }
    } catch {
      // No backend server running (e.g., opened directly via file://): activate honest offline demo mode
      setOfflineMode(true);
      setOverview(null);
      const offline = buildOfflineBundle(1, granularity);
      setHotspots(offline.hotspots);
      setComparison(offline.comparison);
      setSelectedLocId(1);
    } finally {
      setInitialLoading(false);
    }
  }, [granularity]);

  useEffect(() => {
    loadBaseData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedLocId) return;

    if (offlineMode) {
      const offline = buildOfflineBundle(selectedLocId, granularity);
      setTrends(offline.trends);
      setSummary(offline.summary);
      setAnomaliesData(offline.anomaliesData);
      setHoveredIdx(null);
      return;
    }

    let cancelled = false;
    async function loadLocationAnalytics() {
      setDetailLoading(true);
      setHoveredIdx(null);
      try {
        const [trendRes, summaryRes, anomalyRes] = await Promise.all([
          fetchAirTrends(selectedLocId, granularity, true),
          fetchAirSummary(selectedLocId, true),
          fetchAirAnomalies(selectedLocId, true),
        ]);
        if (cancelled) return;
        const pts = trendRes?.points || [];
        setTrends(granularity === 'hourly' ? pts.slice(-12) : pts);
        setSummary(summaryRes);
        setAnomaliesData(anomalyRes);
      } catch {
        if (!cancelled) {
          setTrends([]);
          setSummary(null);
          setAnomaliesData(null);
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }

    loadLocationAnalytics();
    return () => {
      cancelled = true;
    };
  }, [selectedLocId, granularity, offlineMode]);

  const normalizedHotspots = useMemo(
    () =>
      offlineMode
        ? hotspots
        : computeNormalizedPins(hotspots),
    [hotspots, offlineMode]
  );

  const selectedHotspot = useMemo(
    () => normalizedHotspots.find((h) => h.location_id === selectedLocId) || normalizedHotspots[0],
    [normalizedHotspots, selectedLocId]
  );

  const selectedComparison = useMemo(
    () => comparison.find((c) => c.location_id === selectedLocId),
    [comparison, selectedLocId]
  );

  const pm25Series = useMemo(() => trends.map((pt) => pt.pm25_avg ?? 0), [trends]);
  const pm10Series = useMemo(() => trends.map((pt) => pt.pm10_avg ?? 0), [trends]);
  const tickLabels = useMemo(
    () =>
      offlineMode
        ? trends.map((pt) => pt.period)
        : trends.map((pt) => formatTickLabel(pt.period, granularity)),
    [trends, granularity, offlineMode]
  );

  const maxChartVal = useMemo(() => {
    const all = [
      ...(pollutant !== 'pm10' ? pm25Series : []),
      ...(pollutant !== 'pm25' ? pm10Series : []),
    ];
    const peak = Math.max(...all, 100);
    return Math.ceil(peak / 50) * 50;
  }, [pm25Series, pm10Series, pollutant]);

  const pm25Points = useMemo(() => getPointCoords(pm25Series, maxChartVal), [pm25Series, maxChartVal]);
  const pm10Points = useMemo(() => getPointCoords(pm10Series, maxChartVal), [pm10Series, maxChartVal]);

  const activeIdx =
    trends.length > 0
      ? hoveredIdx !== null && hoveredIdx < trends.length
        ? hoveredIdx
        : trends.length - 1
      : 0;

  const isDemoDataset = Boolean(
    offlineMode ||
      overview?.demo_readings_count > 0 ||
      selectedHotspot?.is_demo ||
      summary?.includes_demo_data
  );

  const dataModeLabel = offlineMode
    ? 'DEMONSTRATION DATA — SERVERLESS OFFLINE MODE'
    : overview?.data_mode_label || 'DEMONSTRATION DATA — SIMULATED READINGS';

  const ratio =
    selectedHotspot?.latest_pm25 && selectedHotspot?.latest_pm10
      ? (selectedHotspot.latest_pm25 / selectedHotspot.latest_pm10).toFixed(2)
      : '—';

  const latestAnomaly = anomaliesData?.anomalies?.[0] || null;
  const hasDashboardData =
    !initialLoading &&
    selectedHotspot &&
    (offlineMode || (overview && overview.available_readings_count > 0));

  return (
    <section id="air-intelligence" className="section air-section">
      <div className="container">
        <div ref={ref} className={`reveal ${isVisible ? 'is-visible' : ''}`}>
          {/* Header */}
          <div className="air__top-header">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>Our First Product · Primary Focus</span>
              </div>
              <h2 className="section-title">NEXORA Air Intelligence</h2>
              <p className="section-subtitle">
                NEXORA Air Intelligence is a developing environmental software platform designed to
                organise, analyse and interpret air-quality data from different locations—turning
                raw particulate logs into structured clarity.
              </p>
            </div>

            <div className="air__status-panel">
              <span className={`badge ${isDemoDataset ? 'badge--demo' : 'badge--teal'}`}>
                {dataModeLabel}
              </span>
              <p>
                {offlineMode
                  ? 'Running completely without a server using local simulated demonstration readings. Start the FastAPI backend to switch to live API storage.'
                  : overview
                  ? `Connected to NEXORA API (${overview.available_readings_count} stored readings across ${overview.active_monitoring_locations} active locations). Simulated records are tagged is_demo = true.`
                  : 'Checking NEXORA backend status...'}
              </p>
            </div>
          </div>

          {/* Interactive Product Dashboard */}
          <div
            className="air-dashboard"
            role="region"
            aria-label="NEXORA Air Intelligence Interactive Dashboard"
          >
            {/* Top Toolbar */}
            <div className="air-dash__bar">
              <div className="air-dash__title-group">
                <div className="air-dash__window-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <div>
                  <div className="air-dash__platform-name">
                    NEXORA AIR INTELLIGENCE WORKSPACE
                  </div>
                  <div className="air-dash__demo-warning">
                    {dataModeLabel}
                  </div>
                </div>
              </div>

              <div className="air-dash__controls">
                <div className="air-dash__segmented" role="group" aria-label="Select pollutant">
                  <button
                    type="button"
                    className={`air-seg-btn ${pollutant === 'both' ? 'is-active' : ''}`}
                    onClick={() => setPollutant('both')}
                  >
                    PM2.5 + PM10
                  </button>
                  <button
                    type="button"
                    className={`air-seg-btn ${pollutant === 'pm25' ? 'is-active' : ''}`}
                    onClick={() => setPollutant('pm25')}
                  >
                    PM2.5
                  </button>
                  <button
                    type="button"
                    className={`air-seg-btn ${pollutant === 'pm10' ? 'is-active' : ''}`}
                    onClick={() => setPollutant('pm10')}
                  >
                    PM10
                  </button>
                </div>

                <div className="air-dash__segmented" role="group" aria-label="Select time granularity">
                  <button
                    type="button"
                    className={`air-seg-btn ${granularity === 'hourly' ? 'is-active' : ''}`}
                    onClick={() => setGranularity('hourly')}
                  >
                    {offlineMode ? '24h Cycle' : 'Hourly View'}
                  </button>
                  <button
                    type="button"
                    className={`air-seg-btn ${granularity === 'daily' ? 'is-active' : ''}`}
                    onClick={() => setGranularity('daily')}
                  >
                    {offlineMode ? '7-Day Trend' : 'Daily Trend'}
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setShowReportPreview((v) => !v)}
                  disabled={!summary || summary.records_analyzed === 0}
                >
                  <FileText size={15} aria-hidden="true" />
                  <span>{showReportPreview ? 'Hide Summary' : 'Preview Analysis'}</span>
                </button>
              </div>
            </div>

            {/* Honest Offline Mode Banner when running without a server */}
            {!initialLoading && offlineMode && (
              <div className="air-offline-banner" role="status">
                <div className="air-offline-banner__info">
                  <WifiOff size={16} className="air-violet" aria-hidden="true" />
                  <span>
                    <strong>Serverless Offline Preview:</strong> Backend API ({API_BASE_URL}) is not
                    running, so the dashboard is displaying local <strong>DEMONSTRATION DATA</strong>.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={loadBaseData}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Check Live API</span>
                </button>
              </div>
            )}

            {/* Loading State */}
            {initialLoading && (
              <div className="air-state-box" role="status" aria-live="polite">
                <Loader2 size={28} className="spin air-teal" aria-hidden="true" />
                <h3>Loading NEXORA Air Intelligence...</h3>
                <p>Checking backend API availability and loading environmental telemetry.</p>
              </div>
            )}

            {/* Empty Database State (when backend IS running but has 0 readings) */}
            {!initialLoading && !offlineMode && overview && overview.available_readings_count === 0 && (
              <div className="air-state-box" role="status">
                <Database size={30} className="air-teal" aria-hidden="true" />
                <span className="badge badge--neutral">Empty Dataset</span>
                <h3>No Air-Quality Readings Available</h3>
                <p>
                  The backend is connected ({overview.active_monitoring_locations} active
                  locations), but no environmental readings are currently stored. Run{' '}
                  <code>python -m app.scripts.seed_demo_data</code> or ingest verified readings via
                  the admin API.
                </p>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={loadBaseData}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  <span>Refresh Status</span>
                </button>
              </div>
            )}

            {/* Active Dashboard (Connected to Backend OR Serverless Offline Demo Mode) */}
            {hasDashboardData && (
              <>
                {showReportPreview && summary && (
                  <div className="air-report-drawer" role="region" aria-label="Analytical summary preview">
                    <div className="air-report-drawer__head">
                      <div>
                        <span className={`badge ${summary.includes_demo_data ? 'badge--demo' : 'badge--teal'}`}>
                          {summary.data_label}
                        </span>
                        <h4>
                          Statistical Summary — {selectedHotspot.location_name} ({summary.records_analyzed} records)
                        </h4>
                      </div>
                      <button
                        type="button"
                        className="air-report-close"
                        aria-label="Close analytical summary preview"
                        onClick={() => setShowReportPreview(false)}
                      >
                        <X size={18} />
                      </button>
                    </div>
                    <div className="air-report-drawer__grid">
                      <div>
                        <span className="air-report-label">Mean PM2.5</span>
                        <strong>{summary.pm25 ? `${summary.pm25.average} µg/m³` : 'N/A'}</strong>
                      </div>
                      <div>
                        <span className="air-report-label">Mean PM10</span>
                        <strong>{summary.pm10 ? `${summary.pm10.average} µg/m³` : 'N/A'}</strong>
                      </div>
                      <div>
                        <span className="air-report-label">Detected Time Gaps</span>
                        <strong>{summary.missing_data?.detected_time_gap_count ?? 0}</strong>
                      </div>
                      <div>
                        <span className="air-report-label">Statistical Outliers</span>
                        <strong>{anomaliesData?.anomalies_detected ?? 0}</strong>
                      </div>
                    </div>
                    <p className="air-report-drawer__note">
                      {summary.missing_data?.note} {anomaliesData?.disclaimer}
                    </p>
                  </div>
                )}

                <div className="air-kpi-row">
                  <div className="air-kpi-card">
                    <div className="air-kpi-head">
                      <span>
                        Latest PM2.5 {selectedHotspot.is_demo ? '(Simulated)' : '(Verified)'}
                      </span>
                      <Wind size={16} className="air-teal" aria-hidden="true" />
                    </div>
                    <div className="air-kpi-val">
                      {selectedHotspot.latest_pm25 ?? '—'} <small>µg/m³</small>
                    </div>
                    <div className="air-kpi-foot">
                      Mean: {summary?.pm25?.average ?? selectedHotspot.avg_pm25 ?? '—'} µg/m³ ·{' '}
                      {selectedHotspot.location_name}
                    </div>
                  </div>

                  <div className="air-kpi-card">
                    <div className="air-kpi-head">
                      <span>
                        Latest PM10 {selectedHotspot.is_demo ? '(Simulated)' : '(Verified)'}
                      </span>
                      <Layers size={16} className="air-violet" aria-hidden="true" />
                    </div>
                    <div className="air-kpi-val">
                      {selectedHotspot.latest_pm10 ?? '—'} <small>µg/m³</small>
                    </div>
                    <div className="air-kpi-foot">
                      Mean: {summary?.pm10?.average ?? selectedHotspot.avg_pm10 ?? '—'} µg/m³ ·
                      PM2.5/PM10 ratio {ratio}
                    </div>
                  </div>

                  <div className="air-kpi-card">
                    <div className="air-kpi-head">
                      <span>Location Comparison</span>
                      <BarChart3 size={16} className="air-teal" aria-hidden="true" />
                    </div>
                    <div className="air-kpi-val">
                      {selectedComparison?.delta_vs_lowest_pm25_pct != null
                        ? `+${selectedComparison.delta_vs_lowest_pm25_pct}%`
                        : '0%'}{' '}
                      <small>vs lowest avg</small>
                    </div>
                    <div className="air-kpi-foot">
                      {selectedHotspot.sample_count} samples · Source:{' '}
                      {selectedHotspot.data_source || 'Unspecified'}
                    </div>
                  </div>

                  <div className="air-kpi-card">
                    <div className="air-kpi-head">
                      <span>Unusual-Reading Detection</span>
                      <AlertTriangle
                        size={16}
                        className={selectedHotspot.unusual_reading_count > 0 ? 'air-violet' : 'air-teal'}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="air-kpi-val air-kpi-val--sm">
                      {selectedHotspot.status_label}
                    </div>
                    <div className="air-kpi-foot">
                      {latestAnomaly
                        ? latestAnomaly.reason
                        : 'No statistical outliers flagged (|Modified Z| < 2.5)'}
                    </div>
                  </div>
                </div>

                <div className="air-main-grid">
                  <div className="air-panel">
                    <div className="air-panel__head">
                      <div>
                        <h3>
                          Pollution Trend &amp; Time-Based Analysis{' '}
                          {detailLoading && <Loader2 size={14} className="spin air-teal inline-spin" />}
                        </h3>
                        <p className="air-panel__sub">
                          {selectedHotspot.location_name} ·{' '}
                          {granularity === 'hourly' ? 'Hourly / 24h View' : 'Daily / 7-Day Trend'} (
                          {selectedHotspot.is_demo ? 'DEMONSTRATION DATA' : 'VERIFIED'})
                        </p>
                      </div>
                      <div className="air-legend" aria-label="Chart legend">
                        {pollutant !== 'pm10' && (
                          <span className="air-legend-item">
                            <i className="dot dot--teal" /> PM2.5 (µg/m³)
                          </span>
                        )}
                        {pollutant !== 'pm25' && (
                          <span className="air-legend-item">
                            <i className="dot dot--violet" /> PM10 (µg/m³)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="air-chart-wrap">
                      {trends.length > 0 ? (
                        <svg
                          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                          className="air-chart-svg"
                          role="img"
                          aria-label={`Pollution trend graph for ${selectedHotspot.location_name}`}
                        >
                          {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                            const y = PAD_TOP + (CHART_HEIGHT - PAD_TOP - PAD_BOTTOM) * (1 - step);
                            const label = Math.round(maxChartVal * step);
                            return (
                              <g key={step}>
                                <line
                                  x1={PAD_LEFT}
                                  y1={y}
                                  x2={CHART_WIDTH - PAD_RIGHT}
                                  y2={y}
                                  stroke="rgba(139, 155, 176, 0.14)"
                                  strokeDasharray="3 4"
                                />
                                <text
                                  x={PAD_LEFT - 8}
                                  y={y + 3}
                                  textAnchor="end"
                                  fill="#8B9BB0"
                                  fontSize="10"
                                  fontFamily="monospace"
                                >
                                  {label}
                                </text>
                              </g>
                            );
                          })}

                          {pollutant !== 'pm25' && (
                            <path
                              d={buildLinePath(pm10Series, maxChartVal)}
                              fill="none"
                              stroke="#A78BFA"
                              strokeWidth="2.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          )}

                          {pollutant !== 'pm10' && (
                            <path
                              d={buildLinePath(pm25Series, maxChartVal)}
                              fill="none"
                              stroke="#55E6C1"
                              strokeWidth="2.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          )}

                          {trends.map((pt, i) => {
                            const x = pm25Points[i]?.x ?? PAD_LEFT;
                            const isSelected = activeIdx === i;
                            const showLabel =
                              trends.length <= 8 || i % 2 === 0 || i === trends.length - 1;
                            return (
                              <g key={pt.period}>
                                {isSelected && (
                                  <line
                                    x1={x}
                                    y1={PAD_TOP}
                                    x2={x}
                                    y2={CHART_HEIGHT - PAD_BOTTOM}
                                    stroke="rgba(255,255,255,0.18)"
                                  />
                                )}

                                {pollutant !== 'pm10' && pm25Points[i] && (
                                  <circle
                                    cx={pm25Points[i].x}
                                    cy={pm25Points[i].y}
                                    r={isSelected ? 5 : 3.2}
                                    fill="#55E6C1"
                                    stroke="#101827"
                                    strokeWidth="1.5"
                                  />
                                )}

                                {pollutant !== 'pm25' && pm10Points[i] && (
                                  <circle
                                    cx={pm10Points[i].x}
                                    cy={pm10Points[i].y}
                                    r={isSelected ? 5 : 3.2}
                                    fill="#A78BFA"
                                    stroke="#101827"
                                    strokeWidth="1.5"
                                  />
                                )}

                                {showLabel && (
                                  <text
                                    x={x}
                                    y={CHART_HEIGHT - 10}
                                    textAnchor="middle"
                                    fill={isSelected ? '#FFFFFF' : '#8B9BB0'}
                                    fontSize="9.5"
                                    fontFamily="monospace"
                                  >
                                    {tickLabels[i]}
                                  </text>
                                )}

                                <rect
                                  x={x - 22}
                                  y={PAD_TOP}
                                  width="44"
                                  height={CHART_HEIGHT - PAD_TOP}
                                  fill="transparent"
                                  style={{ cursor: 'pointer' }}
                                  onMouseEnter={() => setHoveredIdx(i)}
                                  onMouseLeave={() => setHoveredIdx(null)}
                                  onClick={() => setHoveredIdx(i)}
                                />
                              </g>
                            );
                          })}
                        </svg>
                      ) : (
                        <div className="air-chart-empty">
                          No trend points available for this monitoring location.
                        </div>
                      )}
                    </div>

                    {trends[activeIdx] && (
                      <div className="air-chart-readout">
                        <span className="air-readout-time">
                          <Clock size={13} aria-hidden="true" />
                          Period: <strong>{trends[activeIdx].period}</strong>
                        </span>
                        <span>
                          PM2.5 avg:{' '}
                          <strong className="air-teal">
                            {trends[activeIdx].pm25_avg ?? '—'} µg/m³
                          </strong>
                        </span>
                        <span>
                          PM10 avg:{' '}
                          <strong className="air-violet">
                            {trends[activeIdx].pm10_avg ?? '—'} µg/m³
                          </strong>
                        </span>
                        <span>
                          Samples: <strong>{trends[activeIdx].sample_count}</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="air-panel">
                    <div className="air-panel__head">
                      <div>
                        <h3>Hotspot Spatial Visualisation</h3>
                        <p className="air-panel__sub">
                          Schematic corridor view · Click a node to inspect
                        </p>
                      </div>
                      <span className={`badge ${selectedHotspot.is_demo ? 'badge--demo' : 'badge--teal'}`}>
                        {selectedHotspot.is_demo ? 'Simulated Nodes' : 'Active Nodes'}
                      </span>
                    </div>

                    <div
                      className="air-hotspot-map"
                      role="group"
                      aria-label="Monitoring locations hotspot map"
                    >
                      <svg viewBox="0 0 320 220" className="air-hotspot-grid" aria-hidden="true">
                        <defs>
                          <radialGradient id="plumeHigh">
                            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.45" />
                            <stop offset="100%" stopColor="#A78BFA" stopOpacity="0" />
                          </radialGradient>
                          <radialGradient id="plumeMed">
                            <stop offset="0%" stopColor="#55E6C1" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#55E6C1" stopOpacity="0" />
                          </radialGradient>
                        </defs>

                        {[40, 80, 120, 160, 200, 240, 280].map((x) => (
                          <line
                            key={`vx-${x}`}
                            x1={x}
                            y1="0"
                            x2={x}
                            y2="220"
                            stroke="rgba(139,155,176,0.08)"
                          />
                        ))}
                        {[40, 80, 120, 160, 200].map((y) => (
                          <line
                            key={`hy-${y}`}
                            x1="0"
                            y1={y}
                            x2="320"
                            y2={y}
                            stroke="rgba(139,155,176,0.08)"
                          />
                        ))}

                        <path
                          d="M15 90 Q120 72 305 56"
                          fill="none"
                          stroke="rgba(139, 155, 176, 0.25)"
                          strokeWidth="5"
                        />
                        <path
                          d="M150 12 Q185 110 265 205"
                          fill="none"
                          stroke="rgba(139, 155, 176, 0.2)"
                          strokeWidth="3.5"
                        />

                        {normalizedHotspots.map((loc) => {
                          const cx = (loc.pinX / 100) * 320;
                          const cy = (loc.pinY / 100) * 220;
                          const r = (loc.latest_pm25 ?? 0) > 90 ? 54 : 38;
                          return (
                            <circle
                              key={`plume-${loc.location_id}`}
                              cx={cx}
                              cy={cy}
                              r={r}
                              fill={
                                (loc.latest_pm25 ?? 0) > 90 ? 'url(#plumeHigh)' : 'url(#plumeMed)'
                              }
                            />
                          );
                        })}
                      </svg>

                      {normalizedHotspots.map((loc) => {
                        const isSelected = loc.location_id === selectedLocId;
                        return (
                          <button
                            key={loc.location_id}
                            type="button"
                            className={`air-map-pin ${isSelected ? 'is-selected' : ''} ${
                              loc.unusual_reading_count > 0 ? 'is-alert' : ''
                            }`}
                            style={{ left: `${loc.pinX}%`, top: `${loc.pinY}%` }}
                            onClick={() => setSelectedLocId(loc.location_id)}
                            aria-pressed={isSelected}
                          >
                            <MapPin size={14} aria-hidden="true" />
                            <span className="air-map-pin__label">
                              {loc.location_name.split(' ').slice(-2).join(' ')} ·{' '}
                              {loc.latest_pm25 ?? '—'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="air-insight-box">
                      <div className="air-insight-head">
                        <Sparkles size={15} className="air-teal" aria-hidden="true" />
                        <span>Statistical Insight · {selectedHotspot.location_name}</span>
                      </div>
                      <p>
                        {selectedHotspot.city}, {selectedHotspot.state}. Latest PM2.5:{' '}
                        <strong>{selectedHotspot.latest_pm25 ?? '—'} µg/m³</strong>; PM10:{' '}
                        <strong>{selectedHotspot.latest_pm10 ?? '—'} µg/m³</strong>.{' '}
                        {latestAnomaly
                          ? latestAnomaly.reason
                          : 'No statistical outliers detected in the selected window.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="air-locations-strip">
                  <div className="air-locations-head">
                    <h3>Multi-Location Comparison ({dataModeLabel})</h3>
                    <span>Select any monitoring location to update graphs and diagnostics</span>
                  </div>

                  <div className="air-locations-grid">
                    {normalizedHotspots.map((loc) => {
                      const isSelected = loc.location_id === selectedLocId;
                      return (
                        <button
                          key={loc.location_id}
                          type="button"
                          className={`air-loc-btn ${isSelected ? 'is-selected' : ''}`}
                          onClick={() => setSelectedLocId(loc.location_id)}
                        >
                          <div className="air-loc-btn__top">
                            <strong>{loc.location_name}</strong>
                            <span
                              className={`air-loc-status ${
                                loc.unusual_reading_count > 0 ? 'air-loc-status--alert' : ''
                              }`}
                            >
                              {loc.status_label}
                            </span>
                          </div>
                          <span className="air-loc-zone">
                            {loc.city}, {loc.state} · {loc.is_demo ? 'Simulated' : 'Verified'}
                          </span>
                          <div className="air-loc-metrics">
                            <span>PM2.5: {loc.latest_pm25 ?? '—'}</span>
                            <span>PM10: {loc.latest_pm10 ?? '—'}</span>
                            <span>n={loc.sample_count}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Core Proposed Features Grid */}
          <div className="air-features-block">
            <div className="air-features-head">
              <Activity size={18} className="air-teal" aria-hidden="true" />
              <h3>Core Proposed Platform Capabilities</h3>
            </div>
            <div className="air-features-grid">
              {AIR_CORE_FEATURES.map((feat, idx) => (
                <article key={feat.title} className="card air-feature-card">
                  <span className="air-feature-idx">0{idx + 1}</span>
                  <h4>{feat.title}</h4>
                  <p>{feat.description}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
