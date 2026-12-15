import unittest
from app.custos import evolutivo, ross_heidecke
from app.estatistica import regressao


class TestV4(unittest.TestCase):
    def test_ross(self):
        self.assertAlmostEqual(ross_heidecke(10, 20, "c"), .375 + .625*.0252)
        with self.assertRaises(ValueError):
            ross_heidecke(-1, 20, "c")

    def test_evo(self):
        b = dict(area=10, custo_unitario=100, residual_pct=20, idade=10,
                 vida_util=20, estado="a", justificativa="ensaio")
        cfg = dict(terreno=dict(valor=100, justificativa="ensaio"),
                   benfeitorias=[b], comercializacao=dict(valor=1.1, justificativa="ensaio"))
        self.assertAlmostEqual(evolutivo(cfg)["valor"], 880)
        for key in ("area", "custo_unitario", "vida_util"):
            with self.assertRaises(ValueError):
                evolutivo({**cfg, "benfeitorias": [{**b, key: -1}]})
        with self.assertRaises(ValueError):
            evolutivo({**cfg, "comercializacao": {}})

    def test_qr(self):
        try:
            import numpy as np
            from scipy.stats import t
        except ImportError:
            self.skipTest("Referência independente requer numpy e scipy")
        x = np.column_stack([np.ones(12), np.arange(12), np.arange(12)**2])
        y = np.array([3, 6, 8, 5, 9, 13, 18, 26, 26, 36, 41, 47])
        r = regressao(y.tolist(), {"x": x[:,1].tolist(), "z": x[:,2].tolist()}, influencia=True)
        b = np.linalg.lstsq(x, y, rcond=None)[0]
        res = y - x@b
        cov = np.linalg.inv(x.T@x)*(res@res)/9
        np.testing.assert_allclose(b, r["coeficientes"])
        np.testing.assert_allclose(cov, r["covariancia"])
        se = np.sqrt(cov.diagonal())
        np.testing.assert_allclose(2*t.sf(abs(b/se),9), r["p_valores"], rtol=1e-6)
        np.testing.assert_allclose(b+t.ppf(.9,9)*se, np.array(r["intervalos_confianca"])[:,1])
        errs = []
        for i in range(12):
            keep = np.arange(12)!=i
            deleted = np.linalg.lstsq(x[keep], y[keep], rcond=None)[0]
            errs.append(y[i]-x[i]@deleted)
            h = x[i]@np.linalg.inv(x.T@x)@x[i]
            sigma = np.linalg.norm(y[keep]-x[keep]@deleted)/np.sqrt(8)
            inf = r["_influencia"][i]
            np.testing.assert_allclose(inf["dfbetas"], (b-deleted)/(sigma*np.sqrt(np.linalg.inv(x.T@x).diagonal())), atol=1e-9)
            self.assertAlmostEqual(inf["dffits"], x[i]@(b-deleted)/(sigma*np.sqrt(h)))
            self.assertAlmostEqual(r["alavancagem"][i],h)
            cook = np.linalg.norm(x@(b-deleted))**2/(3*(res@res)/9)
            self.assertAlmostEqual(r["distancia_cook"][i],cook)
        self.assertAlmostEqual(sum(np.square(errs)), r["validacao_loo"]["press"])

    def test_excel(self):
        import io
        import zipfile
        import xml.etree.ElementTree as ET
        from app.xlsx_min import gerar_xlsx
        aba = dict(nome="Orça", total_orca=True, cabecalho=list("ABCDEFGHI"),
                   linhas=[["", "=1+1", "m", 2, "001", "Teste", 10, "Confirmado"],
                           ["", "Outros", "m", 3, "", "", None, "Pendente"]])
        with zipfile.ZipFile(io.BytesIO(gerar_xlsx([aba]))) as doc:
            root = ET.fromstring(doc.read("xl/worksheets/sheet1.xml"))
            formulas = root.findall(".//{*}f")
            self.assertEqual(len(formulas), 1)
            self.assertIn("D2*G2", formulas[0].text)

    def test_cache_referencia(self):
        import time
        from unittest.mock import patch
        from fastapi.testclient import TestClient
        from app.main import app, _CACHE_CUB, _CACHE_SINAPI
        client = TestClient(app)
        cub = dict(uf="PE", mes="2026-01", projetos={"R8-N": 2, "GI": 1})
        ibge = dict(uf="PE", meses=[dict(mes="2026-01", valor=1), dict(mes="2026-02", valor=2)])
        with patch.dict(_CACHE_CUB, {"PE": (time.time(), cub)}), patch.dict(_CACHE_SINAPI, {"PE": (time.time(), ibge)}):
            for tipo in ("cub", "sinapi"):
                url = "/api/custos/"+tipo+"?uf=PE"
                self.assertEqual(client.get(url+"&competencia=2026-13").status_code,422)
                self.assertEqual(client.get(url+"&competencia=2026-03").status_code,404)
                self.assertEqual(client.get(url+"&competencia=2026-01").status_code,200)
            self.assertEqual(len(client.get(url+"&competencia=2026-01").json()["meses"]),1)
            self.assertEqual(len(client.get(url).json()["meses"]),2)
            url = "/api/custos/cub?uf=PE"
            self.assertEqual(client.get(url+"&projeto=GI").json()["projetos"],{"GI":1})
            self.assertEqual(client.get(url+"&projeto=XYZ").status_code,404)

    def test_rotulo_nao_e_inferido(self):
        from app.cub import ler_tabela
        inferred, nao = [], []
        out = ler_tabela("R-8 1.000,00 R-8 1.500,00 R-8 2.000,00 GI 1.200,00", inferidos=inferred, nao_identificados=nao)
        self.assertEqual(inferred, [])
        self.assertEqual(out, {"GI": 1200.0})
        self.assertEqual(nao, ["R8"])
