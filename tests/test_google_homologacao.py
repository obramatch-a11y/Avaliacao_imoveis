"""Verificações isoladas do perfil de implantação Google, sem rede/cloud."""
import json
import os
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]

class GoogleHomologacao(unittest.TestCase):
    def test_hosting_publica_apenas_static_e_repassa_dinamico(self):
        config = json.loads((ROOT / "deploy/google/firebase.json").read_text())["hosting"]
        self.assertEqual(config["public"], "public")
        self.assertEqual(config["rewrites"], [{"source": "**", "run": {
            "serviceId": "obramatch-avalia-homolog", "region": "us-central1"}}])
        subprocess.run([sys.executable, "deploy/google/preparar_hosting.py"], cwd=ROOT, check=True)
        public = ROOT / "deploy/google/public"
        self.assertEqual({p.name for p in public.iterdir()}, {"static"})
        self.assertTrue((public / "static/professor.html").is_file())
        self.assertTrue((public / "static/competencias.html").is_file())
        self.assertFalse((public / "app").exists())

    def test_porta_dinamica_preserva_render(self):
        docker = (ROOT / "Dockerfile").read_text()
        self.assertIn("${PORT:-8000}", docker)
        self.assertIn("exec uvicorn", docker)

    def test_cookie_opt_in_e_sessao_existente(self):
        for flag, expected in [("0", "ie_sessao"), ("1", "__session")]:
            env = {**os.environ, "OBRAMATCH_FIREBASE_HOSTING": flag}
            result = subprocess.check_output(
                [sys.executable, "-c", "from app.conta import COOKIE; print(COOKIE)"],
                env=env, cwd=ROOT, text=True)
            self.assertEqual(result.strip(), expected)

    def test_http_homologacao_cache_e_versao(self):
        env = {**os.environ, "OBRAMATCH_FIREBASE_HOSTING": "1",
               "RENDER_GIT_COMMIT": "", "RENDER_SERVICE_NAME": "",
               "APP_GIT_COMMIT": "a" * 40, "K_SERVICE": "homolog"}
        script = """
from fastapi.testclient import TestClient
from app.main import app
c = TestClient(app)
assert c.get('/healthz').json() == {'ok': True}
assert c.get('/auth/config').headers['cache-control'] == 'private, no-store'
assert c.get('/versao').json() == {'commit': 'a'*40, 'servico': 'homolog'}
assert c.get('/static/professor.html').status_code == 200
assert c.get('/static/competencias.html').status_code == 200
"""
        subprocess.run([sys.executable, "-c", script], env=env, cwd=ROOT, check=True)

if __name__ == "__main__":
    unittest.main()
