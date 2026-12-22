"""Give PostgreSQL every anomaly type the analytics engine writes.

Revision ID: anomaly_enum_labels_2026
Revises: row_level_security_2026
Create Date: 2026-12-22 10:00:00.000000

``CLOSED_ACCOUNT_ACTIVITY`` (2.22.0) and ``FEE_CHARGE`` (2.31.0) were added to
``AnomalyType`` without a revision, on the belief that ``anomaly_type`` is a
VARCHAR. It is one only where these migrations built the table. The ORM binds
the native ``anomalytype`` either way, so both PostgreSQL shapes failed the
anomalies insert and with it the whole analytics refresh:

- a database older than the analytics migration has the native enum with the
  first six labels: ``invalid input value for enum anomalytype`` (22P02);
- a database built by these migrations has no such type at all:
  ``type "anomalytype" does not exist`` (42704).

The first gets the missing labels; the second gets the type and a column that
uses it. ``ADD VALUE IF NOT EXISTS`` is allowed inside a transaction from
PostgreSQL 12 as long as the new label is not used in it, and nothing here does.
SQLite stores the name as text and needs nothing.

The downgrade changes nothing on purpose: PostgreSQL cannot drop an enum label,
and the release before this one already writes both, so the upgraded shape is the
one it needs.
"""

import sqlalchemy as sa
from alembic import op

revision: str = "anomaly_enum_labels_2026"
down_revision: str | None = "row_level_security_2026"
branch_labels: str | None = None
depends_on: str | None = None

# Literal on purpose: a migration must not change when a model does.
_LABELS = (
    "HIGH_EXPENSE",
    "UNUSUAL_CATEGORY",
    "LARGE_TRANSFER",
    "DUPLICATE_SUSPECTED",
    "MISSING_RECURRING",
    "BUDGET_EXCEEDED",
    "CLOSED_ACCOUNT_ACTIVITY",
    "FEE_CHARGE",
)


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return

    if bind.scalar(sa.text("SELECT to_regtype('anomalytype')")) is None:
        sa.Enum(*_LABELS, name="anomalytype").create(bind)
    else:
        for label in _LABELS:
            op.execute(f"ALTER TYPE anomalytype ADD VALUE IF NOT EXISTS '{label}'")

    column = next(
        c for c in sa.inspect(bind).get_columns("anomalies") if c["name"] == "anomaly_type"
    )
    if not isinstance(column["type"], sa.Enum):
        op.execute(
            "ALTER TABLE anomalies ALTER COLUMN anomaly_type TYPE anomalytype "
            "USING anomaly_type::text::anomalytype"
        )


def downgrade() -> None:
    """Keep the labels: the previous release writes them too (see the docstring)."""
