"""Verify private ingress, remote MCP and independent bytes using curl and Python 3."""
import argparse
import base64
import getpass
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit
import uuid

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"


def site_origin(value):
    try:
        url = urlsplit(value)
        url.port
    except ValueError as error:
        raise argparse.ArgumentTypeError("Supply the Site's HTTPS origin.") from error
    if (url.scheme != "https" or not url.hostname or url.username is not None
            or url.path not in ("", "/") or url.query or url.fragment
            or any(c.isspace() or c in "\\?#" for c in value)):
        raise argparse.ArgumentTypeError("Supply the Site's HTTPS origin without a path, query or fragment.")
    return url.geturl().rstrip("/")


def fetch(origin, path, token=None, message=None, extra=()):
    args = ["curl", "--disable", "-sS", "--max-time", "25", "--write-out", "\n%{http_code}", *extra]
    headers = "Accept: application/json, text/event-stream\n"
    if token:
        headers += "OAI-Sites-Authorization: Bearer " + token + "\n"
    if message:
        headers += "Content-Type: application/json\n"
        args += ["--data-binary", json.dumps(message)]
    # Only the fixed Site receives the credential. Do not follow redirects.
    result = subprocess.run([*args, "--header", "@-", origin + path],
                            input=headers.encode(), capture_output=True, check=True)
    body, status = result.stdout.rsplit(b"\n", 1)
    return int(status), body


def rpc(origin, token, method, params, path="/claude/mcp"):
    status, body = fetch(origin, path, token, {"jsonrpc": "2.0", "id": 1,
                                      "method": method, "params": params})
    if status != 200:
        raise RuntimeError(f"{method} returned HTTP {status}")
    message = json.loads(body)
    if "error" in message:
        raise RuntimeError(f"{method} returned JSON-RPC error {message['error'].get('code')}")
    return message["result"]


def check_player_resource(origin, token, path):
    descriptor = next(tool for tool in rpc(origin, token, "tools/list", {}, path)["tools"]
                      if tool["name"] == "mobile_fixture")
    uri = descriptor["_meta"]["ui"]["resourceUri"]
    contents = rpc(origin, token, "resources/read", {"uri": uri}, path)["contents"]
    if not any(item["uri"] == uri and item["mimeType"] == "text/html;profile=mcp-app"
               and item.get("text") for item in contents):
        raise RuntimeError("resources/read did not return the registered player HTML")


def check_mp4(origin, token, mp4):
    status, data = fetch(origin, "/fixtures/sample.mp4", token)
    if status != 200 or data != mp4:
        raise RuntimeError(f"full MP4 did not match the fixture (HTTP {status})")
    status, fragment = fetch(origin, "/fixtures/sample.mp4", token, extra=("--range", "0-31"))
    if status != 206 or fragment != mp4[:32]:
        raise RuntimeError(f"ranged MP4 did not match the fixture (HTTP {status})")


def player_checks(origin, token, mp4):
    checks = {
        "/mcp player resource": lambda: check_player_resource(origin, token, "/mcp"),
        "/claude/mcp player resource": lambda: check_player_resource(origin, token, "/claude/mcp"),
        "authenticated MP4 bytes and range": lambda: check_mp4(origin, token, mp4),
    }
    failed = False
    for label, check in checks.items():
        try:
            check()
        except subprocess.CalledProcessError as error:
            print(f"FAIL {label}: curl exited with code {error.returncode}", flush=True)
            failed = True
        except (ValueError, KeyError, StopIteration, RuntimeError) as error:
            print(f"FAIL {label}: {error or 'missing player descriptor'}", flush=True)
            failed = True
        else:
            print(f"PASS {label}", flush=True)
    return int(failed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origin", required=True, type=site_origin, help="HTTPS origin of the Site that issued the service token")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--player", action="store_true", help="Check player resources and MP4 bytes without creating fixture jobs")
    mode.add_argument("--download", metavar="REQUEST_ID", help="Verify and optionally save a completed video")
    parser.add_argument("--output", type=Path, help="Save the downloaded MP4 to a new file")
    args = parser.parse_args()
    origin = args.origin
    if args.download and not re.fullmatch(r"[A-Za-z0-9_-]{1,80}", args.download):
        parser.error("invalid request ID")
    if args.output and not args.download:
        parser.error("--output requires --download")
    token = os.environ.get("SITE_SERVICE_TOKEN") or getpass.getpass("Owner service token: ")
    assert token and not any(ch.isspace() for ch in token)
    if args.download:
        path = f"/agent/video/{args.download}.mp4"
        anonymous, _ = fetch(origin, path)
        status, data = fetch(origin, path, token)
        if anonymous != 401 or status != 200 or data[4:8] != b"ftyp":
            raise RuntimeError(f"video verification failed (anonymous HTTP {anonymous}, authorized HTTP {status})")
        status, part = fetch(origin, path, token, extra=("--range", "0-31"))
        if status != 206 or part != data[:32]:
            raise RuntimeError(f"video range verification failed (HTTP {status})")
        if args.output:
            with args.output.open("xb") as output:
                output.write(data)
        print(f"PASS authorized MP4 and byte range, {len(data)} bytes, SHA-256 {hashlib.sha256(data).hexdigest()}")
        return 0
    mp4 = (FIXTURES / "sample.mp4").read_bytes()
    if args.player:
        return player_checks(origin, token, mp4)

    png = (FIXTURES / "reference.png").read_bytes()
    anonymous = {"jsonrpc": "2.0", "id": 1, "method": "tools/list"}
    assert fetch(origin, "/claude/mcp", message=anonymous)[0] == 401
    assert fetch(origin, "/fixtures/sample.mp4")[0] == 401
    assert rpc(origin, token, "initialize", {"protocolVersion": "2025-11-25",
               "capabilities": {}, "clientInfo": {"name": "fixture-check", "version": "1"}})["protocolVersion"] == "2025-11-25"
    assert [t["name"] for t in rpc(origin, token, "tools/list", {})["tools"]] == ["mobile_fixture"]
    print("PASS private ingress and actual Claude-route MCP discovery", flush=True)
    cases = {"url": {"image_url": origin + "/fixtures/reference.png"},
             "upload-base64": {"upload_base64": base64.b64encode(png).decode()}}
    for mode, inputs in cases.items():
        rid = "smoke-" + uuid.uuid4().hex[:12]
        def call(arguments):
            return rpc(origin, token, "tools/call", {"name": "mobile_fixture", "arguments": arguments})["structuredContent"]
        saved = call({"action": "submit", "request_id": rid, "prompt": "Blue square", **inputs})
        assert saved["representation"] == mode and saved["image_sha256"] == hashlib.sha256(png).hexdigest()
        assert saved["status"] == "available" and saved["prompt"] == "Blue square"
        assert call({"action": "lookup", "request_id": rid}) == saved
        assert saved["mp4_url"] == origin + "/fixtures/sample.mp4"
        print(f"PASS {mode}, SHA-256 and independent lookup ({rid})", flush=True)
    check_mp4(origin, token, mp4)
    print("PASS independent authorized download and HTTP range")


if __name__ == "__main__":
    raise SystemExit(main())
