"""URL checks for the newsletter renderer."""
import unittest

from fetch import is_safe_url
from render import _http_url


class SafeUrlTests(unittest.TestCase):
    def test_accepts_public_http_links(self):
        self.assertTrue(is_safe_url("https://example.com/a"))
        self.assertTrue(is_safe_url("http://example.com/a?b=1&c=2"))

    def test_rejects_scriptable_or_broken_links(self):
        for url in (
            "",
            "javascript:alert(1)",
            "JavaScript:alert(1)",
            "data:text/html,hi",
            "https://example.com/\"onclick=alert(1)",
            "https://example.com/<x>",
            "//example.com",
            "file:///etc/passwd",
            None,
        ):
            self.assertFalse(is_safe_url(url), url)

    def test_template_filter_neutralises_bad_links(self):
        self.assertEqual(_http_url("javascript:alert(1)"), "#")
        self.assertEqual(_http_url("https://example.com/a"), "https://example.com/a")


if __name__ == "__main__":
    unittest.main()
