import hashlib
import json
import os
import re
import sys
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from urllib.parse import urljoin, urlsplit, urlunsplit
from zoneinfo import ZoneInfo

import firebase_admin
import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from firebase_admin import credentials, firestore
from google.cloud.firestore import SERVER_TIMESTAMP

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ARQUIVO_SAIDA = os.path.join(BASE_DIR, "oportunidades_prontas.txt")
load_dotenv(os.path.join(BASE_DIR, ".env"))

PROJETO_FIREBASE = "app-aistudio-2026"
MODELO_GROQ = "openai/gpt-oss-120b"
MIN_HORAS_IDADE = 0.0
MAX_HORAS_IDADE = 72.0
MAX_PROPOSTAS_PADRAO = 35
MAX_PROPOSTAS_FALLBACK = 50
PAGINAS_PARA_VARRER = 6
INTERVALO_MINUTOS = 20
PAUSA_ENTRE_PAGINAS = 2
PAUSA_ENTRE_IAS = 1
FUSO_BRASIL = ZoneInfo("America/Sao_Paulo")

PALAVRAS_CHAVE_PADRAO = [
    "python",
    "react",
    "typescript",
    "node.js",
    "nodejs",
    "automacao",
    "bot",
    "whatsapp",
    "api",
    "webhook",
    "scraping",
    "web scraping",
    "dashboard",
    "painel",
    "painel administrativo",
    "sistema web",
    "saas",
    "firebase",
    "ia",
    "inteligencia artificial",
    "video",
    "planilha",
    "excel",
    "pdf",
    "relatorio",
]
PALAVRAS_BLOQUEAR = [
    "wordpress",
    "shopify",
    "woocommerce",
    "elementor",
    "wix",
    "estagio",
    "presencial",
    "tcc",
    "prospeccao comercial",
    "vendedor externo",
    "porta a porta",
    "telemarketing",
]
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36"
}


def normalizar_texto(valor):
    texto = unicodedata.normalize("NFKD", str(valor or ""))
    return "".join(c for c in texto if not unicodedata.combining(c)).lower().strip()


def inteiro_seguro(valor, padrao=0):
    try:
        return int(str(valor).strip())
    except (TypeError, ValueError, AttributeError):
        return padrao


def extrair_propostas(texto):
    texto = normalizar_texto(texto)
    match = re.search(r"\bpropostas\s*:?\s*(\d{1,3}(?:\.\d{3})+|\d+)\b", texto)
    if not match:
        match = re.search(
            r"(?<![\d.])(\d{1,3}(?:\.\d{3})+|\d+)\s*propostas?\b", texto
        )
    return inteiro_seguro(match.group(1).replace(".", "")) if match else 0


def dentro_da_janela(horas_idade):
    return horas_idade is not None and MIN_HORAS_IDADE <= horas_idade <= MAX_HORAS_IDADE


def _agora_utc(agora=None):
    if agora is None:
        return datetime.now(timezone.utc)
    if agora.tzinfo is None:
        return agora.replace(tzinfo=FUSO_BRASIL).astimezone(timezone.utc)
    return agora.astimezone(timezone.utc)


def _idade_em_horas(publicado_em, agora=None):
    return (_agora_utc(agora) - publicado_em.astimezone(timezone.utc)).total_seconds() / 3600


def estimar_horas_publicacao(texto_card, agora=None):
    texto = normalizar_texto(texto_card)
    match_data = re.search(
        r"publicado:\s*(\d{2}/\d{2}/\d{4})\s*(?:as\s*)?(\d{2}:\d{2})",
        texto,
    )
    if match_data:
        try:
            publicado = datetime.strptime(
                f"{match_data.group(1)} {match_data.group(2)}", "%d/%m/%Y %H:%M"
            ).replace(tzinfo=FUSO_BRASIL)
            return _idade_em_horas(publicado, agora)
        except ValueError:
            return None

    match_relativo = re.search(
        r"\bha\s+(?:cerca de\s+)?(\d+|um|uma)\s+"
        r"(segundo|minuto|hora|dia|semana)s?\b",
        texto,
    )
    if match_relativo:
        quantidade = 1 if match_relativo.group(1) in ("um", "uma") else int(match_relativo.group(1))
        unidade = match_relativo.group(2)
        fator = {"segundo": 1 / 3600, "minuto": 1 / 60, "hora": 1, "dia": 24, "semana": 168}
        return quantidade * fator[unidade]

    if "ontem" in texto:
        return 24.0
    if "hoje" in texto or "agora" in texto or "menos de um minuto" in texto:
        return 0.0
    return None


def estimar_horas_item(item, agora=None):
    tag_data = item.select_one("b.datetime[cp-datetime]")
    if tag_data:
        try:
            timestamp = float(tag_data["cp-datetime"])
            if timestamp > 10_000_000_000:
                timestamp /= 1000
            publicado = datetime.fromtimestamp(timestamp, tz=timezone.utc)
            return _idade_em_horas(publicado, agora)
        except (ValueError, TypeError, OverflowError, OSError, KeyError):
            pass
    return estimar_horas_publicacao(item.get_text(" ", strip=True), agora)


def _booleano(valor, padrao):
    if isinstance(valor, bool):
        return valor
    if isinstance(valor, (int, float)):
        return valor != 0
    texto = normalizar_texto(valor)
    if texto in ("true", "sim", "ativo", "ativa", "on", "1"):
        return True
    if texto in ("false", "nao", "inativo", "inativa", "off", "0"):
        return False
    return padrao


def ler_configuracao(documento):
    config = documento or {}
    bruto = PALAVRAS_CHAVE_PADRAO
    for campo in ("palavrasChave", "palavras_chave", "keywords", "termos"):
        if campo in config:
            bruto = config[campo]
            break
    if isinstance(bruto, str):
        bruto = re.split(r"[,\n;]", bruto)
    if not isinstance(bruto, (list, tuple, set)):
        bruto = PALAVRAS_CHAVE_PADRAO
    palavras = {normalizar_texto(p) for p in bruto if normalizar_texto(p)}

    maximo = inteiro_seguro(config.get("maxPropostas"), MAX_PROPOSTAS_PADRAO)
    if maximo < 0:
        maximo = MAX_PROPOSTAS_PADRAO

    ativo = True
    for campo in ("ativo", "ativa", "enabled"):
        if campo in config:
            ativo = _booleano(config[campo], True)
            break
    if "pausado" in config and _booleano(config["pausado"], False):
        ativo = False
    if "status" in config and normalizar_texto(config["status"]) in (
        "pausado", "inativo", "desativado", "offline"
    ):
        ativo = False
    return {"palavras": palavras, "max_propostas": maximo, "ativo": ativo}


def inicializar_firestore():
    caminho = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", os.path.join(BASE_DIR, "firebase_key.json"))
    if not os.path.isfile(caminho):
        raise FileNotFoundError(
            f"Credencial Firebase não encontrada: {caminho}. "
            "Crie firebase_key.json ou configure GOOGLE_APPLICATION_CREDENTIALS."
        )
    if not firebase_admin._apps:
        firebase_admin.initialize_app(
            credentials.Certificate(caminho), {"projectId": PROJETO_FIREBASE}
        )
    return firestore.client()


def url_canonica(href):
    url = urljoin("https://www.99freelas.com.br", href)
    partes = urlsplit(url)
    return urlunsplit((partes.scheme, partes.netloc, partes.path, "", ""))


def id_documento(link):
    match = re.search(r"-(\d+)/?$", urlsplit(link).path)
    return f"projeto_{match.group(1)}" if match else hashlib.sha256(link.encode("utf-8")).hexdigest()


def hash_conteudo(titulo, link, descricao, palavras):
    conteudo = json.dumps(
        [titulo, link, descricao, sorted(palavras)],
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(conteudo.encode("utf-8")).hexdigest()


def chamar_groq(prompt):
    chave = os.getenv("GROQ_API_KEY", "").strip()
    if not chave:
        raise ValueError("GROQ_API_KEY não configurada no ambiente ou no arquivo .env")
    modelo = os.getenv("GROQ_MODEL", "").strip() or MODELO_GROQ
    resposta = requests.post(
        "https://api.groq.com/openai/v1/chat/completions",
        headers={"Authorization": f"Bearer {chave}", "Content-Type": "application/json"},
        json={
            "model": modelo,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.4,
            "max_tokens": 2500,
            "response_format": {"type": "json_object"},
        },
        timeout=(10, 45),
    )
    if not resposta.ok:
        print(
            f"[ERRO GROQ] HTTP {resposta.status_code} | modelo: {modelo} | "
            f"{resposta.text.strip()[:1000]}"
        )
    resposta.raise_for_status()
    conteudo = resposta.json()["choices"][0]["message"]["content"].strip()
    if not conteudo:
        raise ValueError("A Groq retornou uma proposta vazia")
    return conteudo


def analisar_com_ia(titulo, descricao, propostas, horas_idade):
    prompt = f"""
Você ajuda um desenvolvedor brasileiro Full Stack especializado em Python, React, TypeScript, automação com IA, bots/APIs, Firebase e geração de vídeos/relatórios PDF no 99Freelas.
Avalie a aderência do projeto a essas áreas.
Precifique de forma competitiva para conquistar clientes sem parecer amador ou caro:
- Tarefas, scripts e bots pontuais: entre R$ 350 e R$ 750.
- Sistemas web, dashboards ou integrações múltiplas: entre R$ 800 e R$ 1.800.
- Com mais de 10 propostas concorrentes, use o terço inferior da faixa escolhida.
- Nunca sugira menos de R$ 250 nem mais de R$ 2.500 para escopos padrão.
Escolha um prazo realista entre 3 e 15 dias. Não invente experiência nem resultados.
Mencione que uma demonstração pode ser enviada no chat. Não calcule comissões (o sistema adiciona a taxa automaticamente).

Projeto publicado há aproximadamente {horas_idade:.1f} horas, com {propostas} propostas.
TÍTULO: {titulo}
DESCRIÇÃO: {descricao}

Retorne apenas um JSON válido, sem markdown, com exatamente estas quatro chaves:
{{
  "valor_sugerido": 550,
  "prazo_dias": 5,
  "aderencia": "ALTA, MÉDIA ou BAIXA, seguida de um motivo breve",
  "proposta": "texto limpo, objetivo, persuasivo e humano, pronto para o cliente"
}}
A proposta deve mencionar naturalmente o valor líquido alvo e o prazo escolhidos, sem rótulos como PROPOSTA:.
"""
    analise = json.loads(chamar_groq(prompt))
    campos = {"valor_sugerido", "prazo_dias", "aderencia", "proposta"}
    if not isinstance(analise, dict) or set(analise) != campos:
        raise ValueError("A Groq retornou um JSON com campos inválidos")

    valor = analise["valor_sugerido"]
    prazo = analise["prazo_dias"]
    if (
        isinstance(valor, bool)
        or not isinstance(valor, (int, float))
        or not 250 <= valor <= 2500
    ):
        raise ValueError("A Groq retornou um valor sugerido fora da faixa permitida")
    if isinstance(prazo, bool) or not isinstance(prazo, int) or not 3 <= prazo <= 15:
        raise ValueError("A Groq retornou um prazo inválido")
    if not all(
        isinstance(analise[campo], str) and analise[campo].strip()
        for campo in ("aderencia", "proposta")
    ):
        raise ValueError("A Groq retornou aderência ou proposta vazia")
    if not re.match(r"^(alta|media|baixa)\b", normalizar_texto(analise["aderencia"])):
        raise ValueError("A Groq retornou uma aderência inválida")

    analise["aderencia"] = analise["aderencia"].strip()
    analise["proposta"] = re.sub(
        r"^PROPOSTA\s*:\s*", "", analise["proposta"].strip(), flags=re.IGNORECASE
    ).strip()
    if not analise["proposta"]:
        raise ValueError("A Groq retornou uma proposta vazia")
    return analise


def baixar_pagina(sessao, url):
    for tentativa in range(3):
        try:
            resposta = sessao.get(url, headers=HEADERS, timeout=(10, 30))
            if resposta.status_code != 429 and resposta.status_code < 500:
                resposta.raise_for_status()
                return BeautifulSoup(resposta.text, "html.parser")
            resposta.raise_for_status()
        except requests.RequestException:
            if tentativa == 2:
                raise
        time.sleep(2 ** (tentativa + 1))
    raise RuntimeError("Falha inesperada ao baixar página")


def salvar_oportunidade(db, dados, fingerprint):
    referencia = db.collection("oportunidades_freela").document(dados["documentoId"])
    existente = referencia.get()
    if existente.exists:
        atual = existente.to_dict()
        if atual.get("hashConteudo") == fingerprint:
            if atual.get("propostas") != dados["propostas"]:
                referencia.set(
                    {"propostas": dados["propostas"], "atualizadoEm": SERVER_TIMESTAMP},
                    merge=True,
                )
            return False

    try:
        analise = analisar_com_ia(
            dados["titulo"], dados["descricao"], dados["propostas"], dados["idadeHoras"]
        )
        erro_proposta = None
    except Exception as erro:
        analise = {
            "valor_sugerido": 0,
            "prazo_dias": 0,
            "aderencia": "NÃO AVALIADA",
            "proposta": "Falha ao gerar proposta automaticamente; gerar manualmente.",
        }
        erro_proposta = str(erro)[:500]
        print(f"[AVISO] Proposta não gerada para {dados['titulo']}; revisar manualmente: {erro}")

    prazo_dias = analise["prazo_dias"]
    valor_liquido_alvo = analise["valor_sugerido"]
    oferta_final_com_taxa = round(valor_liquido_alvo / 0.80, 2)
    dados.update(
        {
            "valorSugerido": oferta_final_com_taxa,
            "valor": oferta_final_com_taxa,
            "valorLiquidoAlvo": valor_liquido_alvo,
            "ofertaFinalComTaxa": oferta_final_com_taxa,
            "prazo": f"{prazo_dias} dias" if prazo_dias else "A combinar",
            "prazoDias": prazo_dias,
            "aderencia": analise["aderencia"],
            "propostaGerada": analise["proposta"],
            "propostaPendente": erro_proposta is not None,
            "erroProposta": erro_proposta or "",
            "hashConteudo": fingerprint,
        }
    )
    if existente.exists:
        dados["atualizadoEm"] = SERVER_TIMESTAMP
    else:
        dados.update({"status": "nova", "capturadoEm": SERVER_TIMESTAMP})
    referencia.set(dados, merge=True)

    with open(ARQUIVO_SAIDA, "a", encoding="utf-8") as saida:
        saida.write("=" * 70 + "\n")
        saida.write(f"PROJETO: {dados['titulo']} ({dados['propostas']} propostas)\n")
        saida.write(f"LINK: {dados['url']}\n\n{analise['proposta']}\n\n")
    return True


def _processar_candidatos(db, candidatos, max_propostas):
    liberados = 0
    for dados, fingerprint in candidatos:
        if dados["propostas"] > max_propostas:
            continue
        try:
            if salvar_oportunidade(db, dados, fingerprint):
                liberados += 1
                print(
                    f"[SALVO] {dados['titulo']} | {dados['propostas']} propostas | "
                    f"{dados['idadeHoras']:.1f}h"
                )
                time.sleep(PAUSA_ENTRE_IAS)
        except Exception as erro:
            print(f"[ERRO AO PROCESSAR] {dados['titulo']}: {erro}")
    return liberados


def varrer_projetos(db):
    config_doc = db.collection("config_bot").document("radar").get()
    config = ler_configuracao(config_doc.to_dict() if config_doc.exists else {})
    if not config["ativo"]:
        print(f"[{datetime.now():%H:%M}] Radar pausado pelo painel.")
        return 0
    if not config["palavras"]:
        print("Nenhuma palavra-chave configurada; varredura ignorada.")
        return 0

    bloqueadas = {normalizar_texto(p) for p in PALAVRAS_BLOQUEAR}
    candidatos = []
    urls_vistas = set()

    with requests.Session() as sessao:
        for pagina in range(1, PAGINAS_PARA_VARRER + 1):
            if pagina > 1:
                time.sleep(PAUSA_ENTRE_PAGINAS)
            url = (
                "https://www.99freelas.com.br/projects?categoria=web-mobile-e-software"
                f"&order=mais-recentes&page={pagina}"
            )
            try:
                soup = baixar_pagina(sessao, url)
            except requests.RequestException as erro:
                print(f"[ERRO HTTP] Página {pagina}: {erro}")
                continue

            itens = soup.select("li.result-item")
            if not itens:
                print(f"[AVISO] Nenhum item na página {pagina}; seletores podem ter mudado.")
                break

            for item in itens:
                link_tag = item.select_one("h1.title a[href]")
                if not link_tag:
                    continue
                link = url_canonica(link_tag["href"])
                if link in urls_vistas:
                    continue
                urls_vistas.add(link)

                titulo = link_tag.get_text(" ", strip=True)
                texto = item.get_text(" ", strip=True)
                desc_tag = item.select_one("div.description")
                descricao = desc_tag.get_text(" ", strip=True) if desc_tag else texto
                texto_normalizado = normalizar_texto(f"{titulo} {descricao}")
                if any(p in texto_normalizado for p in bloqueadas):
                    continue
                encontradas = {p for p in config["palavras"] if p in texto_normalizado}
                if not encontradas:
                    continue

                agora = datetime.now(timezone.utc)
                horas = estimar_horas_item(item, agora)
                if not dentro_da_janela(horas):
                    continue
                propostas = extrair_propostas(texto)

                publicado_em = agora - timedelta(hours=horas)
                documento_id = id_documento(link)
                dados = {
                    "documentoId": documento_id,
                    "projetoId": documento_id.removeprefix("projeto_"),
                    "titulo": titulo,
                    "url": link,
                    "descricao": descricao,
                    "propostas": propostas,
                    "publicadoEm": publicado_em,
                    "tempoPublicacao": publicado_em.isoformat(),
                    "idadeHoras": round(horas, 2),
                    "palavrasChave": sorted(encontradas),
                    "fonte": "99freelas",
                }
                fingerprint = hash_conteudo(titulo, link, descricao, encontradas)
                candidatos.append((dados, fingerprint))

    limite_principal = config["max_propostas"]
    liberados = _processar_candidatos(db, candidatos, limite_principal)

    if liberados == 0 and candidatos and limite_principal < MAX_PROPOSTAS_FALLBACK:
        print(
            f"[{datetime.now():%H:%M}] Sem vagas com até {limite_principal} propostas; "
            f"aplicando fallback para até {MAX_PROPOSTAS_FALLBACK}."
        )
        liberados = _processar_candidatos(db, candidatos, MAX_PROPOSTAS_FALLBACK)

    if liberados == 0:
        print(f"[{datetime.now():%H:%M}] Nenhuma oportunidade nova ou atualizada nesta rodada.")
    return liberados


def main():
    print("=" * 70)
    print("RADAR 99FREELAS — FIRESTORE + GROQ")
    print(
        f"Janela: {MIN_HORAS_IDADE:.0f}h a {MAX_HORAS_IDADE:.0f}h, inclusive | "
        f"Páginas: {PAGINAS_PARA_VARRER} | Configuração: config_bot/radar"
    )
    print("=" * 70)
    try:
        db = inicializar_firestore()
        if "--once" in sys.argv[1:]:
            varrer_projetos(db)
            return
        while True:
            try:
                varrer_projetos(db)
            except Exception as erro:
                print(f"[ERRO NO CICLO] {erro}")
            time.sleep(INTERVALO_MINUTOS * 60)
    except KeyboardInterrupt:
        print("Radar encerrado pelo usuário.")


if __name__ == "__main__":
    main()
