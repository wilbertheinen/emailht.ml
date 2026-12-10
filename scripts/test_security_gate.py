#!/usr/bin/env python3
"""Regression tests for the publication policy using inert fixtures."""

import html
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

from check_publication_security import PREVIEW_CSP, check_artifact, check_variant, preview_issues
from check_source_security import HTMLReview, secrets, sensitive_path


ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = ROOT / ".github/workflows/publish-email-component-library.yml"
WORKFLOW_CHECK = ROOT / "scripts/check_workflow_security.rb"


def csp(policy):
    directives = "; ".join(" ".join([directive, *values]) for directive, values in policy.items())
    return f'<meta http-equiv="Content-Security-Policy" content="{directives}">'


def preview(*, sandbox='sandbox=""', policy=PREVIEW_CSP, body=""):
    referrer = '<meta name="referrer" content="no-referrer">'
    inner = f'<html data-preview-mode="light"><head>{csp(policy)}{referrer}</head><body>{body}</body></html>'
    outer = csp({**PREVIEW_CSP, "frame-src": ["'self'"]})
    return f'''<html><head>{outer}{referrer}</head><body>
      <iframe title="Voorbeeld" {sandbox} referrerpolicy="no-referrer" srcdoc="{html.escape(inner)}"></iframe>
      </body></html>'''


class SecurityGateTests(unittest.TestCase):
    def test_baseline_preview_is_accepted(self):
        self.assertEqual(preview_issues(preview(body='<a href="#demo">Voorbeeld</a>'), "light"), [])

    def test_missing_or_permissive_sandbox_is_rejected(self):
        for sandbox in ("", 'sandbox="allow-same-origin"'):
            with self.subTest(sandbox=sandbox):
                self.assertIn("standalone iframe has unexpected sandbox or attributes",
                              preview_issues(preview(sandbox=sandbox), "light"))

    def test_csp_outside_the_head_is_rejected(self):
        wrapper = preview().replace("<head>", "<head></head>", 1)
        self.assertIn("missing or changed standalone CSP", preview_issues(wrapper, "light"))

    def test_duplicate_sandbox_is_rejected(self):
        wrapper = preview(sandbox='sandbox="allow-same-origin" sandbox=""')
        self.assertIn("ambiguous duplicate HTML attribute", preview_issues(wrapper, "light"))

    def test_weakened_csp_is_rejected(self):
        policy = {**PREVIEW_CSP, "img-src": ["https:"]}
        self.assertIn("missing or changed srcdoc CSP", preview_issues(preview(policy=policy), "light"))

    def test_preview_rejects_unreviewed_external_resource_and_navigation(self):
        findings = preview_issues(preview(body='<img src="https://example.invalid/a.png"><a href="/elsewhere">Link</a>'), "light")
        self.assertIn("resource outside the HTTPS allowlist", findings)
        self.assertIn("preview permits non-fragment navigation or downloads", findings)

    def test_outlook_conditional_resource_is_checked(self):
        review = HTMLReview(preview=True)
        review.feed('<!--[if mso]><v:imagedata src="https://example.invalid/a.png"><![endif]-->')
        self.assertIn("resource outside the HTTPS allowlist", review.issues)

    def test_sensitive_source_is_reported_by_label(self):
        marker = b"gh" + b"p_" + b"z" * 36
        self.assertEqual(secrets(marker), ["GitHub token"])
        self.assertTrue(sensitive_path(Path("fixtures/.env.production")))

    def test_internal_artifact_and_incorrect_download_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "scripts").mkdir()
            (root / "scripts/private.html").write_text("<p>Internal instructions</p>")
            (root / "js").mkdir()
            (root / "js/email-component-library.js").write_bytes(
                (ROOT / "js/email-component-library.js").read_bytes()
            )
            _, findings = check_artifact(root)
            self.assertIn("scripts/private.html: internal file or symlink in Pages artifact", findings)

            source = root / "start.html"
            source.write_text("<p>Original</p>")
            paths = {
                "download_path": "demo.txt", "highlight_path": "highlighted.html",
                "preview_path": "light.html", "dark_preview_path": "dark.html",
            }
            (root / "demo.txt").write_text("<p>Changed</p>")
            (root / "demo.html").write_text("<p>Rendered source instead of download link</p>")
            (root / "highlighted.html").write_text(html.escape(source.read_text()))
            (root / "light.html").write_text(preview())
            (root / "dark.html").write_text(preview().replace("light", "dark"))
            findings = check_variant(root, source, paths, "demo")
            self.assertIn("plain-text download differs from the reviewed source", findings)
            self.assertIn("legacy download route is not an inert link to its text file", findings)

    def test_unreviewed_source_revision_is_rejected(self):
        result = subprocess.run(
            ["ruby", str(WORKFLOW_CHECK), "--revision", str(WORKFLOW)],
            env={**os.environ, "REQUESTED_MOBY_REVISION": "1" * 40},
            capture_output=True, text=True, check=False,
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("differs from the reviewed workflow pin", result.stderr)

    def test_unpinned_action_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            (Path(directory) / "security.yml").write_text("""
'on': pull_request
permissions: { contents: read }
jobs:
  scan:
    steps:
      - uses: actions/checkout@v4
        with: { persist-credentials: false }
""")
            result = subprocess.run(
                ["ruby", str(WORKFLOW_CHECK), directory], capture_output=True, text=True, check=False,
            )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("not pinned to a full commit SHA", result.stderr)

    def test_upload_cannot_bypass_build_status(self):
        with tempfile.TemporaryDirectory() as directory:
            (Path(directory) / WORKFLOW.name).write_text(
                WORKFLOW.read_text().replace("needs: build", "needs: bypass")
            )
            result = subprocess.run(
                ["ruby", str(WORKFLOW_CHECK), directory], capture_output=True, text=True, check=False,
            )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("deployment must depend on the gated build", result.stderr)


if __name__ == "__main__":
    unittest.main()
