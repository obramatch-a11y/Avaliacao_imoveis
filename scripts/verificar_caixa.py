"""PYTHONPATH=. python scripts/verificar_caixa.py AAAA-MM caminho.zip > cobertura.json"""
import hashlib, json, sys, io
from pathlib import Path
from zipfile import ZipFile
import openpyxl
from app.sinapi_caixa import UFS, workbook, references, extract, url

def verify(month, data):
    book = workbook(data, month)
    z=ZipFile(io.BytesIO(data))
    path=next(x for x in z.namelist() if "Refer" in x)
    other=openpyxl.load_workbook(io.BytesIO(z.read(path)), read_only=True, data_only=False)
    report={"competencia":month,"url":url(month),"sha256":hashlib.sha256(data).hexdigest(),"abas":{}}
    for sheet in ('CSD','CCD','CSE','ISD','ICD','ISE'):
        attributed=dict.fromkeys(UFS,0)
        counts=dict.fromkeys(UFS,0)
        reader=other[sheet].iter_rows(values_only=True)
        head=[next(reader) for _ in range(10)]
        pos=[head[8 if sheet.startswith('C') else 9].index(u) for u in UFS]
        n=0
        for code,desc,unit,group,values,shares in references(book,sheet,month,UFS):
            row=next(reader)
            expected=str(row[1]).split(',')[-1].rstrip(')')
            assert code==expected and unit==row[3] and desc==row[2],(sheet,n,code,expected)
            for i,u in enumerate(UFS):
                val=row[pos[i]]
                assert values[i]==(val or None),(sheet,code,u,val,values[i])
                if sheet.startswith("C"):
                    assert row[pos[i]+1]==shares[i],(sheet,code,u,row[pos[i]+1],shares[i])
                    attributed[u]+=bool(values[i] and shares[i])
                counts[u]+=values[i] is not None
            n+=1
        assert not any(r[1] for r in reader)
        report["abas"][sheet]={"linhas":n,"precos_disponiveis":counts}
        if sheet.startswith("C"):report["abas"][sheet]["com_preco_e_AS_nao_nulo"]=attributed
    links=extract(data,month,'PE','SD','A')
    rows=[r for r in other['Analítico'].iter_rows(min_row=11,values_only=True) if r[2]]
    assert len(rows)==len(links)
    for (parent,kind,code,coef),r in zip(links,rows):
        assert [parent,kind,code,coef]==[str(r[1]),r[2],str(r[3]),r[6]]
    report.update(itens=len(links),coeficientes_zero=sum(r[3]==0 for r in links))
    return report
if __name__=='__main__':
    print(json.dumps(verify(sys.argv[1],Path(sys.argv[2]).read_bytes()),indent=2))
