"""Environmental report generation (JSON + downloadable PDF via ReportLab)."""

from datetime import datetime, timezone
from io import BytesIO
from typing import List, Optional, Tuple
from fastapi import HTTPException, status
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.air_quality import AirQualityReading
from app.models.report import Report
from app.schemas.report import ReportGenerateRequest
from app.services.analytics_service import (
    ANOMALY_DISCLAIMER,
    compute_anomalies,
    compute_summary,
    compute_trends,
)


def generate_environmental_report(
    db: Session,
    payload: ReportGenerateRequest,
    user_id: int,
) -> Report:
    if payload.date_from >= payload.date_to:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="date_from must be earlier than date_to.",
        )

    summary = compute_summary(
        db,
        location_id=payload.location_id,
        date_from=payload.date_from,
        date_to=payload.date_to,
        include_demo=payload.include_demo,
    )
    trends = compute_trends(
        db,
        granularity="daily",
        location_id=payload.location_id,
        date_from=payload.date_from,
        date_to=payload.date_to,
        include_demo=payload.include_demo,
    )
    anomalies = compute_anomalies(
        db,
        location_id=payload.location_id,
        date_from=payload.date_from,
        date_to=payload.date_to,
        include_demo=payload.include_demo,
    )

    # Distinct data sources present in the window
    src_stmt = select(AirQualityReading.data_source).distinct()
    if payload.location_id is not None:
        src_stmt = src_stmt.where(AirQualityReading.location_id == payload.location_id)
    src_stmt = src_stmt.where(
        AirQualityReading.recorded_at >= payload.date_from,
        AirQualityReading.recorded_at <= payload.date_to,
    )
    if not payload.include_demo:
        src_stmt = src_stmt.where(AirQualityReading.is_demo.is_(False))
    data_sources = [s for s in db.scalars(src_stmt).all() if s]

    demo_warning = None
    if summary.includes_demo_data:
        demo_warning = (
            "DEMONSTRATION DATA WARNING: This report includes simulated demonstration records "
            "(is_demo = true). Do NOT present these figures as verified environmental measurements."
        )

    scope_label = summary.location_name or "All Active Monitoring Locations"
    title = payload.report_title or f"NEXORA Air Quality Report — {scope_label}"

    report_payload = {
        "report_title": title,
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "scope": scope_label,
        "data_label": summary.data_label,
        "demonstration_warning": demo_warning,
        "data_sources": data_sources,
        "records_analyzed": summary.records_analyzed,
        "pm25_analysis": summary.pm25.model_dump() if summary.pm25 else None,
        "pm10_analysis": summary.pm10.model_dump() if summary.pm10 else None,
        "data_availability": summary.missing_data.model_dump(),
        "daily_trends": [pt.model_dump() for pt in trends.points],
        "statistical_anomalies": {
            "count": anomalies.anomalies_detected,
            "disclaimer": ANOMALY_DISCLAIMER,
            "items": [
                {
                    **a.model_dump(),
                    "recorded_at": a.recorded_at.isoformat(),
                }
                for a in anomalies.anomalies[:25]
            ],
        },
    }

    report = Report(
        report_title=title,
        location_id=payload.location_id,
        date_from=payload.date_from,
        date_to=payload.date_to,
        report_type=payload.report_type,
        report_data=report_payload,
        generated_by=user_id,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def list_reports(
    db: Session,
    limit: int = 50,
    offset: int = 0,
) -> Tuple[int, List[Report]]:
    total = db.scalar(select(func.count(Report.id))) or 0
    items = list(
        db.scalars(
            select(Report)
            .order_by(Report.created_at.desc())
            .offset(offset)
            .limit(limit)
        ).all()
    )
    return total, items


def get_report_by_id(db: Session, report_id: int) -> Report:
    report = db.get(Report, report_id)
    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report {report_id} was not found.",
        )
    return report


def render_report_pdf(report: Report) -> bytes:
    """Render a stored environmental report into a clean downloadable PDF."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, title=report.report_title)
    styles = getSampleStyleSheet()
    elements = []

    data = report.report_data or {}

    elements.append(Paragraph("NEXORA — Intelligence for a Living Planet", styles["Heading3"]))
    elements.append(Paragraph(report.report_title, styles["Title"]))
    elements.append(Spacer(1, 8))
    elements.append(
        Paragraph(
            f"<b>Window:</b> {report.date_from.isoformat()} to {report.date_to.isoformat()}",
            styles["Normal"],
        )
    )
    elements.append(
        Paragraph(f"<b>Data Classification:</b> {data.get('data_label', 'N/A')}", styles["Normal"])
    )
    elements.append(
        Paragraph(
            f"<b>Records Analyzed:</b> {data.get('records_analyzed', 0)}",
            styles["Normal"],
        )
    )
    elements.append(Spacer(1, 10))

    if data.get("demonstration_warning"):
        elements.append(Paragraph(f"<b>{data['demonstration_warning']}</b>", styles["Normal"]))
        elements.append(Spacer(1, 10))

    pm25 = data.get("pm25_analysis")
    pm10 = data.get("pm10_analysis")
    table_rows = [["Metric", "Average", "Median", "Min", "Max", "Valid Samples", "Units"]]
    if pm25:
        table_rows.append(
            [
                "PM2.5",
                str(pm25["average"]),
                str(pm25["median"]),
                str(pm25["min"]),
                str(pm25["max"]),
                str(pm25["valid_count"]),
                pm25.get("units", "ug/m3"),
            ]
        )
    if pm10:
        table_rows.append(
            [
                "PM10",
                str(pm10["average"]),
                str(pm10["median"]),
                str(pm10["min"]),
                str(pm10["max"]),
                str(pm10["valid_count"]),
                pm10.get("units", "ug/m3"),
            ]
        )

    if len(table_rows) > 1:
        table = Table(table_rows, repeatRows=1)
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#101827")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                    ("PADDING", (0, 0), (-1, -1), 6),
                ]
            )
        )
        elements.append(table)
        elements.append(Spacer(1, 12))

    avail = data.get("data_availability", {})
    elements.append(Paragraph("Data Availability & Sources", styles["Heading2"]))
    elements.append(
        Paragraph(
            f"Sources: {', '.join(data.get('data_sources') or ['None'])} | "
            f"Time gaps detected: {avail.get('detected_time_gap_count', 0)}",
            styles["Normal"],
        )
    )
    elements.append(Spacer(1, 8))
    elements.append(Paragraph(avail.get("note", ""), styles["Normal"]))

    doc.build(elements)
    return buffer.getvalue()
