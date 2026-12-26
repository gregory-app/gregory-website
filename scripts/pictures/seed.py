"""Three made-up companies for the site's pictures: Sam's Toys, Jim's Cookies, Lauren's Raincoats.

Runs inside a copy of the app (gregory-app/gregory), beside its own demo seeder, against a throwaway
local database. Every company, product, customer and figure is invented. Each fact goes in through the
app's own routes, so what the pictures show is what the app worked out. See scripts/pictures/README.md.
"""

from __future__ import annotations

import datetime as dt
import json
import logging
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))

from scripts import seed_web_demo as demo  # noqa: E402  (the app's own seeder)

SAM, JIM, LAUREN = "Sam's Toys", "Jim's Cookies", "Lauren's Raincoats"


def season(month: dt.date, peak: int, swing: float) -> float:
    return 1.0 + swing * math.cos((month.month - peak) * math.pi / 6)


def books(seed, eid: str, lines, *, peak: int, swing: float, months_back: int = 36) -> None:
    """A profit and loss: each line is (name, section, a month's amount, whether it follows the season)."""
    lines = [*lines, ("Interest earned", "other_income", 35, False), ("Depreciation", "other_expense", 280, False)]
    through = demo.month_add(seed.start.date().replace(day=1), -1)
    months = [demo.month_add(through, i - months_back + 1) for i in range(months_back)]
    accounts = tuple(
        demo.AccountFacts(
            name,
            section,
            tuple(
                round(base * (1.013**i) * (season(m, peak, swing) if moves else 1.0) * (1 + 0.025 * math.sin(k * 2.1 + i * 1.3)), 2)
                for i, m in enumerate(months)
            ),
        )
        for k, (name, section, base, moves) in enumerate(lines)
    )
    demo.read_the_books(seed, eid, data=demo.pnl_csv(months, accounts))


def make(seed, name: str, place: str, settings: dict) -> str:
    made = seed.api.post("/engagements", {"client_name": name, "notes": "Made up, for a picture.", "door": "connect"})
    eid = str(made["id"])
    settle(seed, eid, {"place": place, **settings})
    return eid


def settle(seed, eid: str, more: dict) -> None:
    kept = seed.api.get(f"/engagements/{eid}").get("check_config") or {}
    seed.api.patch(f"/engagements/{eid}", {"check_config": {**kept, **more}})


def one_channel(codes: dict[str, str], sheds: dict[str, str], today: dt.date) -> dict:
    """The week, the warehouses by name, each warehouse code's product, and one channel."""
    start = f"{today.year - 2}-01-01"
    return {
        "settle_days": 1,
        "week_ends_on": "sunday",
        "warehouse_names": sheds,
        "channels": ["dtc"],
        "sku_codes": [{"code": c, "sku": name, "effective_from": start} for c, name in codes.items()],
        "shipment_rules": [
            {"priority": 1, "applies_to": "any", "field": "order_source", "op": "equals", "value": "shopify", "channel": "dtc", "signed": True}
        ],
    }


def cash(seed, eid: str, bank: int, bills, invoices) -> None:
    from gregory.core.money_lists import Balance, Bill, Invoice

    today = seed.start.date()
    on = lambda days: today + dt.timedelta(days=days)  # noqa: E731
    demo.file_the_cash(
        seed,
        eid,
        balances=[Balance(on(-1), bank * 100, "USD", "chk", "Checking")],
        bills=[Bill(today, on(d), c * 100, c * 100, "USD", f"b{i}", who, "open") for i, (who, c, d) in enumerate(bills)],
        invoices=[Invoice(today, on(d), c * 100, c * 100, "USD", f"i{i}", who, "open") for i, (who, c, d) in enumerate(invoices)],
    )


def shop(seed, eid: str) -> None:
    """A toy shop beside the books, its sales by month read through the app's own route."""
    from gregory.adapters.sources.fake import FakeReportSource
    from gregory.adapters.sources.grid import Grid, GridLine

    through = demo.month_add(seed.start.date().replace(day=1), -1)
    months = [demo.month_add(through, i - 23) for i in range(24)]
    sold = {m: round(24_000 * (1.013 ** (i + 12)) * season(m, 12, 0.34), 2) for i, m in enumerate(months)}
    grid = Grid(months, (GridLine("Net sales", sold, under="", total=True),))
    demo._read_through(
        seed,
        eid,
        {"platform": "shopify", "shop": f"toy-{eid[-6:].lower()}.myshopify.com"},
        f"Shopify · toy {eid[-6:]}",
        lambda platform: FakeReportSource(grid=grid, platform=platform),
    )


def warehouse(seed, eid: str, name: str) -> None:
    """A toy warehouse sign-in, read last night: its lists are the ones dropped above."""
    from gregory.api.deps import cached_settings, get_crypto
    from gregory.core.models import AuditLog
    from gregory.db.models import AuditLogRow, EngagementRow, UserRow
    from gregory.db.session import session_factory
    from gregory.services.credentials import link_account

    grant = {"platform": "cin7", "account_id": f"toy-{eid[-6:]}", "application_key": "toy"}
    with session_factory()() as session:
        you = session.get(UserRow, seed.user_id)
        account = link_account(
            session,
            get_crypto(cached_settings()),
            practice_id=you.practice_id,
            platform="cin7",
            credentials_json=json.dumps(grant),
            account_label=name,
            actor=seed.user_id,
            owner_engagement_id=eid,
            use_for=eid,
        )
        read = AuditLog(
            actor=seed.user_id,
            action="shipments.refresh",
            entity_type="engagement",
            entity_id=eid,
            after={"day": seed.start.date().isoformat(), "pulled": ["a"], "failed": [], "doors": {"a": "cin7"}},
        )
        session.add(AuditLogRow(**read.model_dump()))
        row = session.get(EngagementRow, eid)
        listed = [{"platform": "cin7", "tpl": "a", "name": name, "account_id": account.id}]
        row.check_config = {**(row.check_config or {}), "warehouses": listed}
        session.commit()


def sam(seed) -> str:
    """Toys, in Austin. The trains run out first, one payout never reached the books, two invoices are late."""
    today = seed.start.date()
    # the warehouse's code: the name, what a week sells, what is left
    toys = {"TRN-1": ("Toy trains", 280, 200), "BEAR-1": ("Teddy bears", 150, 300), "BLK-1": ("Wooden blocks", 120, 320), "KITE-1": ("Kites", 40, 460)}
    codes = list(toys)
    eid = make(seed, SAM, "austin", {})
    settle(seed, eid, one_channel({c: toys[c][0] for c in codes}, {"Warehouse": "a"}, today))
    books(
        seed,
        eid,
        [
            ("Online sales", "income", 24_000, True),
            ("Shop sales", "income", 15_500, True),
            ("Wholesale", "income", 9_800, True),
            ("Toys", "cogs", 18_400, True),
            ("Packing and shipping", "cogs", 4_100, True),
            ("Advertising", "expense", 6_900, True),
            ("Payroll", "expense", 7_600, False),
            ("Rent", "expense", 3_200, False),
            ("Software", "expense", 640, False),
        ],
        peak=12,
        swing=0.34,
    )
    from gregory.core.weeks import WeekCalendar

    week = WeekCalendar(6).week_of(today).start
    sold = [(c, toys[c][1]) for c in codes]
    for back in range(8, 0, -1):
        easing = 1 - 0.05 * (back - 1)
        demo.drop_list(seed.api, eid, "a", "shipments.csv", demo.toybox_shipments([(c, round(n * easing)) for c, n in sold], week - dt.timedelta(days=7 * back), f"S{back}"))
    demo.drop_list(seed.api, eid, "a", "shipments.csv", demo.toybox_shipments(sold, week, "S0"))
    demo.drop_list(seed.api, eid, "a", "stock.csv", demo.toybox_stock_csv([(c, demo.Count(toys[c][2], 0, 0, toys[c][2])) for c in codes], today))
    demo._toybox_record(seed, eid)
    demo._toybox_payout(seed, eid)
    cash(
        seed,
        eid,
        38_600,
        [("Pine Wood Works", 4_200, -4), ("Bright Box Print", 1_850, 6), ("Warehouse", 2_480, 12), ("Rent", 3_900, 17)],
        [("Maple Street Books", 2_300, -12), ("The Kite Corner", 1_450, -5), ("Hill Country Gifts", 3_100, 14)],
    )
    shop(seed, eid)
    warehouse(seed, eid, "Warehouse")
    seed.api.post(f"/engagements/{eid}/start/objectives", {"measure": "sales", "kind": "aim", "direction": "up", "level": 110_000})
    demo.freeze_the_forecasts(seed, eid)  # Gregory's own twelve months ahead, as the night draws them
    return eid


def jim(seed) -> str:
    """Cookies, in Nashville. The warehouse shipped 7,240 boxes in the month and billed 8,440 at 95 cents."""
    today = seed.start.date()
    code = "COOKIE-12"
    eid = make(seed, JIM, "nashville", {})
    settle(seed, eid, one_channel({code: "Cookie boxes"}, {"Nashville": "a"}, today))
    books(
        seed,
        eid,
        [
            ("Online cookies", "income", 41_000, True),
            ("Cafe orders", "income", 22_000, True),
            ("Flour, butter and sugar", "cogs", 16_500, True),
            ("Boxes and shipping", "cogs", 9_200, True),
            ("Payroll", "expense", 14_800, False),
            ("Kitchen rent", "expense", 5_100, False),
            ("Advertising", "expense", 4_300, True),
        ],
        peak=12,
        swing=0.2,
    )
    first = demo.month_add(today.replace(day=1), -1)
    day, rows = demo.month_add(first, -1), []
    while day <= today:
        in_month = day.replace(day=1) == first
        days = (demo.month_add(first, 1) - first).days
        units = 7_240 // days + (1 if day.day <= 7_240 % days else 0) if in_month else 236
        rows.append((day.isoformat(), code, units, "shopify", "", "", "", f"C-{len(rows) + 1}"))
        day += dt.timedelta(days=1)
    demo.drop_list(seed.api, eid, "a", "shipments.csv", demo._csv_bytes([("Ship Date", "SKU", "Units", "Source", "Ship To", "Tag", "Transfer", "Order #"), *rows]))
    demo.drop_list(seed.api, eid, "a", "stock.csv", demo.toybox_stock_csv([(code, demo.Count(5_200, 0, 0, 5_200))], today))
    answered = seed.api.upload(
        f"/engagements/{eid}/warehouse-bills",
        "bill.csv",
        b'line,quantity,rate,amount\n"pick and pack, per unit",8440,0.95,8018.00\n',
        "text/csv",
        form={"tpl": "a", "month": f"{first:%Y-%m}"},
    )
    print("jim's bill:", answered["state"], answered["billed"], answered["shipped"])
    cash(seed, eid, 31_200, [("Nashville warehouse", 8_018, 5), ("Flour mill", 3_300, 9)], [("Corner Cafe", 1_900, 8)])
    return eid


def lauren(seed) -> str:
    """Raincoats, in Seattle. 180 are asked for there, and the spare ones are locked in the Austin warehouse."""
    today = seed.start.date()
    code = "COAT-1"
    eid = make(seed, LAUREN, "seattle", {})
    settle(seed, eid, one_channel({code: "Raincoats"}, {"Seattle": "a", "Austin": "b"}, today))
    books(
        seed,
        eid,
        [
            ("Online raincoats", "income", 38_000, True),
            ("Boutiques", "income", 21_000, True),
            ("Raincoats", "cogs", 21_500, True),
            ("Shipping", "cogs", 4_800, True),
            ("Advertising", "expense", 9_400, True),
            ("Payroll", "expense", 9_900, False),
            ("Studio rent", "expense", 3_600, False),
        ],
        peak=11,
        swing=0.3,
    )
    from gregory.core.weeks import WeekCalendar

    week = WeekCalendar(6).week_of(today).start
    for back in (4, 3, 2, 1, 0):
        demo.drop_list(seed.api, eid, "a", "shipments.csv", demo.toybox_shipments([(code, 60)], week - dt.timedelta(days=7 * back), f"L{back}"))
    demo.drop_list(seed.api, eid, "a", "stock.csv", demo.toybox_stock_csv([(code, demo.Count(0, 180, 0, 0))], today))
    demo.drop_list(seed.api, eid, "b", "stock.csv", demo.toybox_stock_csv([(code, demo.Count(180, 0, 180, 0))], today))
    seed.api.post(f"/engagements/{eid}/money-home/price", {"product": "Raincoats", "per_unit": 68, "currency": "USD"})
    cash(seed, eid, 27_900, [("Zip and Thread", 2_700, 8)], [("Pike Street Boutique", 3_400, 6)])
    return eid


def main() -> int:
    demo.configure()
    refusal = demo.local_only()
    if refusal:
        print(refusal)
        return 2
    from fastapi.testclient import TestClient

    from gregory.api.app import bootstrap_if_empty, create_app
    from gregory.api.deps import cached_settings, get_signer, get_storage

    bootstrap_if_empty()
    api = demo.Api(TestClient(create_app(), headers={"X-API-Key": demo.API_KEY}))
    for name in ("httpx", "httpx2"):
        logging.getLogger(name).setLevel(logging.WARNING)
    you = api.get("/practice/account")["you"]
    for one in api.get("/engagements"):
        if one["client_name"] in (SAM, JIM, LAUREN):
            api.delete(f"/engagements/{one['id']}")
    settings = cached_settings()
    seed = demo.Seed(
        api=api,
        user_id=str(you["id"]),
        storage=get_storage(settings),
        signer=get_signer(settings),
        model_extract=settings.llm_model_extract,
        model_reason=settings.llm_model_reason,
        start=demo.read_the_clock_once(),
    )
    print(json.dumps({"sam": sam(seed), "jim": jim(seed), "lauren": lauren(seed)}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
