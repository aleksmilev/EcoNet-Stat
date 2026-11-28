from __future__ import annotations

import ipaddress
import socket
from urllib.parse import urlparse

import httpx


class HttpSecurityError(Exception):
    pass


def _host_blocked(hostname: str) -> bool:
    lowered = hostname.lower().strip(".")
    if lowered in {"localhost", "metadata.google.internal"}:
        return True
    try:
        addr = ipaddress.ip_address(lowered)
        return addr.is_private or addr.is_loopback or addr.is_link_local or addr.is_reserved
    except ValueError:
        pass
    try:
        for info in socket.getaddrinfo(lowered, None):
            ip = ipaddress.ip_address(info[4][0])
            if ip.is_private or ip.is_loopback or ip.is_link_local:
                return True
    except OSError:
        return True
    return False


def assert_url_allowed(url: str, allowed_hosts: list[str]) -> None:
    parsed = urlparse(url)
    if parsed.scheme != "https":
        msg = "only https URLs are allowed"
        raise HttpSecurityError(msg)
    host = parsed.hostname
    if not host or host not in allowed_hosts:
        msg = f"host {host!r} not in allowlist"
        raise HttpSecurityError(msg)
    if _host_blocked(host):
        msg = f"host {host!r} resolves to blocked address"
        raise HttpSecurityError(msg)


def fetch_bytes(
    url: str,
    *,
    allowed_hosts: list[str],
    params: dict[str, str] | None,
    timeout_seconds: float,
    max_bytes: int,
) -> tuple[bytes, int, dict[str, str]]:
    assert_url_allowed(url, allowed_hosts)

    with httpx.Client(timeout=timeout_seconds, follow_redirects=False) as client:
        current = url
        for _ in range(5):
            assert_url_allowed(current, allowed_hosts)
            response = client.get(current, params=params if current == url else None)
            if response.status_code in {301, 302, 303, 307, 308}:
                location = response.headers.get("location")
                if not location:
                    msg = "redirect without location"
                    raise HttpSecurityError(msg)
                current = httpx.URL(current).join(location).unicode_string()
                continue
            break
        else:
            msg = "too many redirects"
            raise HttpSecurityError(msg)

        content = response.content
        if len(content) > max_bytes:
            msg = f"response exceeds max_bytes {max_bytes}"
            raise HttpSecurityError(msg)

        headers = {k.lower(): v for k, v in response.headers.items()}
        return content, response.status_code, headers


def fetch_json(
    url: str,
    *,
    allowed_hosts: list[str],
    params: dict[str, str] | None,
    timeout_seconds: float,
    max_bytes: int,
) -> tuple[dict, int, dict[str, str]]:
    import json

    content, status_code, headers = fetch_bytes(
        url,
        allowed_hosts=allowed_hosts,
        params=params,
        timeout_seconds=timeout_seconds,
        max_bytes=max_bytes,
    )
    try:
        payload = json.loads(content.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        msg = "expected JSON object"
        raise HttpSecurityError(msg) from exc
    if not isinstance(payload, dict):
        msg = "expected JSON object"
        raise HttpSecurityError(msg)
    return payload, status_code, headers