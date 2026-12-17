import json
from datetime import date
from pathlib import Path
from scripts.verificar_videoaulas import audit
v=json.loads(Path("static/videoaulas.json").read_text())[0]
day=date.fromisoformat(v["reviewed"])
assert audit([v],day,None,lambda *_:dict(title=v['title'],html='player'))[0]['issues']==[]
assert audit([v],day,'x',lambda *_:dict(items=[]))[0]['issues']
def restricted(*args):
    return dict(items=[dict(id=v["id"],status=dict(embeddable=False,privacyStatus="private"),
       contentDetails=dict(regionRestriction=dict(blocked=['BR']),duration='PT2M'),
       snippet=dict(title='alterado'))])
assert len(audit([v],date(2027,4,10),'x',restricted)[0]['issues'])==6
print('Verificação parcial, ausência e restrições conferidas')
