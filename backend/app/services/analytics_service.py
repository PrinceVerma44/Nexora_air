"""Transparent statistical environmental analytics engine powered by Pandas & NumPy."""

from datetime import datetime
from typing import List, Optional, Tuple
import numpy as np
import pandas as pd
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.air_quality import AirQualityReading
from app.models.location import MonitoringLocation
from app.schemas.analytics import (
    AnalyticsAnomaliesResponse,
    AnalyticsCompareResponse,
    AnalyticsHotspotsResponse,
    AnalyticsSummaryResponse,
    AnalyticsTrendsResponse,
    AnomalyRecord,
    HotspotItem,
    LocationComparisonItem,
    MetricStats,
    MissingDataSummary,
    TrendPoint,
)


ANOMALY_METHODOLOGY = (
    "Modified Z-score computed per monitoring location using sample median and Median Absolute "
    "Deviation (MAD): M_i = 0.6745 * (x_i - median) / MAD, with fallback to sample standard "
    "deviation when MAD = 0. Readings with |score| >= 2.5 are flagged as statistical outliers."
)

ANOMALY_DISCLAIMER = (
    "Statistical outlier flags identify values that deviate substantially from historical "
    "sample patterns. They do NOT confirm real-world pollution events or hardware faults "
    "without independent sensor validation."
)


def _data_label(has_demo: bool, has_real: bool) -> str:
    if has_demo and not has_real:
        return "DEMONSTRATION DATA — SIMULATED READINGS"
    if has_demo and has_real:
        return "MIXED DATASET (CONTAINS DEMONSTRATION & VERIFIED RECORDS)"
    if has_real:
        return "VERIFIED ENVIRONMENTAL DATA"
    return "NO DATA AVAILABLE"


def _load_readings_dataframe(
    db: Session,
    location_id: Optional[int] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    include_demo: bool = True,
) -> Tuple[pd.DataFrame, Optional[str]]:
    stmt = select(AirQualityReading).options(joinedload(AirQualityReading.location))
    location_name = None

    if location_id is not None:
        loc = db.get(MonitoringLocation, location_id)
        if loc is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Monitoring location {location_id} was not found.",
            )
        location_name = loc.location_name
        stmt = stmt.where(AirQualityReading.location_id == location_id)

    if date_from is not None:
        stmt = stmt.where(AirQualityReading.recorded_at >= date_from)
    if date_to is not None:
        stmt = stmt.where(AirQualityReading.recorded_at <= date_to)
    if not include_demo:
        stmt = stmt.where(AirQualityReading.is_demo.is_(False))

    rows = list(db.scalars(stmt.order_by(AirQualityReading.recorded_at.asc())).all())
    if not rows:
        return pd.DataFrame(), location_name

    records = [
        {
            "reading_id": r.id,
            "location_id": r.location_id,
            "location_name": r.location.location_name if r.location else f"Location {r.location_id}",
            "city": r.location.city if r.location else "",
            "state": r.location.state if r.location else "",
            "pm25": float(r.pm25) if r.pm25 is not None else np.nan,
            "pm10": float(r.pm10) if r.pm10 is not None else np.nan,
            "temperature": float(r.temperature) if r.temperature is not None else np.nan,
            "humidity": float(r.humidity) if r.humidity is not None else np.nan,
            "recorded_at": pd.Timestamp(r.recorded_at).tz_convert("UTC")
            if pd.Timestamp(r.recorded_at).tzinfo
            else pd.Timestamp(r.recorded_at, tz="UTC"),
            "data_source": r.data_source,
            "is_demo": bool(r.is_demo),
        }
        for r in rows
    ]
    df = pd.DataFrame(records)
    return df, location_name


def _compute_metric_stats(series: pd.Series) -> Optional[MetricStats]:
    clean = series.dropna()
    if clean.empty:
        return None
    arr = clean.to_numpy(dtype=float)
    std_val = float(np.std(arr, ddof=1)) if len(arr) > 1 else 0.0
    return MetricStats(
        average=round(float(np.mean(arr)), 2),
        min=round(float(np.min(arr)), 2),
        max=round(float(np.max(arr)), 2),
        median=round(float(np.median(arr)), 2),
        std_dev=round(std_val, 2),
        valid_count=int(len(arr)),
    )


def _detect_missing_and_gaps(df: pd.DataFrame) -> MissingDataSummary:
    if df.empty:
        return MissingDataSummary(
            total_records=0,
            missing_pm25_count=0,
            missing_pm10_count=0,
            missing_temperature_count=0,
            missing_humidity_count=0,
            detected_time_gap_count=0,
            expected_interval_hours=None,
            note="No readings available for missing-data inspection.",
        )

    missing_pm25 = int(df["pm25"].isna().sum())
    missing_pm10 = int(df["pm10"].isna().sum())
    missing_temp = int(df["temperature"].isna().sum())
    missing_hum = int(df["humidity"].isna().sum())

    gap_count = 0
    expected_hours: Optional[float] = None

    for _, group in df.groupby("location_id"):
        times = group["recorded_at"].sort_values().drop_duplicates()
        if len(times) >= 3:
            diffs_hours = times.diff().dropna().dt.total_seconds() / 3600.0
            positive_diffs = diffs_hours[diffs_hours > 0]
            if not positive_diffs.empty:
                median_interval = float(np.median(positive_diffs.to_numpy()))
                if expected_hours is None:
                    expected_hours = round(median_interval, 2)
                if median_interval > 0:
                    # Any interval strictly > 1.5x median interval indicates missed sampling cycles
                    gap_count += int((positive_diffs > (median_interval * 1.5)).sum())

    note = (
        "Missing fields are preserved as null/NaN and excluded from averages rather than "
        "silently replaced with zero."
    )
    return MissingDataSummary(
        total_records=int(len(df)),
        missing_pm25_count=missing_pm25,
        missing_pm10_count=missing_pm10,
        missing_temperature_count=missing_temp,
        missing_humidity_count=missing_hum,
        detected_time_gap_count=gap_count,
        expected_interval_hours=expected_hours,
        note=note,
    )


def compute_summary(
    db: Session,
    location_id: Optional[int] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    include_demo: bool = True,
) -> AnalyticsSummaryResponse:
    df, location_name = _load_readings_dataframe(
        db, location_id=location_id, date_from=date_from, date_to=date_to, include_demo=include_demo
    )

    if df.empty:
        return AnalyticsSummaryResponse(
            location_id=location_id,
            location_name=location_name,
            date_from=date_from,
            date_to=date_to,
            records_analyzed=0,
            includes_demo_data=False,
            includes_real_data=False,
            data_label=_data_label(False, False),
            pm25=None,
            pm10=None,
            missing_data=_detect_missing_and_gaps(df),
        )

    has_demo = bool(df["is_demo"].any())
    has_real = bool((~df["is_demo"]).any())

    return AnalyticsSummaryResponse(
        location_id=location_id,
        location_name=location_name,
        date_from=date_from,
        date_to=date_to,
        records_analyzed=int(len(df)),
        includes_demo_data=has_demo,
        includes_real_data=has_real,
        data_label=_data_label(has_demo, has_real),
        pm25=_compute_metric_stats(df["pm25"]),
        pm10=_compute_metric_stats(df["pm10"]),
        missing_data=_detect_missing_and_gaps(df),
    )


def compute_trends(
    db: Session,
    granularity: str = "daily",
    location_id: Optional[int] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    include_demo: bool = True,
) -> AnalyticsTrendsResponse:
    df, location_name = _load_readings_dataframe(
        db, location_id=location_id, date_from=date_from, date_to=date_to, include_demo=include_demo
    )

    if df.empty:
        return AnalyticsTrendsResponse(
            granularity=granularity,
            location_id=location_id,
            location_name=location_name,
            includes_demo_data=False,
            data_label=_data_label(False, False),
            points=[],
        )

    has_demo = bool(df["is_demo"].any())
    has_real = bool((~df["is_demo"]).any())

    ts = df["recorded_at"].dt.tz_convert(None)
    if granularity == "hourly":
        df["period_key"] = ts.dt.strftime("%Y-%m-%d %H:00")
    elif granularity == "weekly":
        df["period_key"] = ts.dt.to_period("W").apply(lambda p: str(p.start_time.date()))
    elif granularity == "monthly":
        df["period_key"] = ts.dt.strftime("%Y-%m")
    else:
        granularity = "daily"
        df["period_key"] = ts.dt.strftime("%Y-%m-%d")

    points: List[TrendPoint] = []
    for period_key, group in df.groupby("period_key", sort=True):
        pm25_clean = group["pm25"].dropna()
        pm10_clean = group["pm10"].dropna()
        points.append(
            TrendPoint(
                period=str(period_key),
                pm25_avg=round(float(pm25_clean.mean()), 2) if not pm25_clean.empty else None,
                pm10_avg=round(float(pm10_clean.mean()), 2) if not pm10_clean.empty else None,
                pm25_min=round(float(pm25_clean.min()), 2) if not pm25_clean.empty else None,
                pm25_max=round(float(pm25_clean.max()), 2) if not pm25_clean.empty else None,
                sample_count=int(len(group)),
                is_demo=bool(group["is_demo"].any()),
            )
        )

    return AnalyticsTrendsResponse(
        granularity=granularity,
        location_id=location_id,
        location_name=location_name,
        includes_demo_data=has_demo,
        data_label=_data_label(has_demo, has_real),
        points=points,
    )


def compute_location_comparison(
    db: Session,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    include_demo: bool = True,
) -> AnalyticsCompareResponse:
    df, _ = _load_readings_dataframe(
        db, date_from=date_from, date_to=date_to, include_demo=include_demo
    )
    if df.empty:
        return AnalyticsCompareResponse(
            location_count=0,
            includes_demo_data=False,
            data_label=_data_label(False, False),
            locations=[],
        )

    has_demo = bool(df["is_demo"].any())
    has_real = bool((~df["is_demo"]).any())

    grouped_items: List[LocationComparisonItem] = []
    for loc_id, group in df.groupby("location_id", sort=True):
        pm25_clean = group["pm25"].dropna()
        pm10_clean = group["pm10"].dropna()
        grouped_items.append(
            LocationComparisonItem(
                location_id=int(loc_id),
                location_name=str(group["location_name"].iloc[0]),
                city=str(group["city"].iloc[0]),
                state=str(group["state"].iloc[0]),
                sample_count=int(len(group)),
                pm25_avg=round(float(pm25_clean.mean()), 2) if not pm25_clean.empty else None,
                pm10_avg=round(float(pm10_clean.mean()), 2) if not pm10_clean.empty else None,
                pm25_min=round(float(pm25_clean.min()), 2) if not pm25_clean.empty else None,
                pm25_max=round(float(pm25_clean.max()), 2) if not pm25_clean.empty else None,
                latest_recorded_at=group["recorded_at"].max().to_pydatetime(),
                delta_vs_lowest_pm25_pct=None,
                is_demo=bool(group["is_demo"].any()),
            )
        )

    valid_avgs = [item.pm25_avg for item in grouped_items if item.pm25_avg is not None and item.pm25_avg > 0]
    if valid_avgs:
        lowest = min(valid_avgs)
        for item in grouped_items:
            if item.pm25_avg is not None:
                item.delta_vs_lowest_pm25_pct = round(((item.pm25_avg - lowest) / lowest) * 100.0, 1)

    return AnalyticsCompareResponse(
        location_count=len(grouped_items),
        includes_demo_data=has_demo,
        data_label=_data_label(has_demo, has_real),
        locations=grouped_items,
    )


def _flag_anomalies_in_group(group: pd.DataFrame, threshold: float = 2.5) -> List[AnomalyRecord]:
    flagged: List[AnomalyRecord] = []
    if len(group) < 4:
        return flagged

    for metric in ("pm25", "pm10"):
        valid = group.dropna(subset=[metric])
        if len(valid) < 4:
            continue
        values = valid[metric].to_numpy(dtype=float)
        median = float(np.median(values))
        mad = float(np.median(np.abs(values - median)))

        if mad > 0:
            scores = 0.6745 * (values - median) / mad
        else:
            std = float(np.std(values, ddof=1))
            if std == 0:
                continue
            scores = (values - float(np.mean(values))) / std

        for idx, (_, row) in enumerate(valid.iterrows()):
            score = float(scores[idx])
            if abs(score) >= threshold:
                direction = "above" if score > 0 else "below"
                flagged.append(
                    AnomalyRecord(
                        reading_id=int(row["reading_id"]),
                        location_id=int(row["location_id"]),
                        location_name=str(row["location_name"]),
                        recorded_at=row["recorded_at"].to_pydatetime(),
                        metric=metric.upper(),
                        value=round(float(row[metric]), 2),
                        rolling_median=round(median, 2),
                        modified_z_score=round(score, 2),
                        reason=(
                            f"{metric.upper()} reading ({row[metric]:.1f} µg/m³) is statistically "
                            f"{direction} location median ({median:.1f} µg/m³) with score {score:.2f}"
                        ),
                        is_demo=bool(row["is_demo"]),
                    )
                )
    return flagged


def compute_anomalies(
    db: Session,
    location_id: Optional[int] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    threshold: float = 2.5,
    include_demo: bool = True,
) -> AnalyticsAnomaliesResponse:
    df, _ = _load_readings_dataframe(
        db, location_id=location_id, date_from=date_from, date_to=date_to, include_demo=include_demo
    )
    if df.empty:
        return AnalyticsAnomaliesResponse(
            methodology=ANOMALY_METHODOLOGY,
            disclaimer=ANOMALY_DISCLAIMER,
            records_evaluated=0,
            anomalies_detected=0,
            includes_demo_data=False,
            data_label=_data_label(False, False),
            anomalies=[],
        )

    has_demo = bool(df["is_demo"].any())
    has_real = bool((~df["is_demo"]).any())

    all_anomalies: List[AnomalyRecord] = []
    for _, group in df.groupby("location_id"):
        all_anomalies.extend(_flag_anomalies_in_group(group, threshold=threshold))

    all_anomalies.sort(key=lambda a: a.recorded_at, reverse=True)

    return AnalyticsAnomaliesResponse(
        methodology=ANOMALY_METHODOLOGY,
        disclaimer=ANOMALY_DISCLAIMER,
        records_evaluated=int(len(df)),
        anomalies_detected=len(all_anomalies),
        includes_demo_data=has_demo,
        data_label=_data_label(has_demo, has_real),
        anomalies=all_anomalies,
    )


def compute_hotspots(
    db: Session,
    include_demo: bool = True,
) -> AnalyticsHotspotsResponse:
    locations = list(
        db.scalars(
            select(MonitoringLocation)
            .where(MonitoringLocation.is_active.is_(True))
            .order_by(MonitoringLocation.id.asc())
        ).all()
    )
    df, _ = _load_readings_dataframe(db, include_demo=include_demo)

    has_demo = bool(df["is_demo"].any()) if not df.empty else False
    has_real = bool((~df["is_demo"]).any()) if not df.empty else False

    hotspots: List[HotspotItem] = []
    for loc in locations:
        loc_df = df[df["location_id"] == loc.id] if not df.empty else pd.DataFrame()
        if loc_df.empty:
            hotspots.append(
                HotspotItem(
                    location_id=loc.id,
                    location_name=loc.location_name,
                    city=loc.city,
                    state=loc.state,
                    latitude=loc.latitude,
                    longitude=loc.longitude,
                    description=loc.description,
                    latest_pm25=None,
                    latest_pm10=None,
                    avg_pm25=None,
                    avg_pm10=None,
                    latest_recorded_at=None,
                    sample_count=0,
                    unusual_reading_count=0,
                    status_label="No Readings",
                    is_demo=False,
                    data_source=None,
                )
            )
            continue

        loc_sorted = loc_df.sort_values("recorded_at")
        latest_row = loc_sorted.iloc[-1]
        anomalies = _flag_anomalies_in_group(loc_sorted)
        latest_pm25 = float(latest_row["pm25"])
        latest_pm10 = float(latest_row["pm10"])

        if anomalies and any(a.recorded_at == latest_row["recorded_at"].to_pydatetime() for a in anomalies):
            status_label = "Statistical Spike"
        elif latest_pm25 >= 90:
            status_label = "Elevated Concentration"
        elif latest_pm25 >= 60:
            status_label = "Moderate-High"
        else:
            status_label = "Within Sample Baseline"

        hotspots.append(
            HotspotItem(
                location_id=loc.id,
                location_name=loc.location_name,
                city=loc.city,
                state=loc.state,
                latitude=loc.latitude,
                longitude=loc.longitude,
                description=loc.description,
                latest_pm25=round(latest_pm25, 2),
                latest_pm10=round(latest_pm10, 2),
                avg_pm25=round(float(loc_sorted["pm25"].mean()), 2),
                avg_pm10=round(float(loc_sorted["pm10"].mean()), 2),
                latest_recorded_at=latest_row["recorded_at"].to_pydatetime(),
                sample_count=int(len(loc_sorted)),
                unusual_reading_count=len(anomalies),
                status_label=status_label,
                is_demo=bool(loc_sorted["is_demo"].any()),
                data_source=str(latest_row["data_source"]),
            )
        )

    return AnalyticsHotspotsResponse(
        includes_demo_data=has_demo,
        data_label=_data_label(has_demo, has_real),
        hotspots=hotspots,
    )
