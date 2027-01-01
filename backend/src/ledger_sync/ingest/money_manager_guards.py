"""Checks that keep a small crafted backup from using much memory, disk or time.

SQLite builds each value, and sorts a whole result, before Python sees the
first row, so a limit on the rows it returns comes too late. These checks run
before that: only plain tables that hold what they return are read, and a
joined query is measured unsorted before it is sorted.
"""

from __future__ import annotations

import re
import sqlite3
from typing import Any

# The most text and records one query may return.
MAX_RESULT_BYTES = 64 * 1024 * 1024
# What one record counts for besides its text.
_RECORD_BYTES = 100
# Accounts, categories, currencies, repeat rules or budgets, deleted ones included.
MAX_LOOKUP_ROWS = 5_000
# A row that lacks a column reads as its default, so a long one grows with every row.
_MAX_DEFAULT_LENGTH = 100


class MoneyManagerBackupError(ValueError):
    """The upload is not a readable Money Manager backup."""


def _too_much() -> MoneyManagerBackupError:
    return MoneyManagerBackupError("The backup holds too much data to read.")


def stored_columns(connection: sqlite3.Connection, table: str) -> set[str]:
    """A plain table's columns; none for a view, a virtual table or computed columns."""
    found = connection.execute(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?", (table,)
    ).fetchone()
    # SQLite stores this start itself. It rules out CREATE VIRTUAL TABLE, and IF NOT
    # EXISTS, which is skipped when a view or virtual table already has the name.
    if found is None or not re.match(f"CREATE TABLE [\"'`[]?{table}\\b", found[0] or ""):
        return set()
    columns = connection.execute(f"PRAGMA table_xinfo({table})").fetchall()
    if any(
        hidden or len(default or "") > _MAX_DEFAULT_LENGTH for *_, default, _pk, hidden in columns
    ):
        return set()
    return {column[1] for column in columns}


def check_table(connection: sqlite3.Connection, table: str, *, lookup: bool) -> None:
    """Refuse a damaged table, or a lookup table with more rows than an app would hold.

    Only tables that passed ``stored_columns`` come here: checking the whole
    file would evaluate the generated columns of every other table.
    """
    # First, because COUNT(*) cannot be interrupted in a tree that reuses its pages.
    status = connection.execute(f"PRAGMA quick_check({table})").fetchone()
    if status is None or status[0] != "ok":
        raise MoneyManagerBackupError("The backup file is damaged. Export a new backup.")
    if lookup:
        rows = connection.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]  # noqa: S608
        if rows > MAX_LOOKUP_ROWS:
            raise _too_much()


def bounded_query(
    connection: sqlite3.Connection,
    sql: str,
    params: tuple[int, ...] = (),
    *,
    most: int | None = None,
) -> sqlite3.Cursor:
    """Run ``sql`` once its result is known to be small.

    Rows that share a UID multiply in a join, and one long name can be copied
    into every row. The first pass leaves out the ORDER BY, so it stops at the
    limit instead of after SQLite has sorted everything.
    """
    left = MAX_RESULT_BYTES
    record: tuple[Any, ...]
    for count, record in enumerate(connection.execute(sql.partition("ORDER BY")[0], params), 1):
        text = sum(len(value) for value in record if isinstance(value, str | bytes))
        left -= _RECORD_BYTES + text
        if left < 0 or (most is not None and count > most):
            raise _too_much()
    return connection.execute(sql, params)
