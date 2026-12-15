import tempfile
import unittest
from pathlib import Path

import server


class AgentRuntimeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        base = Path(self.temp.name)
        server.db_path = lambda: base / "knowledge.sqlite3"

    def tearDown(self):
        self.temp.cleanup()

    def test_chunking_respects_limit(self):
        chunks = server.split_chunks(("important words " * 180))
        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(len(chunk) <= 1200 for chunk in chunks))

    def test_loop_digest_normalizes_whitespace_and_case(self):
        self.assertEqual(server.digest("Plan  STEP"), server.digest(" plan\nstep "))

    def test_index_and_lexical_search(self):
        result = server.index_document({
            "name": "Rainfall field notes",
            "content": "Heavy rainfall increases runoff. River levels can rise quickly after prolonged rain.",
        })
        self.assertGreater(result["chunks_indexed"], 0)
        hits = server.search_knowledge("river levels rise")
        self.assertTrue(hits)
        self.assertEqual(hits[0]["name"], "Rainfall field notes")

    def test_model_routes_default_to_free(self):
        for env_name in server.MODEL_ENV.values():
            self.assertNotIn(env_name, __import__("os").environ)
        self.assertEqual(server.model_for("planner"), "openrouter/free")
        self.assertEqual(server.model_for("reviewer"), "openrouter/free")


if __name__ == "__main__":
    unittest.main()
