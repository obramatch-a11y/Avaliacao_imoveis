import os,time,json,hashlib
from fastapi.testclient import TestClient
from app.main import app
client=TestClient(app)
for n in (8,48,1000):
 r=[dict(id=i+1,area=50+i%50,preco=200000+3200*(i%50)+((i*37)%19)*1000) for i in range(n)]
 payload=dict(registros=r,variaveis=[dict(campo="preco",nome="Preço",tipo="continua",papel="dependente"),dict(campo="area",nome="Área",tipo="continua",papel="independente")],avaliando={"Área":75},nivel_confianca=0.8,graficos=True)
 t=time.perf_counter()
 res=client.post("/api/modelo",json=payload)
 j=res.json()
 assert res.status_code==200,str(j)[:130]
 print(n,round((time.perf_counter()-t)*1000,1),hashlib.sha256(json.dumps(j,sort_keys=True).encode()).hexdigest(),j['modelo']['r2'])
