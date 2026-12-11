# Copyright 2026 Robert Domondon. SPDX-License-Identifier: Apache-2.0
"""Keep the VNC ICU showcase self-contained when navigation or assets change."""

import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
SHOWCASE = ROOT / "pages" / "vnc-icu-competency-showcase"


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.navigation = []
        self.resources = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        for attr, value in attrs.items():
            if value is None:
                continue
            if (tag in {"a", "area"} and attr == "href") or attr in {"action", "formaction"}:
                self.navigation.append(value)
            elif attr in {"href", "src", "poster"} or (tag == "object" and attr == "data"):
                self.resources.append(value)
            elif attr in {"srcset", "imagesrcset"}:
                self.resources.extend(item.split()[0] for item in value.split(",") if item.strip())
        if tag == "base" and "href" in attrs:
            raise AssertionError("A base href changes how page fragments resolve")
        if tag == "meta" and attrs.get("http-equiv", "").lower() == "refresh":
            raise AssertionError("The showcase must not automatically navigate away")


class ShowcaseTest(unittest.TestCase):
    def setUp(self):
        self.index = SHOWCASE / "index.html"
        self.refs = References()
        self.refs.feed(self.index.read_text(encoding="utf-8"))
        self.refs.close()

    def test_navigation_stays_in_document(self):
        for target in self.refs.navigation:
            with self.subTest(target=target):
                self.assertTrue(target.startswith("#"), "Expected a same-document fragment")
                self.assertIn(unquote(target[1:]), self.refs.ids, "Missing fragment destination")

    def test_assets_are_local_and_present(self):
        resources = [(self.index, value) for value in self.refs.resources]
        for css in SHOWCASE.rglob("*.css"):
            stylesheet = css.read_text(encoding="utf-8")
            references = re.findall(r"""url\(\s*['"]?([^'")]+)['"]?\s*\)""", stylesheet, re.I)
            references += re.findall(r"""@import\s+['"]([^'"]+)['"]""", stylesheet, re.I)
            resources.extend((css, value.strip()) for value in references)
        for source, value in resources:
            with self.subTest(source=source.name, resource=value):
                if value.startswith("#") or value.startswith("data:"):
                    continue
                url = urlsplit(value)
                self.assertFalse(url.scheme or url.netloc or "\\" in value, "Expected a local asset")
                path = unquote(url.path)
                asset = (ROOT / path.lstrip("/") if path.startswith("/") else source.parent / path).resolve()
                self.assertIn(SHOWCASE, asset.parents, "Resource escapes the showcase directory")
                self.assertTrue(asset.is_file(), "Missing showcase asset")


if __name__ == "__main__":
    unittest.main()
