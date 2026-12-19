import io
import json
import os
import tempfile
import unittest
from contextlib import redirect_stdout
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock, patch

import requests
from bs4 import BeautifulSoup

import radar_99freelas as radar


def analise_valida():
    return {
        "valor_sugerido": 550,
        "prazo_dias": 5,
        "aderencia": "ALTA — projeto de automação Python",
        "proposta": "Posso entregar a automação por R$ 550 em 5 dias.",
    }


class ReferenciaFake:
    def __init__(self):
        self.dados = None

    def get(self):
        dados = self.dados
        return type("Snapshot", (), {
            "exists": dados is not None,
            "to_dict": lambda self: dict(dados or {}),
        })()

    def set(self, dados, merge=False):
        if merge and self.dados is not None:
            self.dados.update(dados)
        else:
            self.dados = dict(dados)


class FirestoreFake:
    def __init__(self):
        self.referencias = {}

    def collection(self, nome):
        return self

    def document(self, documento_id):
        return self.referencias.setdefault(documento_id, ReferenciaFake())


class CalculosTest(unittest.TestCase):
    def setUp(self):
        self.agora = datetime(2026, 12, 11, 15, 0, tzinfo=timezone.utc)

    def idade(self, horas):
        return radar.estimar_horas_publicacao(
            f"Publicado: há {horas} horas", self.agora
        )

    def test_converte_tempos_relativos(self):
        self.assertEqual(radar.estimar_horas_publicacao("há 30 minutos", self.agora), 0.5)
        self.assertEqual(self.idade(24), 24)
        self.assertEqual(radar.estimar_horas_publicacao("há 3 dias", self.agora), 72)
        self.assertEqual(radar.estimar_horas_publicacao("há um dia", self.agora), 24)
        self.assertEqual(radar.estimar_horas_publicacao("ontem", self.agora), 24)
        self.assertEqual(radar.estimar_horas_publicacao("hoje", self.agora), 0)

    def test_data_absoluta_usa_fuso_de_sao_paulo(self):
        self.assertEqual(
            radar.estimar_horas_publicacao("Publicado: 10/12/2026 às 12:00", self.agora),
            24,
        )

    def test_data_desconhecida_nao_inventa_25_horas(self):
        self.assertIsNone(radar.estimar_horas_publicacao("Publicado:", self.agora))

    def test_limites_da_janela_sao_inclusivos(self):
        self.assertFalse(radar.dentro_da_janela(self.idade(23) + 0.99))
        self.assertTrue(radar.dentro_da_janela(self.idade(24)))
        self.assertTrue(radar.dentro_da_janela(self.idade(72)))
        self.assertFalse(radar.dentro_da_janela(self.idade(72) + 0.01))
        self.assertFalse(radar.dentro_da_janela(None))

    def test_timestamp_do_seletor_real(self):
        publicado = self.agora - timedelta(hours=48)
        html = f'<li><b class="datetime" cp-datetime="{int(publicado.timestamp() * 1000)}"></b></li>'
        item = BeautifulSoup(html, "html.parser").select_one("li")
        self.assertAlmostEqual(radar.estimar_horas_item(item, self.agora), 48)

    def test_extrai_propostas_com_seguranca(self):
        casos = {
            "0 propostas": 0,
            "1 proposta": 1,
            "12 propostas": 12,
            "Propostas: 30 | Interessados: 31": 30,
            "1.234 propostas": 1234,
            "": 0,
            "formato inesperado": 0,
        }
        for texto, esperado in casos.items():
            with self.subTest(texto=texto):
                self.assertEqual(radar.extrair_propostas(texto), esperado)
        self.assertEqual(radar.extrair_propostas(None), 0)
        self.assertEqual(radar.inteiro_seguro(None, 20), 20)
        self.assertEqual(radar.inteiro_seguro("abc", 20), 20)

    def test_configuracao_normalizada_e_pausada(self):
        config = radar.ler_configuracao({
            "palavrasChave": ["AUTOMAÇÃO", "Firebase"],
            "maxPropostas": "12",
            "ativo": True,
        })
        self.assertEqual(config["palavras"], {"automacao", "firebase"})
        self.assertEqual(config["max_propostas"], 12)
        self.assertTrue(config["ativo"])
        self.assertFalse(radar.ler_configuracao({"pausado": True})["ativo"])
        self.assertEqual(radar.ler_configuracao({"maxPropostas": "x"})["max_propostas"], 35)
        self.assertEqual(radar.ler_configuracao({})["max_propostas"], 35)

    def test_url_e_id_sao_deterministicos(self):
        primeiro = radar.url_canonica("/project/meu-sistema-804595?fs=t")
        segundo = radar.url_canonica("/project/meu-sistema-804595?origem=outra")
        self.assertEqual(primeiro, segundo)
        self.assertEqual(radar.id_documento(primeiro), "projeto_804595")


class GroqTest(unittest.TestCase):
    def resposta_ok(self, post):
        post.return_value = Mock(
            ok=True,
            status_code=200,
            json=lambda: {"choices": [{"message": {"content": " PROPOSTA: teste "}}]},
        )

    @patch.dict(os.environ, {"GROQ_API_KEY": "chave-teste", "GROQ_MODEL": "modelo-do-env"})
    @patch.object(radar.requests, "post")
    def test_modelo_vem_do_ambiente(self, post):
        self.resposta_ok(post)
        self.assertEqual(radar.chamar_groq("oi"), "PROPOSTA: teste")
        self.assertEqual(post.call_args.kwargs["json"]["model"], "modelo-do-env")
        self.assertEqual(
            post.call_args.kwargs["json"]["response_format"], {"type": "json_object"}
        )

    @patch.dict(os.environ, {"GROQ_API_KEY": "chave-teste"})
    @patch.object(radar.requests, "post")
    def test_sem_env_usa_modelo_ativo_padrao(self, post):
        self.resposta_ok(post)
        os.environ.pop("GROQ_MODEL", None)
        radar.chamar_groq("oi")
        self.assertEqual(post.call_args.kwargs["json"]["model"], "openai/gpt-oss-120b")

    @patch.dict(os.environ, {"GROQ_API_KEY": "chave-teste", "GROQ_MODEL": "modelo-invalido"})
    @patch.object(radar.requests, "post")
    def test_erro_http_expoe_detalhes_sem_a_chave(self, post):
        resposta = Mock(
            ok=False,
            status_code=404,
            text='{"error":{"message":"model_not_found","code":"model_not_found"}}',
        )
        resposta.raise_for_status.side_effect = requests.HTTPError("404 Client Error")
        post.return_value = resposta
        saida = io.StringIO()
        with redirect_stdout(saida), self.assertRaises(requests.HTTPError):
            radar.chamar_groq("oi")
        log = saida.getvalue()
        self.assertIn("404", log)
        self.assertIn("model_not_found", log)
        self.assertIn("modelo-invalido", log)
        self.assertNotIn("chave-teste", log)


class AnaliseIATest(unittest.TestCase):
    @patch.object(radar, "chamar_groq")
    def test_faz_parsing_de_valor_prazo_e_proposta(self, chamar):
        resposta = analise_valida()
        resposta["proposta"] = f"PROPOSTA: {resposta['proposta']}"
        chamar.return_value = json.dumps(resposta, ensure_ascii=False)

        analise = radar.analisar_com_ia("Automação", "Criar bot", 12, 48)

        self.assertEqual(analise, analise_valida())
        self.assertIsInstance(analise["valor_sugerido"], int)
        self.assertIsInstance(analise["prazo_dias"], int)
        self.assertFalse(analise["proposta"].startswith("PROPOSTA:"))
        prompt = chamar.call_args.args[0]
        self.assertIn("mais de 10 propostas", prompt)
        self.assertIn("terço inferior", prompt)
        self.assertIn('"valor_sugerido"', prompt)
        self.assertIn('"prazo_dias"', prompt)

    @patch.object(radar, "chamar_groq", return_value="JSON inválido")
    def test_rejeita_json_invalido(self, chamar):
        with self.assertRaises(json.JSONDecodeError):
            radar.analisar_com_ia("Automação", "Criar bot", 2, 48)

    @patch.object(radar, "chamar_groq")
    def test_rejeita_valor_e_prazo_fora_dos_limites(self, chamar):
        for campo, valor in (("valor_sugerido", 100), ("prazo_dias", 30)):
            with self.subTest(campo=campo):
                resposta = analise_valida()
                resposta[campo] = valor
                chamar.return_value = json.dumps(resposta, ensure_ascii=False)
                with self.assertRaises(ValueError):
                    radar.analisar_com_ia("Automação", "Criar bot", 2, 48)


class DeduplicacaoTest(unittest.TestCase):
    def setUp(self):
        self.db = FirestoreFake()
        self.dados = {
            "documentoId": "projeto_123",
            "titulo": "Sistema web",
            "url": "https://www.99freelas.com.br/project/sistema-web-123",
            "descricao": "Criar sistema",
            "propostas": 2,
            "idadeHoras": 48.0,
        }
        self.fingerprint = radar.hash_conteudo(
            self.dados["titulo"], self.dados["url"], self.dados["descricao"], {"sistema"}
        )
        self.tempdir = tempfile.TemporaryDirectory()
        self.saida = patch.object(radar, "ARQUIVO_SAIDA", os.path.join(self.tempdir.name, "saida.txt"))
        self.saida.start()

    def tearDown(self):
        self.saida.stop()
        self.tempdir.cleanup()

    @patch.object(radar, "analisar_com_ia", return_value=analise_valida())
    def test_nao_duplica_e_atualiza_mudancas(self, ia):
        self.assertTrue(radar.salvar_oportunidade(self.db, dict(self.dados), self.fingerprint))
        self.assertFalse(radar.salvar_oportunidade(self.db, dict(self.dados), self.fingerprint))
        self.assertEqual(ia.call_count, 1)
        self.assertEqual(len(self.db.referencias), 1)
        salvo = self.db.referencias["projeto_123"].dados
        self.assertFalse(salvo["propostaPendente"])
        self.assertEqual(salvo["valorLiquidoAlvo"], 550)
        self.assertEqual(salvo["ofertaFinalComTaxa"], 687.5)
        self.assertEqual(salvo["valorSugerido"], 687.5)
        self.assertEqual(salvo["valor"], 687.5)
        self.assertEqual(salvo["prazo"], "5 dias")
        self.assertEqual(salvo["prazoDias"], 5)
        self.assertEqual(salvo["aderencia"], "ALTA — projeto de automação Python")
        self.assertEqual(
            salvo["propostaGerada"], "Posso entregar a automação por R$ 550 em 5 dias."
        )

        alterado = dict(self.dados, propostas=7)
        self.assertFalse(radar.salvar_oportunidade(self.db, alterado, self.fingerprint))
        self.assertEqual(ia.call_count, 1)
        self.assertEqual(self.db.referencias["projeto_123"].dados["propostas"], 7)

        novo_hash = radar.hash_conteudo(
            alterado["titulo"], alterado["url"], "Descrição atualizada", {"sistema"}
        )
        self.assertTrue(radar.salvar_oportunidade(self.db, alterado, novo_hash))
        self.assertEqual(ia.call_count, 2)
        self.assertEqual(self.db.referencias["projeto_123"].dados["status"], "nova")
        self.assertEqual(len(self.db.referencias), 1)

    @patch.object(radar, "analisar_com_ia", side_effect=requests.ConnectionError("timeout"))
    def test_salva_vaga_mesmo_com_a_ia_falhando(self, ia):
        with redirect_stdout(io.StringIO()):
            self.assertTrue(radar.salvar_oportunidade(self.db, dict(self.dados), self.fingerprint))
        salvo = self.db.referencias["projeto_123"].dados
        self.assertEqual(
            salvo["propostaGerada"],
            "Falha ao gerar proposta automaticamente; gerar manualmente.",
        )
        self.assertEqual(salvo["valorLiquidoAlvo"], 0)
        self.assertEqual(salvo["ofertaFinalComTaxa"], 0)
        self.assertEqual(salvo["valorSugerido"], 0)
        self.assertEqual(salvo["valor"], 0)
        self.assertEqual(salvo["prazo"], "A combinar")
        self.assertEqual(salvo["prazoDias"], 0)
        self.assertTrue(salvo["propostaPendente"])
        self.assertIn("timeout", salvo["erroProposta"])
        self.assertEqual(salvo["hashConteudo"], self.fingerprint)
        self.assertEqual(salvo["status"], "nova")

    @patch.object(radar, "chamar_groq", return_value="JSON inválido")
    def test_salva_fallback_com_json_invalido(self, chamar):
        with redirect_stdout(io.StringIO()):
            self.assertTrue(radar.salvar_oportunidade(self.db, dict(self.dados), self.fingerprint))
        salvo = self.db.referencias["projeto_123"].dados
        self.assertEqual(salvo["valorSugerido"], 0)
        self.assertEqual(salvo["prazo"], "A combinar")
        self.assertEqual(salvo["prazoDias"], 0)
        self.assertEqual(salvo["aderencia"], "NÃO AVALIADA")
        self.assertTrue(salvo["propostaPendente"])
        self.assertTrue(salvo["erroProposta"])


class ExecucaoUnicaTest(unittest.TestCase):
    def test_modo_once_varre_e_encerra(self):
        db = Mock()
        with patch.object(radar.sys, "argv", ["radar_99freelas.py", "--once"]), \
             patch.object(radar, "inicializar_firestore", return_value=db), \
             patch.object(radar, "varrer_projetos") as varrer, \
             patch.object(radar.time, "sleep") as dormir, \
             redirect_stdout(io.StringIO()):
            radar.main()
        varrer.assert_called_once_with(db)
        dormir.assert_not_called()


if __name__ == "__main__":
    unittest.main()
