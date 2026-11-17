"""
AW3 Python SDK
==============

Multi-cloud deployment control plane client for Python.

Installation:
    pip install httpx  # Required dependency

Usage:
    from aw3_sdk import AW3Client

    client = AW3Client(base_url="https://app.aw3.host/api", token="your-api-token")

    # Deploy a service
    deployment = client.deploy("my-service-id", commit_sha="abc123")
    print(f"Deployment: {deployment['id']}")

    # Stream logs
    for line in client.stream_logs("my-service-id"):
        print(line)

    # Roll back
    rollback = client.rollback("my-service-id")
    print(f"Rolled back: {rollback['id']}")
"""

from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass, field
from typing import Any, Dict, Generator, Iterator, List, Optional

try:
    import httpx
except ImportError:
    raise ImportError(
        "httpx is required for the AW3 SDK. Install it with: pip install httpx"
    )


# ── Data Classes ──────────────────────────────────────────────────────────────


@dataclass
class Deployment:
    id: str
    service_id: str
    status: str
    created_at: str
    deploy_url: Optional[str] = None
    commit_sha: Optional[str] = None
    commit_message: Optional[str] = None
    image_tag: Optional[str] = None
    error: Optional[str] = None
    branch: Optional[str] = None
    raw: Dict[str, Any] = field(default_factory=dict)

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Deployment":
        return cls(
            id=data.get("id", ""),
            service_id=data.get("serviceId", ""),
            status=data.get("status", ""),
            created_at=data.get("createdAt", ""),
            deploy_url=data.get("deployUrl"),
            commit_sha=data.get("commitSha"),
            commit_message=data.get("commitMessage"),
            image_tag=data.get("imageTag"),
            error=data.get("error"),
            branch=data.get("branch"),
            raw=data,
        )


@dataclass
class Service:
    id: str
    name: str
    type: str
    status: Optional[str] = None
    deploy_url: Optional[str] = None
    last_deployed_at: Optional[str] = None
    raw: Dict[str, Any] = field(default_factory=dict)

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Service":
        return cls(
            id=data.get("id", ""),
            name=data.get("name", ""),
            type=data.get("type", "web"),
            status=data.get("status"),
            deploy_url=data.get("deployUrl"),
            last_deployed_at=data.get("lastDeployedAt"),
            raw=data,
        )


@dataclass
class LogLine:
    timestamp: str
    message: str
    level: str = "info"
    service_id: Optional[str] = None


class AW3Error(Exception):
    """AW3 API error with status code and message."""

    def __init__(self, status_code: int, message: str, raw: Optional[Dict] = None):
        super().__init__(f"AW3 API error {status_code}: {message}")
        self.status_code = status_code
        self.message = message
        self.raw = raw or {}


# ── Main Client ───────────────────────────────────────────────────────────────


class AW3Client:
    """
    AW3 multi-cloud deployment control plane client.

    Args:
        base_url: AW3 API base URL (default: AW3_BASE_URL env var or https://app.aw3.host/api)
        token: API authentication token (default: AW3_TOKEN env var)
        timeout: Request timeout in seconds (default: 30)
        max_retries: Maximum number of retries for transient errors (default: 3)
    """

    TERMINAL_STATUSES = frozenset(["deployed", "failed", "cancelled", "rolled_back", "success"])

    def __init__(
        self,
        base_url: Optional[str] = None,
        token: Optional[str] = None,
        timeout: float = 30.0,
        max_retries: int = 3,
    ) -> None:
        self.base_url = (base_url or os.environ.get("AW3_BASE_URL", "https://app.aw3.host/api")).rstrip("/")
        self.token = token or os.environ.get("AW3_TOKEN", "")
        self.timeout = timeout
        self.max_retries = max_retries

        self._client = httpx.Client(
            base_url=self.base_url,
            timeout=timeout,
            headers=self._build_headers(),
        )

    def _build_headers(self) -> Dict[str, str]:
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "aw3-python-sdk/1.0.0",
        }
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers

    def _request(
        self,
        method: str,
        path: str,
        json_body: Optional[Dict] = None,
        params: Optional[Dict] = None,
    ) -> Dict[str, Any]:
        """Execute an HTTP request with retry logic."""
        last_error: Optional[Exception] = None

        for attempt in range(self.max_retries):
            try:
                response = self._client.request(
                    method=method,
                    url=path,
                    json=json_body,
                    params=params,
                )

                if response.status_code >= 400:
                    try:
                        error_data = response.json()
                    except Exception:
                        error_data = {}
                    message = error_data.get("error") or error_data.get("message") or response.text
                    raise AW3Error(response.status_code, message, error_data)

                if response.status_code == 204:
                    return {}

                return response.json()

            except AW3Error:
                raise
            except httpx.TimeoutException as e:
                last_error = e
                if attempt < self.max_retries - 1:
                    time.sleep(2 ** attempt)  # Exponential backoff
            except httpx.RequestError as e:
                last_error = e
                if attempt < self.max_retries - 1:
                    time.sleep(2 ** attempt)

        raise AW3Error(0, f"Request failed after {self.max_retries} attempts: {last_error}")

    # ── Deployments ───────────────────────────────────────────────────────────

    def deploy(
        self,
        service_id: str,
        commit_sha: Optional[str] = None,
        commit_message: Optional[str] = None,
        branch: Optional[str] = None,
        strategy: Optional[str] = None,
        canary_percent: Optional[int] = None,
        wait: bool = False,
        poll_interval: float = 2.0,
        timeout_minutes: float = 30.0,
    ) -> Deployment:
        """
        Deploy a service.

        Args:
            service_id: Service ID to deploy
            commit_sha: Git commit SHA to deploy
            commit_message: Commit message for this deployment
            branch: Git branch to deploy from
            strategy: Deployment strategy ('standard', 'blue-green', 'canary')
            canary_percent: Initial canary traffic percentage (0-100)
            wait: If True, poll until deployment completes
            poll_interval: Polling interval in seconds when wait=True
            timeout_minutes: Maximum time to wait in minutes

        Returns:
            Deployment object

        Example:
            deployment = client.deploy("my-api", commit_sha="abc123", wait=True)
            print(f"Status: {deployment.status}")
        """
        body: Dict[str, Any] = {"serviceId": service_id}
        if commit_sha:
            body["commitSha"] = commit_sha
        if commit_message:
            body["commitMessage"] = commit_message
        if branch:
            body["branch"] = branch
        if strategy:
            body["strategy"] = strategy
        if canary_percent is not None:
            body["canaryPercent"] = canary_percent

        data = self._request("POST", "/deployments", json_body=body)
        deployment = Deployment.from_dict(data.get("deployment", data))

        if wait:
            deadline = time.time() + timeout_minutes * 60
            while deployment.status not in self.TERMINAL_STATUSES:
                if time.time() > deadline:
                    raise TimeoutError(
                        f"Deployment {deployment.id} did not complete within {timeout_minutes} minutes"
                    )
                time.sleep(poll_interval)
                deployment = self.get_deployment(deployment.id)

        return deployment

    def get_deployment(self, deployment_id: str) -> Deployment:
        """Get a deployment by ID."""
        data = self._request("GET", f"/deployments/{deployment_id}")
        return Deployment.from_dict(data.get("deployment", data))

    def list_deployments(
        self,
        service_id: Optional[str] = None,
        limit: int = 20,
        status: Optional[str] = None,
    ) -> List[Deployment]:
        """List deployments, optionally filtered by service ID and status."""
        params: Dict[str, Any] = {"take": limit}
        if service_id:
            params["serviceId"] = service_id
        if status:
            params["status"] = status

        data = self._request("GET", "/deployments", params=params)
        items = data.get("deployments") or data.get("data") or []
        return [Deployment.from_dict(d) for d in items]

    def rollback(
        self,
        service_id: str,
        target_deployment_id: Optional[str] = None,
    ) -> Deployment:
        """
        Roll back a service to the previous (or specified) deployment.

        Args:
            service_id: Service ID to roll back
            target_deployment_id: Specific deployment to roll back to (optional)

        Returns:
            The rollback deployment record
        """
        # Find the latest deployment for this service to get its ID
        deployments = self.list_deployments(service_id=service_id, limit=2)
        if not deployments:
            raise AW3Error(404, f"No deployments found for service {service_id}")

        deploy_id = deployments[0].id
        body: Dict[str, Any] = {}
        if target_deployment_id:
            body["targetDeploymentId"] = target_deployment_id

        data = self._request("POST", f"/deployments/{deploy_id}/rollback", json_body=body)
        return Deployment.from_dict(data.get("deployment", data))

    # ── Logs ──────────────────────────────────────────────────────────────────

    def get_logs(
        self,
        service_id: str,
        deployment_id: Optional[str] = None,
        lines: int = 100,
    ) -> List[LogLine]:
        """
        Fetch the build/deploy log of a deployment.

        Args:
            service_id: Service the deployment belongs to
            deployment_id: Deployment to read; defaults to the service's latest deployment
            lines: Maximum number of (most recent) log lines to return

        Returns:
            List of LogLine objects
        """
        if not deployment_id:
            latest = self.list_deployments(service_id=service_id, limit=1)
            if not latest:
                return []
            deployment_id = latest[0].id

        data = self._request("GET", f"/deployments/{deployment_id}/logs")
        raw = data.get("logs") or ""
        raw_lines = raw.splitlines() if isinstance(raw, str) else [str(x) for x in raw]

        return [
            LogLine(timestamp="", message=line, level="info", service_id=service_id)
            for line in raw_lines[-lines:]
        ]

    def stream_logs(
        self,
        service_id: str,
        deployment_id: Optional[str] = None,
        follow: bool = True,
    ) -> Generator[LogLine, None, None]:
        """
        Stream logs for a service as a generator.

        Args:
            service_id: Service to stream logs for
            deployment_id: Specific deployment to stream logs for
            follow: If True, keep streaming new logs

        Yields:
            LogLine objects

        Example:
            for log in client.stream_logs("my-api"):
                print(f"[{log.timestamp}] {log.message}")
        """
        if not deployment_id:
            # Get the latest deployment ID
            deployments = self.list_deployments(service_id=service_id, limit=1)
            if deployments:
                deployment_id = deployments[0].id

        if not deployment_id:
            return

        # Try SSE streaming first
        sse_url = f"{self.base_url}/deployments/{deployment_id}/logs/stream"
        try:
            with httpx.stream(
                "GET",
                sse_url,
                headers=self._build_headers(),
                timeout=300.0,
            ) as response:
                if response.status_code == 200:
                    for line in response.iter_lines():
                        if line.startswith("data: "):
                            raw = line[6:]
                            try:
                                data = json.loads(raw)
                                yield LogLine(
                                    timestamp=data.get("timestamp", ""),
                                    message=data.get("message", raw),
                                    level=data.get("level", "info"),
                                    service_id=service_id,
                                )
                            except json.JSONDecodeError:
                                yield LogLine(timestamp="", message=raw)
                    return
        except Exception:
            pass

        # Fallback: poll get_logs
        seen_messages: set = set()
        while True:
            logs = self.get_logs(service_id, deployment_id)
            for log in logs:
                key = f"{log.timestamp}:{log.message}"
                if key not in seen_messages:
                    seen_messages.add(key)
                    yield log
            if not follow:
                break
            time.sleep(2)

    # ── Services ──────────────────────────────────────────────────────────────

    def list_services(
        self,
        project_id: Optional[str] = None,
        limit: int = 50,
    ) -> List[Service]:
        """
        List services.

        Args:
            project_id: Filter by project ID
            limit: Maximum number of services to return

        Returns:
            List of Service objects
        """
        params: Dict[str, Any] = {"take": limit}
        if project_id:
            params["projectId"] = project_id

        data = self._request("GET", "/services", params=params)
        items = data.get("services") or data.get("data") or []
        return [Service.from_dict(s) for s in items]

    def get_service(self, service_id: str) -> Service:
        """Get a service by ID."""
        data = self._request("GET", f"/services/{service_id}")
        return Service.from_dict(data.get("service", data))

    def get_status(self, service_id: str) -> Dict[str, Any]:
        """
        Get current deployment status and health for a service.

        Returns dict with keys: service, latestDeployment, health, providers
        """
        deployments = self.list_deployments(service_id=service_id, limit=1)
        latest = deployments[0] if deployments else None

        return {
            "serviceId": service_id,
            "status": latest.status if latest else "unknown",
            "deploymentId": latest.id if latest else None,
            "deployUrl": latest.deploy_url if latest else None,
            "lastDeployedAt": latest.created_at if latest else None,
        }

    # ── Context manager ───────────────────────────────────────────────────────

    def __enter__(self) -> "AW3Client":
        return self

    def __exit__(self, *args: Any) -> None:
        self.close()

    def close(self) -> None:
        """Close the HTTP client."""
        self._client.close()


__all__ = ["AW3Client", "Deployment", "Service", "LogLine", "AW3Error"]
__version__ = "1.0.0"
