"""Referência independente via mínimos quadrados e reajustes explícitos."""
import json
import subprocess
import pytest

np = pytest.importorskip("numpy")


def test_vinte_experimentos():
    code = """const o=require('./static/oficina-v7');
    console.log(JSON.stringify(o.experiments.map((e,i)=>({...o.scenario(i),extra:!!e[4],target:e[5]||85}))))"""
    cases = json.loads(subprocess.check_output(["node", "-e", code]))
    assert len(cases) == 20
    for item in cases:
        for raw, label in [('before', 'A'), ('rows', 'B')]:
            rows, result = item[raw], item[label]
            y = np.array([r['total'] for r in rows])
            x = np.array([[1, r['area'], r['z']] for r in rows], dtype=float)
            if label == 'A' or not item['extra']:
                x = x[:, :2]
            n, p = x.shape
            beta = np.linalg.lstsq(x, y, rcond=None)[0]
            residual = y - x @ beta
            rss = residual @ residual
            r2 = 1 - rss / np.sum((y-y.mean())**2)
            assert result['r2'] == pytest.approx(r2)
            assert result['adj'] == pytest.approx(1-(1-r2)*(n-1)/(n-p))
            assert result['b'] == pytest.approx(beta[1])
            assert result['t'] == pytest.approx(beta[1]/np.sqrt(rss/(n-p)*np.linalg.inv(x.T@x)[1,1]))
            errors = []
            for j in range(n):
                keep = np.arange(n) != j
                b = np.linalg.lstsq(x[keep], y[keep], rcond=None)[0]
                errors.append(y[j]-x[j]@b)
                assert result['points'][j]['e'] == pytest.approx(residual[j])
            assert result['cook'] == pytest.approx(np.sum((x@(beta-b))**2)/(p*rss/(n-p)))
            assert result['rmse'] == pytest.approx(np.sqrt(np.mean(np.square(errors))))
