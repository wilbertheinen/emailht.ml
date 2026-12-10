#!/usr/bin/env python3
"""Verify the Pages artifact and the generated catalog's isolation and provenance."""

import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess

from check_source_security import HTMLReview, secrets, sensitive_path


SITE_HOSTS = {
    "fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com",
    "email.geeks.chat", "emailmarkup.org", "parcel.io",
}
PUBLIC_TYPES = {
    ".css", ".gif", ".html", ".ico", ".jpeg", ".jpg", ".js", ".json", ".manifest",
    ".map", ".png", ".txt", ".webp", ".woff", ".woff2", ".xml",
}
PUBLIC_ROOT_FILES = {"CNAME", "README.md"}
INTERNAL_NAMES = {"agents.md", "gemfile", "gemfile.lock", "scripts", "vendor", "_site"}
PREVIEW_CSP = {
    "default-src": ["'none'"],
    "script-src": ["'none'"],
    "form-action": ["'none'"],
    "base-uri": ["'none'"],
    "style-src": ["'unsafe-inline'", "https://fonts.googleapis.com"],
    "font-src": ["https://fonts.gstatic.com"],
    "img-src": ["data:", "https://picsum.photos", "https://fastly.picsum.photos"],
}
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
SOURCE_FILE = re.compile(r"(?:start|object(?:0[1-9]|1[0-8])[ab]?)\.html")


class PublicationHTMLReview(HTMLReview):
    def handle_starttag(self, tag, attributes):
        names = [name for name, _ in attributes]
        if len(set(names)) != len(names):
            self.issues.append("ambiguous duplicate HTML attribute")
        super().handle_starttag(tag, attributes)


def parse_html(text, **options):
    review = PublicationHTMLReview(**options)
    review.feed(text)
    review.close()
    return review


def csp_matches(review, expected):
    tags = review.tags
    policies = [attrs for tag, attrs in tags if tag == "meta"
                and attrs.get("http-equiv", "").lower() == "content-security-policy"]
    if len(policies) != 1 or review.head_policies != policies:
        return False
    # The policy must be processed in the head, before any resource-bearing element.
    head = next((index for index, (tag, _) in enumerate(tags) if tag == "head"), -1)
    policy = next(index for index, (_, attrs) in enumerate(tags) if attrs is policies[0])
    if head < 0 or policy <= head or any(
        tag != "meta" or "http-equiv" in attrs or "charset" not in attrs
        for tag, attrs in tags[head + 1:policy]
    ):
        return False
    directives = [directive.split() for directive in policies[0].get("content", "").split(";")
                  if directive.strip()]
    return len(directives) == len(expected) and {
        directive[0]: sorted(directive[1:]) for directive in directives
    } == {name: sorted(values) for name, values in expected.items()}


def preview_issues(document, mode):
    wrapper = parse_html(document)
    issues = list(wrapper.issues)
    frames = [attrs for tag, attrs in wrapper.tags if tag == "iframe"]
    allowed_wrapper_tags = {"html", "head", "meta", "title", "style", "body", "iframe"}
    if any(tag not in allowed_wrapper_tags or any(key.startswith("on") for key in attrs)
           or (tag == "meta" and attrs.get("http-equiv", "").lower() == "refresh")
           for tag, attrs in wrapper.tags):
        issues.append("unexpected active content in standalone preview")
    if not csp_matches(wrapper, {**PREVIEW_CSP, "frame-src": ["'self'"]}):
        issues.append("missing or changed standalone CSP")
    if not no_referrer(wrapper.tags):
        issues.append("standalone preview is missing the no-referrer policy")
    if len(frames) != 1:
        return [*issues, "standalone preview must contain a single iframe"]
    frame = frames[0]
    if set(frame) != {"title", "sandbox", "referrerpolicy", "srcdoc"} or (
        frame["sandbox"] != "" or frame["referrerpolicy"] != "no-referrer" or not frame["title"]
    ):
        issues.append("standalone iframe has unexpected sandbox or attributes")
    inside = parse_html(frame.get("srcdoc", ""), preview=True)
    issues.extend(inside.issues)
    if not csp_matches(inside, PREVIEW_CSP):
        issues.append("missing or changed srcdoc CSP")
    if not no_referrer(inside.tags):
        issues.append("srcdoc is missing the no-referrer policy")
    if not any(tag == "html" and attrs.get("data-preview-mode") == mode for tag, attrs in inside.tags):
        issues.append("preview mode does not match the route")
    if any(tag == "a" and (not attrs.get("href", "#").startswith("#")
                          or {"target", "download"}.intersection(attrs)) for tag, attrs in inside.tags):
        issues.append("preview permits non-fragment navigation or downloads")
    return issues


def no_referrer(tags):
    policies = [attrs.get("content") for tag, attrs in tags
                if tag == "meta" and attrs.get("name", "").lower() == "referrer"]
    return policies == ["no-referrer"]


class Highlight(HTMLParser):
    def __init__(self):
        super().__init__()
        self.valid = True
        self.text = []

    def handle_starttag(self, tag, attrs):
        self.valid &= tag == "span" and len(attrs) == 1 and attrs[0][0] == "class" and bool(
            re.fullmatch(r"[a-z0-9_-]+", attrs[0][1] or "")
        )

    def handle_endtag(self, tag):
        self.valid &= tag == "span"

    def handle_data(self, data):
        self.text.append(data)

    def handle_comment(self, data):
        self.valid = False

    def handle_decl(self, decl):
        self.valid = False

    def handle_pi(self, data):
        self.valid = False


def check_variant(root, source, paths, name):
    findings = []
    raw = source.read_bytes()
    downloads = root / paths["download_path"]
    if downloads.read_bytes() != raw:
        findings.append("plain-text download differs from the reviewed source")
    legacy = parse_html(downloads.with_suffix(".html").read_text())
    links = [attrs for tag, attrs in legacy.tags if tag == "a"]
    legacy_attributes = {
        "html": {"lang": "nl"}, "title": {}, "p": {},
    }
    legacy_metas = [{"charset": "utf-8"}, {"name": "robots", "content": "noindex"}]
    if legacy.issues or links != [{"href": f"{name}.txt", "download": f"{name}.html"}] or any(
        attrs not in legacy_metas if tag == "meta" else
        tag != "a" and (tag not in legacy_attributes or attrs != legacy_attributes[tag])
        for tag, attrs in legacy.tags
    ):
        findings.append("legacy download route is not an inert link to its text file")
    highlight = Highlight()
    highlight.feed((root / paths["highlight_path"]).read_text())
    highlight.close()
    if not highlight.valid or "".join(highlight.text).encode() != raw:
        findings.append("syntax highlighting contains unexpected markup or changes the source text")
    for mode, key in [("light", "preview_path"), ("dark", "dark_preview_path")]:
        findings.extend(f"{mode}: {issue}" for issue in preview_issues((root / paths[key]).read_text(), mode))
    return findings


def check_catalog(root, moby, revision):
    catalog = json.loads((root / "catalog.json").read_text())
    actual_revision = subprocess.check_output(
        ["git", "-C", str(moby), "rev-parse", "HEAD"], text=True
    ).strip()
    if (not re.fullmatch(r"[0-9a-f]{40}", revision)
            or catalog["source_revision"] != revision or actual_revision != revision
            or catalog["source_dirty"] is not False
            or catalog["source_repository"] != "https://github.com/wilbertheinen/Moby-Dick"):
        return ["catalog provenance does not match the reviewed Moby-Dick commit"]
    issues = []
    expected = {"index.html", "catalog.json", "LICENSE.txt"}
    expected_sources = {"start.html", *(file.name for file in moby.glob("object*.html"))}
    checked_sources = set()
    for entry in catalog["entries"]:
        for variant in entry["variants"]:
            source = variant["source"]
            if not all(SLUG.fullmatch(item) for item in (entry["id"], variant["id"])) or (
                not SOURCE_FILE.fullmatch(source) or source in checked_sources or (moby / source).is_symlink()
            ):
                issues.append("unexpected or repeated catalog source or ID")
                continue
            checked_sources.add(source)
            name = f'{entry["id"]}--{variant["id"]}'
            paths = {
                "download_path": f"downloads/{name}.txt",
                "preview_path": f"previews/{name}.html",
                "dark_preview_path": f"previews/dark/{name}.html",
                "highlight_path": f"highlighted/{name}.html",
            }
            expected.update([*paths.values(), f"downloads/{name}.html"])
            if any(variant[key] != path for key, path in paths.items()):
                issues.append(f"{name}: catalog URL is outside its expected route")
                continue
            issues.extend(f"{name}: {issue}" for issue in check_variant(root, moby / source, paths, name))
    actual = {file.relative_to(root).as_posix() for file in root.rglob("*") if file.is_file()}
    if not expected_sources or checked_sources != expected_sources or actual != expected:
        issues.append("catalog source or output inventory does not match")
    return issues


def check_artifact(root):
    issues = []
    files = 0
    for file in root.rglob("*"):
        relative = file.relative_to(root)
        if file.is_symlink() or sensitive_path(relative) or any(
            part.startswith(".") or part.lower() in INTERNAL_NAMES for part in relative.parts
        ):
            issues.append(f"{relative}: internal file or symlink in Pages artifact")
            continue
        if file.is_dir():
            continue
        files += 1
        if not file.is_file() or (
            relative.as_posix() not in PUBLIC_ROOT_FILES and file.suffix.lower() not in PUBLIC_TYPES
        ):
            issues.append(f"{relative}: unexpected publication file type")
            continue
        data = file.read_bytes()
        issues.extend(f"{relative}: {label}" for label in secrets(data))
        # Catalog routes are validated individually. The catalog landing page uses the site policy.
        if relative.parts[0] == "email-component-library" and len(relative.parts) > 2:
            continue
        review = HTMLReview(hosts=SITE_HOSTS)
        if file.suffix == ".html":
            review.feed(data.decode())
            review.close()
        if file.suffix == ".css":
            review.css(data.decode())
        issues.extend(f"{relative}: {issue}" for issue in set(review.issues))
    script = (root / "js/email-component-library.js").read_text()
    if not re.search(
        r'preview\.setAttribute\("sandbox", ""\);\s*preview\.referrerPolicy = "no-referrer";\s*preview\.src = url;',
        script,
    ) or re.search(r"\b(?:allow-same-origin|allow-scripts|contentDocument|contentWindow)\b", script):
        issues.append("catalog script no longer applies the expected iframe sandbox before loading")
    return files, issues


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("artifact", type=Path)
    parser.add_argument("moby_checkout", type=Path)
    parser.add_argument("reviewed_revision")
    args = parser.parse_args()
    try:
        count, issues = check_artifact(args.artifact)
        # Do not dereference catalog paths if the artifact already contains disallowed files.
        if not issues:
            issues = check_catalog(args.artifact / "email-component-library", args.moby_checkout, args.reviewed_revision)
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError):
        raise SystemExit("Pages artifact or catalog is missing, malformed or unreadable") from None
    if issues:
        raise SystemExit("\n".join(sorted(set(issues))))
    print(f"Publication security checks passed for {count} files and all catalog variants")


if __name__ == "__main__":
    main()
