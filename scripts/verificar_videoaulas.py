"""Read-only YouTube status audit. Never rewrites or approves a lesson."""
import json, os, re, sys
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError

def fetch(endpoint, params):
    req = Request(endpoint + "?" + urlencode(params), headers={"Accept":"application/json"})
    with urlopen(req, timeout=12) as r:
        return json.load(r)

def audit(items, today, key=None, get=fetch):
    report = []
    metadata = {}
    if not all(re.fullmatch(r'[A-Za-z0-9_-]{11}', v['id']) for v in items):
        raise ValueError("ID inválido")
    if key:
        for i in range(0, len(items), 50):
            try:
                data = get("https://www.googleapis.com/youtube/v3/videos", {
                    "key":key, "part":"status,contentDetails,snippet",
                    "id":",".join(v["id"] for v in items[i:i+50])})
                metadata.update({m["id"]:m for m in data["items"]})
            except Exception:
                key = None
                break
    for v in items:
        vid = v["id"]
        issues = []
        verified = False
        try:
            if key:
                item = metadata.get(vid)
                if not item:
                    issues.append("Ausente, privado ou removido")
                else:
                    status = item["status"]
                    details = item["contentDetails"]
                    region = details.get("regionRestriction",{})
                    if not status.get("embeddable"): issues.append("Incorporação desativada")
                    if status.get("privacyStatus") != "public": issues.append("Visibilidade restrita")
                    if "BR" in region.get("blocked",[]) or "allowed" in region and "BR" not in region["allowed"]: issues.append("Restrição no Brasil")
                    if details.get("contentRating",{}).get("ytRating")=="ytAgeRestricted": issues.append("Restrição etária")
                    if item["snippet"]["title"].strip()!=v["title"].strip(): issues.append("Título alterado, rever correspondência")
                    d=re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?",details.get("duration",""))
                    if not d or sum(int(a or 0)*b for a,b in zip(d.groups(),[3600,60,1]))!=v["duration"]: issues.append("Rever duração e capítulos")
                    verified=True
            else:
                result = get("https://www.youtube.com/oembed", {"format":"json","url":"https://www.youtube.com/watch?v="+vid})
                if not result.get("html"): issues.append("Resposta sem player")
                if result.get("title","").strip()!=v["title"].strip(): issues.append("Conferir título e conteúdo")
        except HTTPError as e:
            issues.append("HTTP "+str(e.code)+" · revisar acesso, sem inferir remoção")
        except Exception:
            issues.append("Consulta inconclusiva")
        if (today-date.fromisoformat(v["reviewed"])).days>=90:
            issues.append("Revisar técnica e edição normativa manualmente")
        report.append({"id":vid,"date":today.isoformat(),"source":"Data API" if verified else "Consulta parcial","issues":issues})
    return report

if __name__=="__main__":
    items=json.loads(Path("static/videoaulas.json").read_text(encoding="utf8"))
    result=audit(items,datetime.now(timezone.utc).date(),os.environ.get("YOUTUBE_API_KEY"))
    print(json.dumps(result,ensure_ascii=False,indent=2))
    sys.exit(int(any(r["issues"] for r in result)))
