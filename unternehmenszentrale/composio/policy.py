#!/usr/bin/env python3
"""Offline Composio gateway policy: no network or data export.

This is a fail-closed authorization and routing contract, NOT an OAuth client.
Authenticating apps and mapping identities are responsibilities of the upstream
trusted server. Existing direct MCP integrations take precedence.
"""
import argparse
import hashlib
import json
import re
import sys

TENANT_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{1,63}$")
READ = frozenset({"read_profile", "read_metrics", "list_posts", "list_events", "list_messages"})
WRITE = frozenset({"create_post_draft", "create_calendar_draft"})
TOOLKITS = frozenset({"instagram", "facebook", "pinterest", "tiktok", "linkedin", "youtube",
                      "google_business_profile", "gmail", "outlook", "google_calendar"})
DIRECT_MCP = frozenset({"github", "supabase", "wordpress", "hostinger", "windsor_ai"})
# No write actions can be dispatched to a provider without a separate explicit
# app-specific, authenticated approval and backend audit implementation.
MAX_CALLS = 0


class PolicyError(ValueError):
    pass


def approve(request):
    if not isinstance(request, dict):
        raise PolicyError("invalid_request")
    tenant = request.get("tenant")
    authenticated = request.get("authenticated_tenant")
    toolkit = request.get("toolkit")
    action = request.get("action")
    if not all(isinstance(s, str) for s in (tenant, authenticated, toolkit, action)):
        raise PolicyError("invalid_fields")
    if not TENANT_RE.fullmatch(tenant) or tenant != authenticated:
        raise PolicyError("tenant_denied")
    if toolkit in DIRECT_MCP:
        return {"decision": "use_existing_mcp", "approved_for_network": False}
    if toolkit not in TOOLKITS or action not in READ | WRITE:
        raise PolicyError("unapproved_toolkit_or_action")
    if request.get("api_key") or request.get("token") or request.get("payload"):
        raise PolicyError("secrets_or_personal_data_not_allowed")
    if action in WRITE:
        return {"decision": "needs_explicit_publish_approval", "approved_for_network": False}
    # A provider call with paid add-ons or uncertain tariff must not be made
    # without a separate budget-reserving authorization service.
    return {"decision": "awaiting_oauth_dpa_budget_guard", "approved_for_network": False}


def identity_key(tenant, actor):
    if not isinstance(tenant, str) or not TENANT_RE.fullmatch(tenant):
        raise PolicyError("invalid_tenant")
    if not isinstance(actor, str) or len(actor) < 3 or len(actor) > 160:
        raise PolicyError("invalid_actor")
    # Hash only used to key *locally scoped* connected-account records; it
    # must not be used as proof of authentication or a substitute for RLS.
    return hashlib.sha256((tenant + "\x00" + actor).encode()).hexdigest()


def main(argv=None):
    parser = argparse.ArgumentParser(description="Review-only Composio connection policy")
    parser.add_argument("--check", action="store_true", help="Perform offline self-test")
    parser.add_argument("--request", help="Single JSON policy request; never supply secrets")
    args = parser.parse_args(argv)
    if args.check:
        tests = [
            ({"tenant": "judith", "authenticated_tenant": "friedrich", "toolkit": "gmail", "action": "list_messages"}, "tenant_denied"),
            ({"tenant": "judith", "authenticated_tenant": "judith", "toolkit": "wordpress", "action": "read_profile"}, "use_existing_mcp"),
            ({"tenant": "friedrich", "authenticated_tenant": "friedrich", "toolkit": "instagram", "action": "list_posts"}, "awaiting_oauth_dpa_budget_guard"),
            ({"tenant": "friedrich", "authenticated_tenant": "friedrich", "toolkit": "instagram", "action": "create_post_draft"}, "needs_explicit_publish_approval"),
        ]
        for req, expected in tests:
            try:
                got = approve(req)["decision"]
            except PolicyError as e:
                got = str(e)
            if got != expected:
                return 1
        print(json.dumps({"passed": True, "scope": "synthetic_offline_policy"}))
        return 0
    if not args.request:
        parser.error("--request or --check required")
    try:
        # This command does not log the request or send anything over network.
        print(json.dumps(approve(json.loads(args.request))))
        return 0
    except (PolicyError, json.JSONDecodeError):
        print('{"approved_for_network":false,"error":"blocked"}')
        return 2


if __name__ == "__main__":
    sys.exit(main())
