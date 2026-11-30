import asyncio
import json
import os
import re
from urllib.parse import quote, quote_plus
import httpx
from bs4 import BeautifulSoup
from app.models import BuscaImovelInput
from app.fotos import fotos_de_anuncio, fotos_de_tag, host_permitido
from app.normalizer import remover_acentos
from app.scrapers.base import BaseScraper


class OLXScraper(BaseScraper):
    nome_fonte = "OLX"

    HEADERS = {
        # Identidade honesta: não nos passamos por navegador.
        "User-Agent": "InferenciaEstatistica/1.0 (+https://avaliacao-imoveis-j39l.onrender.com; coleta de amostras para avaliacao imobiliaria)",
        "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    }

    TIPO_SLUGS = {
        "APARTAMENTO": "apartamentos",
        "CASA": "casas",
        "TERRENO": "terrenos",
        "COMERCIAL": "comercio-e-industria",
    }

    FINALIDADE_SLUGS = {
        "VENDA": "venda",
        "LOCACAO": "aluguel",
    }

    def __init__(self, chave_api: str | None = None):
        # Chave do ScrapingAnt da própria pessoa (vem do navegador dela; fica só em memória durante a coleta)
        self.chave_api = chave_api or None
        self.diagnostico: list[str] = []
        self.debug: dict = {"urls": [], "parser": [], "amostra_bruta": [], "trecho_html": ""}

    ALUGUEL_RE = re.compile(
        r"\b(aluga-?se|alugo|aluguel|alugar|para alugar|loca[cç][aã]o|locar)\b", re.IGNORECASE
    )
    VENDA_RE = re.compile(
        r"\b(vende-?se|vendo|venda|[àa] venda|para vender|financi\w+)\b", re.IGNORECASE
    )

    def _bate_finalidade(self, item: dict, finalidade: str) -> bool:
        """Descarta anúncios cujo texto indica a finalidade oposta à escolhida."""
        texto = f"{item.get('titulo', '')} {item.get('descricao', '')}"
        tem_aluguel = bool(self.ALUGUEL_RE.search(texto))
        tem_venda = bool(self.VENDA_RE.search(texto))
        if finalidade == "VENDA":
            return not (tem_aluguel and not tem_venda)
        return not (tem_venda and not tem_aluguel)

    @staticmethod
    def _slug(texto: str) -> str:
        t = remover_acentos(texto or "").lower().strip()
        return re.sub(r"[^a-z0-9]+", "-", t).strip("-")

    def _montar_url(self, params: BuscaImovelInput, pagina: int, modo: str = "caminho") -> str:
        uf = params.uf.lower().strip()
        tipo = self.TIPO_SLUGS.get(params.tipo_imovel, "apartamentos")
        fin = self.FINALIDADE_SLUGS.get(params.finalidade, "venda")
        base = f"https://www.olx.com.br/imoveis/{fin}/{tipo}/estado-{uf}"

        if modo == "caminho":
            # Cidade (e bairro) no caminho, como o próprio OLX faz
            url = f"{base}/{self._slug(params.cidade)}"
            if params.bairro:
                url += f"/{self._slug(params.bairro)}"
            url += f"?o={pagina}"
        else:
            termo_busca = f"{params.cidade} {params.bairro or ''}".strip()
            url = f"{base}?q={quote_plus(remover_acentos(termo_busca))}&o={pagina}"

        if params.area_min:
            url += f"&ss={int(params.area_min)}"
        if params.area_max:
            url += f"&se={int(params.area_max)}"
        if params.quartos_min:
            url += f"&ros={int(params.quartos_min)}"
        return url

    def _texto_item(self, item: dict) -> str:
        return f"{item.get('titulo', '')} {item.get('detalhes', '')} {item.get('descricao', '')}"

    def _inferir_local(self, item: dict, params: BuscaImovelInput) -> None:
        """Lê 'Cidade, Bairro' do texto do cartão quando o OLX não traz o bairro."""
        if item.get("bairro"):
            return
        texto = self._texto_item(item)
        m = re.search(
            rf"{re.escape(params.cidade)}\s*,\s*([^,\d|•\n]+?)(?=\s+(?:Hoje|Ontem|\d{{1,2}}\s+de\s|\d{{1,2}}:\d{{2}}|R\$)|\s{{2,}}|$)",
            texto,
            re.IGNORECASE,
        )
        if m:
            item["bairro"] = m.group(1).strip()
            item.setdefault("cidade", params.cidade)

    def _local_confere(self, item: dict, params: BuscaImovelInput) -> bool:
        """Descarta anúncios de outra cidade/bairro quando o OLX informa o local."""
        cidade = self._slug(item.get("cidade", ""))
        if cidade and cidade != self._slug(params.cidade):
            return False
        bairro = self._slug(item.get("bairro", ""))
        if params.bairro and bairro and bairro != self._slug(params.bairro):
            return False
        return True

    def _extrair_de_flight(self, html: str) -> list[dict]:
        """Extrator atual da OLX (páginas Next.js 'app router'): usa as funções puras do projeto olx-brazil-scraper
        (MIT, ver app/vendor/olx_brazil/NOTICE.md). Se o formato mudar e nada for lido, devolve [] e os extratores
        antigos entram como reserva."""
        try:
            from app.vendor.olx_brazil import parsers
            cartoes = parsers.parse_listing(html).get("results") or []
        except Exception:  # noqa: BLE001
            return []
        itens: list[dict] = []
        for c in cartoes:
            attrs = {a.get("name"): a for a in (c.get("attributes") or []) if isinstance(a, dict)}
            loc = c.get("location") or {}
            preco = (c.get("price") or {}).get("text") or ""
            area = attrs.get("size") or {}
            fotos = []
            for u in (c.get("images") or [])[:3]:
                if isinstance(u, str):
                    fotos.append(u.replace("/images/", "/thumbs700x500/", 1) if "/images/" in u else u)
            recursos = (attrs.get("re_features") or {}).get("value") or ""
            tipo = (attrs.get("real_estate_type") or {}).get("value") or ""
            titulo = c.get("title") or ""
            itens.append({
                "fonte": self.nome_fonte, "titulo": titulo, "preco": preco,
                "bairro": loc.get("neighbourhood") or "", "cidade_origem": loc.get("municipality") or "",
                "area": str(area.get("value") or ""), "tipo_area": str(area.get("label") or ""),
                "quartos": str((attrs.get("rooms") or {}).get("value") or ""),
                "banheiros": str((attrs.get("bathrooms") or {}).get("value") or ""),
                "vagas": str((attrs.get("garage_spaces") or {}).get("value") or ""),
                "condominio": "", "iptu": "",
                "detalhes": " ".join(x for x in (titulo, tipo, recursos, loc.get("text") or "", preco) if x),
                "descricao": "", "url": c.get("link") or "", "fotos": fotos,
                "latitude": "", "longitude": "",
            })
        return itens

    def _extrair_de_next_data(self, soup: BeautifulSoup) -> list[dict]:
        script = soup.find("script", id="__NEXT_DATA__")
        if not script or not script.string:
            return []

        resultados = []
        try:
            data = json.loads(script.string)
            props = data.get("props", {}).get("pageProps", {})
            ads = props.get("ads", []) or props.get("initialData", {}).get("ads", [])

            for ad in ads:
                if not isinstance(ad, dict) or not ad.get("subject"):
                    continue
                propriedades = {
                    p.get("name", "").lower(): p.get("value", "")
                    for p in ad.get("properties", [])
                    if isinstance(p, dict)
                }
                resultados.append(
                    {
                        "fonte": self.nome_fonte,
                        "titulo": ad.get("subject", ""),
                        "preco": ad.get("price", ""),
                        "cidade": ad.get("locationDetails", {}).get("municipality", ""),
                        "bairro": ad.get("locationDetails", {}).get("neighbourhood", ""),
                        "area": propriedades.get("size", ""),
                        "quartos": propriedades.get("rooms", ""),
                        "banheiros": propriedades.get("bathrooms", ""),
                        "vagas": propriedades.get("garage_spaces", ""),
                        "condominio": propriedades.get("condominio", ""),
                        "iptu": propriedades.get("iptu", ""),
                        "detalhes": " ".join(f"{k}:{v}" for k, v in propriedades.items()),
                        "descricao": ad.get("body", ""),
                        "url": ad.get("url", ""),
                        "fotos": [
                            str(im.get("original") or im.get("originalWebp") or im.get("url") or "")
                            for im in (ad.get("images") or []) if isinstance(im, dict)
                        ],
                    }
                )
        except Exception:
            return []
        return resultados

    @staticmethod
    def _valores_rs(texto: str) -> list[tuple[int, str]]:
        """Todos os 'R$ x' do texto, com a posição, ignorando IPTU e condomínio."""
        achados = []
        for m in re.finditer(r"R\$\s*([\d.]+(?:,\d+)?)", texto):
            antes = texto[max(0, m.start() - 14):m.start()].lower()
            if "iptu" in antes or "condom" in antes:
                continue
            achados.append((m.start(), m.group(1)))
        return achados

    @staticmethod
    def _rotulado(texto: str, rotulo: str) -> str:
        """Valor de 'IPTU R$ x' / 'Condomínio R$ x'; 'R$ 1' é marcador de não informado."""
        m = re.search(rotulo + r"\s*R\$\s*([\d.]+(?:,\d+)?)", texto, re.IGNORECASE)
        if not m:
            return ""
        bruto = m.group(1)
        try:
            num = float(bruto.replace(".", "").replace(",", "."))
        except ValueError:
            return ""
        return bruto if num > 1 else ""

    def _extrair_de_html_cards(self, soup: BeautifulSoup) -> list[dict]:
        resultados = []
        cards = soup.select("section.olx-adcard, li[data-lurker-detail='list_id']")
        for card in cards:
            link_tag = card.find("a", href=True)
            titulo_tag = card.find(["h2", "h3"])
            titulo = titulo_tag.get_text(" ", strip=True) if titulo_tag else ""
            texto_card = card.get_text(" ", strip=True)
            # O título do anúncio traz números soltos (ex.: 'R$ 310 mil'); o preço real está fora dele
            texto = texto_card.replace(titulo, " ", 1) if titulo else texto_card

            valores = self._valores_rs(texto) or self._valores_rs(texto_card)
            preco = f"R$ {valores[0][1]}" if valores else ""

            # Ícones do cartão: '52m² 2 2 1' = área, quartos, banheiros, vagas
            icones = re.search(r"(\d+(?:[.,]\d+)?)\s*m²\s+(\d+)\s+(\d+)\s+(\d+)(?!\s*[\d.,]*\s*m²)", texto)
            area_match = re.search(r"(\d+(?:[.,]\d+)?)\s*m²", texto) or re.search(
                r"(\d+(?:[.,]\d+)?)\s*m²", texto_card
            )
            if icones:
                area, quartos, banheiros, vagas = icones.group(1), icones.group(2), icones.group(3), icones.group(4)
            else:
                area = area_match.group(1) if area_match else ""
                q = re.search(r"(\d+)\s*quarto", texto_card, re.IGNORECASE)
                b_ = re.search(r"(\d+)\s*banheiro", texto_card, re.IGNORECASE)
                v = re.search(r"(\d+)\s*vaga", texto_card, re.IGNORECASE)
                quartos = q.group(1) if q else ""
                banheiros = b_.group(1) if b_ else ""
                vagas = v.group(1) if v else ""

            if not titulo and not preco:
                continue

            resultados.append(
                {
                    "fonte": self.nome_fonte,
                    "titulo": titulo or "Anúncio OLX",
                    "preco": preco,
                    "bairro": "",
                    "area": area,
                    "quartos": quartos,
                    "banheiros": banheiros,
                    "vagas": vagas,
                    "condominio": self._rotulado(texto_card, "Condom[ií]nio"),
                    "iptu": self._rotulado(texto_card, "IPTU"),
                    "detalhes": texto_card,
                    "descricao": "",
                    "url": link_tag["href"] if link_tag else "",
                    "fotos": fotos_de_tag(card),
                }
            )
        return resultados

    def _modelo_api(self) -> str | None:
        if self.chave_api:
            return f"https://api.scrapingant.com/v2/general?url={{url}}&x-api-key={self.chave_api}&proxy_country=BR"
        return "".join((os.getenv("OLX_FETCH_TEMPLATE") or "").split()) or None

    async def fotos_do_anuncio(self, url: str) -> list[str]:
        """Busca a página pública do anúncio e extrai as fotos. Usa o mesmo canal da coleta."""
        if not host_permitido(url):
            return []
        proxy_url = "".join((os.getenv("OLX_PROXY_URL") or "").split()) or None
        verificar_ssl = os.getenv("OLX_PROXY_VERIFY_SSL", "true").lower() != "false"
        modelo_api = self._modelo_api()
        async with httpx.AsyncClient(
            headers=self.HEADERS, timeout=90.0 if (proxy_url or modelo_api) else 20.0,
            follow_redirects=False, proxy=proxy_url, verify=verificar_ssl,
        ) as client:
            alvo = modelo_api.replace("{url}", quote(url, safe="")) if modelo_api else url
            resp = await self._get_com_tentativas(client, alvo, 0, max_tentativas=3)
            if resp.status_code != 200:
                return []
            return fotos_de_anuncio(resp.text[:3_000_000])

    RETENTAVEIS = {409, 423, 429, 500, 502, 503, 504}

    async def _get_com_tentativas(self, client: httpx.AsyncClient, alvo: str, pagina: int, max_tentativas: int = 4):
        """Repete a requisição quando o proxy acusa bloqueio passageiro (ex.: 423 antibot)."""
        resp = None
        for tentativa in range(1, max_tentativas + 1):
            resp = await client.get(alvo)
            if resp.status_code not in self.RETENTAVEIS:
                break
            if tentativa < max_tentativas:
                await asyncio.sleep(3 * tentativa)
        if resp is not None and tentativa > 1 and resp.status_code == 200:
            self.diagnostico.append(f"Página {pagina}: obtida após {tentativa} tentativas")
        return resp

    async def buscar(self, params: BuscaImovelInput, ao_progredir=None, cancelado=None) -> list[dict]:
        coletados: list[dict] = []
        urls_vistas: set[str] = set()

        # Proxy residencial opcional (ex.: http://usuario:senha@host:porta), definido no Render
        proxy_url = "".join((os.getenv("OLX_PROXY_URL") or "").split()) or None
        verificar_ssl = os.getenv("OLX_PROXY_VERIFY_SSL", "true").lower() != "false"
        # API de scraping opcional: modelo de URL com {url}, ex.:
        # https://api.scrapingant.com/v2/general?url={url}&x-api-key=CHAVE&proxy_country=BR
        modelo_api = self._modelo_api()
        if not proxy_url and not modelo_api:
            self.diagnostico.append(
                "Sem proxy/API configurado (OLX_FETCH_TEMPLATE ou OLX_PROXY_URL): "
                "o OLX costuma bloquear servidores em nuvem."
            )

        async with httpx.AsyncClient(
            headers=self.HEADERS,
            timeout=90.0 if (proxy_url or modelo_api) else 10.0,   # sem canal próprio o OLX bloqueia a nuvem: falha rápido
            follow_redirects=True,
            proxy=proxy_url,
            verify=verificar_ssl,
        ) as client:
            modo = "caminho"
            pagina = 1
            while pagina <= min(params.limite_paginas, 5):  # OLX: no máximo 5 páginas por coleta
                if cancelado and cancelado():
                    self.diagnostico.append(f"Coleta interrompida antes da página {pagina}; resultados parciais mantidos.")
                    break
                url = self._montar_url(params, pagina, modo)
                try:
                    alvo = modelo_api.replace("{url}", quote(url, safe="")) if modelo_api else url
                    resp = await self._get_com_tentativas(client, alvo, pagina, max_tentativas=4 if (proxy_url or modelo_api) else 1)
                    itens: list[dict] = []
                    self.debug["urls"].append(url)
                    if resp.status_code == 200:
                        itens = self._extrair_de_flight(resp.text)
                        parser = "flight_omkarcloud"
                        if not itens:
                            soup = BeautifulSoup(resp.text, "lxml")
                            itens = self._extrair_de_next_data(soup)
                            parser = "next_data"
                            if not itens:
                                itens = self._extrair_de_html_cards(soup)
                                parser = "html_cards"
                        self.debug["parser"].append(f"pagina {pagina}: {parser} ({len(itens)} itens)")
                        if not self.debug["amostra_bruta"]:
                            self.debug["amostra_bruta"] = itens[:3]
                            self.debug["trecho_html"] = resp.text[:1500]
                    else:
                        self.diagnostico.append(f"Página {pagina}: OLX respondeu HTTP {resp.status_code}")

                    if not itens:
                        if pagina == 1 and modo == "caminho":
                            modo = "texto"  # tenta de novo com busca por texto
                            continue
                        if resp.status_code == 200:
                            self.diagnostico.append(
                                f"Página {pagina}: HTTP 200, mas nenhum anúncio encontrado ({len(resp.text)} bytes)"
                            )
                        break

                    for i in itens:
                        self._inferir_local(i, params)
                    antes = len(itens)
                    itens = [
                        i for i in itens
                        if self._bate_finalidade(i, params.finalidade) and self._local_confere(i, params)
                    ]
                    if antes != len(itens):
                        self.diagnostico.append(
                            f"Página {pagina}: {antes - len(itens)} anúncio(s) descartado(s) "
                            f"(finalidade ou local diferente do pedido)"
                        )

                    for item in itens:
                        link = item.get("url", "")
                        if link and link in urls_vistas:
                            continue
                        if link:
                            urls_vistas.add(link)
                        coletados.append(item)

                    if ao_progredir:
                        ao_progredir(pagina, coletados)
                    pagina += 1
                    await asyncio.sleep(1.5)
                except Exception as exc:
                    self.diagnostico.append(f"Página {pagina}: erro {type(exc).__name__}: {exc}")
                    break

        if params.bairro and coletados:
            alvo_b = self._slug(params.bairro)
            do_bairro = [
                i for i in coletados
                if alvo_b in self._slug(i.get("bairro", "")) or alvo_b in self._slug(self._texto_item(i))
            ]
            if do_bairro:
                for i in do_bairro:
                    if not i.get("bairro"):
                        i["bairro"] = params.bairro
                if len(do_bairro) != len(coletados):
                    self.diagnostico.append(
                        f"{len(coletados) - len(do_bairro)} anúncio(s) descartado(s) por não serem do bairro {params.bairro}"
                    )
                coletados = do_bairro
            else:
                self.diagnostico.append(
                    f"Não foi possível confirmar o bairro {params.bairro} nos anúncios; mantidos todos da cidade."
                )

        return coletados
