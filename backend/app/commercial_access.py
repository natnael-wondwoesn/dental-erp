"""Commercial policy shared by hosted and offline products.

This module is not authentication or RBAC. Callers must supply trusted tenant
policy, check membership/permissions, and narrowly authorize recovery operations.
Hosted and offline adapters enforce this policy after authenticated tenant resolution.
"""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
from types import MappingProxyType

from app.licensing.decision import LicenseDecision


class ModuleId(StrEnum):
    CORE = "core"
    PATIENTS = "patients"
    APPOINTMENTS = "appointments"
    CLINICAL = "clinical"
    BILLING = "billing"
    INSURANCE = "insurance"
    LAB = "lab"
    BRACES = "braces"
    IMAGING = "imaging"
    FINANCE = "finance"
    INVENTORY = "inventory"
    STAFF = "staff"
    REPORTS = "reports"
    CRM = "crm"
    COMMUNICATIONS = "communications"
    FORMS = "forms"
    PORTAL = "portal"
    VIDEO = "video"
    AI = "ai"
    STERILIZATION = "sterilization"
    DEVICES = "devices"
    DATA_IMPORT = "data_import"
    HMS = "hms"


MODULE_DEPENDENCIES = MappingProxyType(
    {
        ModuleId.CORE: frozenset(),
        ModuleId.PATIENTS: frozenset({ModuleId.CORE}),
        ModuleId.APPOINTMENTS: frozenset({ModuleId.PATIENTS}),
        ModuleId.CLINICAL: frozenset({ModuleId.PATIENTS}),
        ModuleId.BILLING: frozenset({ModuleId.PATIENTS}),
        ModuleId.INSURANCE: frozenset({ModuleId.BILLING}),
        ModuleId.LAB: frozenset({ModuleId.CLINICAL}),
        ModuleId.BRACES: frozenset({ModuleId.CLINICAL}),
        ModuleId.IMAGING: frozenset({ModuleId.BRACES}),
        ModuleId.FINANCE: frozenset({ModuleId.BILLING}),
        ModuleId.INVENTORY: frozenset({ModuleId.CORE}),
        ModuleId.STAFF: frozenset({ModuleId.CORE}),
        ModuleId.REPORTS: frozenset({ModuleId.CORE}),
        ModuleId.CRM: frozenset({ModuleId.PATIENTS}),
        ModuleId.COMMUNICATIONS: frozenset({ModuleId.PATIENTS}),
        ModuleId.FORMS: frozenset({ModuleId.PATIENTS}),
        ModuleId.PORTAL: frozenset({ModuleId.PATIENTS}),
        ModuleId.VIDEO: frozenset({ModuleId.APPOINTMENTS, ModuleId.CLINICAL}),
        ModuleId.AI: frozenset({ModuleId.CORE}),
        ModuleId.STERILIZATION: frozenset({ModuleId.CORE}),
        ModuleId.DEVICES: frozenset({ModuleId.CORE}),
        ModuleId.DATA_IMPORT: frozenset({ModuleId.CORE}),
        ModuleId.HMS: frozenset({ModuleId.PATIENTS}),
    }
)


DEFAULT_PRODUCT_KEY = "dental-erp"


def _as_str_graph(graph: Mapping) -> dict[str, frozenset[str]]:
    """Normalise an enum- or str-keyed dependency graph to plain strings."""
    return {str(key): frozenset(str(dep) for dep in deps) for key, deps in graph.items()}


# Physiotherapy product (clinic-cms). Mirrors config/saas-modules.physio.json;
# parity is asserted in test_commercial_access.py. Keep the two in sync by hand.
PHYSIO_MODULE_DEPENDENCIES: Mapping[str, frozenset[str]] = MappingProxyType(
    {
        "core": frozenset(),
        "patients": frozenset({"core"}),
        "appointments": frozenset({"patients"}),
        "assessments": frozenset({"patients"}),
        "treatment_plans": frozenset({"assessments"}),
        "treatment_sessions": frozenset({"treatment_plans"}),
        "progress": frozenset({"treatment_plans"}),
        "billing": frozenset({"patients"}),
        "staff": frozenset({"core"}),
        "reports": frozenset({"core"}),
        "inventory": frozenset({"core"}),
        "notifications": frozenset({"patients"}),
        "forms": frozenset({"patients"}),
    }
)


# Rental product (rental-erp): tenants, agreements, payments, shared tasks, complaints,
# calendar, in-app notifications, documents, reports. Mirrors config/saas-modules.rental.json
# (parity asserted in test_commercial_access.py) and the app's own catalog. "leases" is the
# Agreements module; its id predates the wider scope and stays stable so existing grants
# remain valid. "reminders" is the optional extra that messages tenants themselves.
RENTAL_MODULE_DEPENDENCIES: Mapping[str, frozenset[str]] = MappingProxyType(
    {
        "core": frozenset(),
        "properties": frozenset({"core"}),
        "renters": frozenset({"core"}),
        "leases": frozenset({"renters"}),
        "payments": frozenset({"renters"}),
        "notifications": frozenset({"core"}),
        "tasks": frozenset({"core"}),
        "complaints": frozenset({"core"}),
        "calendar": frozenset({"core"}),
        "documents": frozenset({"core"}),
        "reports": frozenset({"core"}),
        "reminders": frozenset({"payments", "notifications"}),
    }
)


# Per-product module catalogs. The provisioning plane (PlatformProduct) and the
# commercial plane both key products by this string. Unknown products fall back
# to the dental catalog so existing single-product callers are unaffected.
PRODUCT_CATALOGS: Mapping[str, Mapping[str, frozenset[str]]] = MappingProxyType(
    {
        DEFAULT_PRODUCT_KEY: MappingProxyType(_as_str_graph(MODULE_DEPENDENCIES)),
        "clinic-cms": PHYSIO_MODULE_DEPENDENCIES,
        "rental-erp": RENTAL_MODULE_DEPENDENCIES,
    }
)


def catalog_for(product_key: str | None) -> Mapping[str, frozenset[str]]:
    """Return the dependency graph for a product, defaulting to dental."""
    return PRODUCT_CATALOGS.get(product_key or DEFAULT_PRODUCT_KEY, PRODUCT_CATALOGS[DEFAULT_PRODUCT_KEY])


def validate_modules(
    grants: Iterable[str], *, product_key: str | None = DEFAULT_PRODUCT_KEY
) -> frozenset[str]:
    """Validate explicit grants against a product catalog; never auto-enable a paid dependency."""
    if isinstance(grants, (str, bytes)):
        raise ValueError("Module grants must be a collection of identifiers")
    catalog = catalog_for(product_key)
    modules = frozenset(str(grant) for grant in grants)
    unknown = modules - set(catalog)
    if unknown:
        raise ValueError(f"Unknown modules: {', '.join(sorted(unknown))}")
    if "core" not in modules:
        raise ValueError("Core module is required")
    for module in sorted(modules):
        missing = catalog[module] - modules
        if missing:
            raise ValueError(f"{module} requires explicit grants: {', '.join(sorted(missing))}")
    return modules


class AccessState(StrEnum):
    ACTIVE = "active"
    TRIAL = "trial"
    GRACE = "grace"
    EXPIRED_READ_ONLY = "expired_read_only"
    SUSPENDED_READ_ONLY = "suspended_read_only"
    CANCELED_READ_ONLY = "canceled_read_only"
    RECOVERY = "recovery"


class HostedStatus(StrEnum):
    ACTIVE = "active"
    TRIAL = "trial"
    SUSPENDED = "suspended"
    CANCELED = "canceled"
    MIGRATION = "migration"


class AccessAction(StrEnum):
    READ = "read"
    WRITE = "write"
    RECOVERY = "recovery"


@dataclass(frozen=True, slots=True)
class AccessDecision:
    allowed: bool
    code: str
    state: AccessState


@dataclass(frozen=True, slots=True)
class AccessPolicy:
    state: AccessState
    modules: frozenset[str]

    def decide(self, *, module: str, action: AccessAction) -> AccessDecision:
        """Recovery is a dedicated audited flow, never a client-selectable bypass.

        Report, AI, and import callers must check every source/destination module
        as well as the entry module. This decision does not grant RBAC permission.
        """
        action = AccessAction(action)
        if action == AccessAction.RECOVERY:
            return AccessDecision(True, "RECOVERY_AVAILABLE", self.state)
        if module not in self.modules:
            return AccessDecision(False, "MODULE_NOT_ENABLED", self.state)
        if action == AccessAction.READ:
            return AccessDecision(True, "ACCESS_ALLOWED", self.state)
        if self.state not in {AccessState.ACTIVE, AccessState.TRIAL, AccessState.GRACE}:
            return AccessDecision(False, "SUBSCRIPTION_WRITE_RESTRICTED", self.state)
        return AccessDecision(True, "ACCESS_ALLOWED", self.state)


def _aware(value: datetime) -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValueError("Timezone-aware timestamps are required")
    return value


def hosted_policy(
    *,
    status: HostedStatus,
    modules: Iterable[str],
    access_until: datetime | None,
    grace_until: datetime | None,
    now: datetime,
    product_key: str | None = DEFAULT_PRODUCT_KEY,
) -> AccessPolicy:
    """Evaluate current server-owned subscription; deadlines are exclusive.

    Billing computes calendar periods separately. This module never derives a
    month or silently extends grace. Unknown status/grants raise ValueError;
    missing deadlines return recovery rather than granting unlimited access.
    Grants are validated against the tenant's product catalog.
    """
    status = HostedStatus(status)
    grants = validate_modules(modules, product_key=product_key)
    _aware(now)
    if status == HostedStatus.MIGRATION:
        # Explicit vendor-owned grandfathering for existing installations only.
        # New subscriptions still require a deadline; this is not a missing-policy fallback.
        return AccessPolicy(AccessState.ACTIVE, grants)
    if access_until is not None:
        _aware(access_until)
    if grace_until is not None:
        _aware(grace_until)
        if access_until is None or grace_until < access_until:
            raise ValueError("Grace must follow an access deadline")
    if status == HostedStatus.SUSPENDED:
        return AccessPolicy(AccessState.SUSPENDED_READ_ONLY, grants)
    if status == HostedStatus.CANCELED:
        return AccessPolicy(AccessState.CANCELED_READ_ONLY, grants)
    if access_until is None:
        return AccessPolicy(AccessState.RECOVERY, frozenset())
    if now < access_until:
        state = AccessState.TRIAL if status == HostedStatus.TRIAL else AccessState.ACTIVE
    elif status == HostedStatus.ACTIVE and grace_until is not None and now < grace_until:
        state = AccessState.GRACE
    else:
        state = AccessState.EXPIRED_READ_ONLY
    return AccessPolicy(state, grants)


def offline_policy(
    decision: LicenseDecision,
    *,
    expected_customer_id: str,
    product_key: str | None = DEFAULT_PRODUCT_KEY,
) -> AccessPolicy:
    """Consume evaluate_license output, never unverified JSON/runtime summaries.

    Signature/product/installation/time/replay validation belongs to the existing
    license module. Customer binding is checked here too. Only explicit module:
    identifiers grant modules; legacy 'core' is not a wildcard. Strict enforcement
    therefore requires issuing migrated licenses before adapter cutover.
    """
    payload = decision.payload
    if (
        payload is None
        or not expected_customer_id
        or payload.customer_id != expected_customer_id
        or decision.state not in {"active", "grace", "expired_read_only"}
    ):
        return AccessPolicy(AccessState.RECOVERY, frozenset())
    try:
        modules = validate_modules(
            (
                grant.removeprefix("module:")
                for grant in payload.entitlements
                if grant.startswith("module:")
            ),
            product_key=product_key,
        )
    except ValueError:
        return AccessPolicy(AccessState.RECOVERY, frozenset())
    state = AccessState(decision.state)
    if not decision.allows_read:
        return AccessPolicy(AccessState.RECOVERY, frozenset())
    if not decision.allows_write:
        state = AccessState.EXPIRED_READ_ONLY
    return AccessPolicy(state, modules)
