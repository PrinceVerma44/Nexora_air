"""Initial NEXORA database schema.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-02
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=32), nullable=False, server_default="analyst"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_id", "users", ["id"])
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "contact_submissions",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("organisation", sa.String(length=180), nullable=True),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="new"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_contact_submissions_id", "contact_submissions", ["id"])
    op.create_index("ix_contact_submissions_email", "contact_submissions", ["email"])
    op.create_index("ix_contact_submissions_status", "contact_submissions", ["status"])

    op.create_table(
        "monitoring_locations",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("location_name", sa.String(length=160), nullable=False),
        sa.Column("city", sa.String(length=100), nullable=False),
        sa.Column("state", sa.String(length=100), nullable=False),
        sa.Column("country", sa.String(length=100), nullable=False, server_default="India"),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_monitoring_locations_id", "monitoring_locations", ["id"])
    op.create_index(
        "ix_monitoring_locations_location_name",
        "monitoring_locations",
        ["location_name"],
        unique=True,
    )
    op.create_index("ix_monitoring_locations_is_active", "monitoring_locations", ["is_active"])

    op.create_table(
        "air_quality_readings",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column(
            "location_id",
            sa.Integer(),
            sa.ForeignKey("monitoring_locations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("pm25", sa.Float(), nullable=False),
        sa.Column("pm10", sa.Float(), nullable=False),
        sa.Column("temperature", sa.Float(), nullable=True),
        sa.Column("humidity", sa.Float(), nullable=True),
        sa.Column("recorded_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("data_source", sa.String(length=160), nullable=False),
        sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("pm25 >= 0", name="ck_air_readings_pm25_non_negative"),
        sa.CheckConstraint("pm10 >= 0", name="ck_air_readings_pm10_non_negative"),
        sa.CheckConstraint(
            "humidity IS NULL OR (humidity >= 0 AND humidity <= 100)",
            name="ck_air_readings_humidity_range",
        ),
    )
    op.create_index("ix_air_quality_readings_id", "air_quality_readings", ["id"])
    op.create_index("ix_air_quality_readings_location_id", "air_quality_readings", ["location_id"])
    op.create_index("ix_air_quality_readings_recorded_at", "air_quality_readings", ["recorded_at"])
    op.create_index("ix_air_quality_readings_is_demo", "air_quality_readings", ["is_demo"])

    op.create_table(
        "reports",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("report_title", sa.String(length=220), nullable=False),
        sa.Column(
            "location_id",
            sa.Integer(),
            sa.ForeignKey("monitoring_locations.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("date_from", sa.DateTime(timezone=True), nullable=False),
        sa.Column("date_to", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "report_type",
            sa.String(length=64),
            nullable=False,
            server_default="air_quality_summary",
        ),
        sa.Column("report_data", sa.JSON(), nullable=False),
        sa.Column(
            "generated_by",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_reports_id", "reports", ["id"])
    op.create_index("ix_reports_location_id", "reports", ["location_id"])
    op.create_index("ix_reports_generated_by", "reports", ["generated_by"])


def downgrade() -> None:
    op.drop_table("reports")
    op.drop_table("air_quality_readings")
    op.drop_table("monitoring_locations")
    op.drop_table("contact_submissions")
    op.drop_table("users")
