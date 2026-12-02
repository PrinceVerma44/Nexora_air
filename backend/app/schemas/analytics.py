"""Pydantic schemas for Pandas/NumPy environmental analytics endpoints."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class MetricStats(BaseModel):
    average: Optional[float]
    min: Optional[float]
    max: Optional[float]
    median: Optional[float]
    std_dev: Optional[float]
    valid_count: int
    units: str = "µg/m³"


class MissingDataSummary(BaseModel):
    total_records: int
    missing_pm25_count: int
    missing_pm10_count: int
    missing_temperature_count: int
    missing_humidity_count: int
    detected_time_gap_count: int
    expected_interval_hours: Optional[float]
    note: str


class AnalyticsSummaryResponse(BaseModel):
    location_id: Optional[int]
    location_name: Optional[str]
    date_from: Optional[datetime]
    date_to: Optional[datetime]
    records_analyzed: int
    includes_demo_data: bool
    includes_real_data: bool
    data_label: str
    pm25: Optional[MetricStats]
    pm10: Optional[MetricStats]
    missing_data: MissingDataSummary


class TrendPoint(BaseModel):
    period: str
    pm25_avg: Optional[float]
    pm10_avg: Optional[float]
    pm25_min: Optional[float]
    pm25_max: Optional[float]
    sample_count: int
    is_demo: bool
    units: str = "µg/m³"


class AnalyticsTrendsResponse(BaseModel):
    granularity: str
    location_id: Optional[int]
    location_name: Optional[str]
    includes_demo_data: bool
    data_label: str
    points: List[TrendPoint]


class LocationComparisonItem(BaseModel):
    location_id: int
    location_name: str
    city: str
    state: str
    sample_count: int
    pm25_avg: Optional[float]
    pm10_avg: Optional[float]
    pm25_min: Optional[float]
    pm25_max: Optional[float]
    latest_recorded_at: Optional[datetime]
    delta_vs_lowest_pm25_pct: Optional[float]
    is_demo: bool
    units: str = "µg/m³"


class AnalyticsCompareResponse(BaseModel):
    location_count: int
    includes_demo_data: bool
    data_label: str
    locations: List[LocationComparisonItem]


class AnomalyRecord(BaseModel):
    reading_id: int
    location_id: int
    location_name: str
    recorded_at: datetime
    metric: str
    value: float
    rolling_median: Optional[float]
    modified_z_score: float
    reason: str
    is_demo: bool
    units: str = "µg/m³"


class AnalyticsAnomaliesResponse(BaseModel):
    methodology: str
    disclaimer: str
    records_evaluated: int
    anomalies_detected: int
    includes_demo_data: bool
    data_label: str
    anomalies: List[AnomalyRecord]


class HotspotItem(BaseModel):
    location_id: int
    location_name: str
    city: str
    state: str
    latitude: float
    longitude: float
    description: Optional[str]
    latest_pm25: Optional[float]
    latest_pm10: Optional[float]
    avg_pm25: Optional[float]
    avg_pm10: Optional[float]
    latest_recorded_at: Optional[datetime]
    sample_count: int
    unusual_reading_count: int
    status_label: str
    is_demo: bool
    data_source: Optional[str]
    units: str = "µg/m³"


class AnalyticsHotspotsResponse(BaseModel):
    includes_demo_data: bool
    data_label: str
    hotspots: List[HotspotItem]
