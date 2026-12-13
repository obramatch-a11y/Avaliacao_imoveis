"""Curvas condicionais. Os dados são os da matriz efetivamente ajustada."""
import math
from .estatistica import t_ppf


def curvas(mat, modelo, variaveis, alvo):
    from .modelagem import _transforma, _inverte, _inverte_intervalo
    linhas = mat["linhas"]
    nomes = modelo["nomes"][1:]
    ytr = mat["dependente"]["transformacao"]
    beta = modelo["coeficientes"]
    cov = modelo["covariancia"]
    crit = t_ppf((1 + modelo["nivel_confianca"]) / 2, modelo["gl_residuos"])
    media = {nome: math.fsum(l["x"][nome] for l in linhas)/len(linhas) for nome in nomes}
    resultado = {}
    for rotulo, base in [("media",media), ("avaliando",alvo)]:
        if base is None:
            continue
        vet = [1.] + [float(base[n]) for n in nomes]
        dot = lambda a,b: math.fsum(x*y for x,y in zip(a,b))
        cv = [dot(row,vet) for row in cov]
        var0, eta = dot(cv,vet),dot(beta,vet)
        series = []
        for i,c in enumerate(mat["colunas"],1):
            if c["tipo"] not in ("continua","discreta","dicotomica","geografica"):
                continue
            v = variaveis[c["origem"]]
            tr = v.get("transformacao","nenhuma")
            vals = sorted(set(row["xraw"][c["nome"]] for row in linhas))
            lo,hi = vals[0],vals[-1]
            if tr in ("inversa","quadrado") and lo <= 0:
                continue
            discrete = c["tipo"] in ("discreta","dicotomica")
            grid = vals[::max(1,math.ceil(len(vals)/60))] + [hi] if discrete else [lo+(hi-lo)*j/40 for j in range(41)]
            try:
                ref = _inverte(vet[i],tr)
                if ref is None:
                    continue
                if not discrete and lo <= ref <= hi:
                    grid.append(ref)
                pts = []
                for x in sorted(set(grid)):
                    delta = _transforma(x,tr)-vet[i]
                    z = eta + beta[i]*delta
                    var = math.fsum([var0,2*delta*cv[i],delta**2*cov[i][i]])
                    if var < -1e-10*max(abs(var0),1e-30):
                        break
                    half = crit*math.sqrt(max(0,var))
                    y = _inverte(z,ytr)
                    if y is None or not math.isfinite(y) or (ytr=="inversa" and z<=0):
                        break
                    ci = _inverte_intervalo([z-half,z+half],ytr)
                    pts.append([x,y,*ci])
                else:
                    elasticity = None
                    if not discrete and lo<=ref<=hi and ref>0 and (eta>0 or ytr=="ln"):
                        dx = {"nenhuma":1,"ln":1/ref,"raiz":.5/math.sqrt(ref),"quadrado":2*ref,"inversa":-1/ref**2}[tr]
                        dy_over_y = 1 if ytr=="ln" else {"nenhuma":1/eta,"raiz":2/eta,"quadrado":.5/eta,"inversa":-1/eta}[ytr]
                        elasticity = beta[i]*ref*dx*dy_over_y
                    if all(math.isfinite(t) for pt in pts for t in pt if t is not None):
                        series.append(dict(nome=c["nome"],unidade=v.get("unidade",""),pontos=pts,
                                           referencia=ref,discreta=discrete,elasticidade=elasticity))
            except (ValueError, OverflowError, ZeroDivisionError):
                continue
        resultado[rotulo] = series
    return resultado
