import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from bs4 import BeautifulSoup

import radar_99freelas as radar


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
        self.assertEqual(radar.ler_configuracao({"maxPropostas": "x"})["max_propostas"], 20)

    def test_url_e_id_sao_deterministicos(self):
        primeiro = radar.url_canonica("/project/meu-sistema-804595?fs=t")
        segundo = radar.url_canonica("/project/meu-sistema-804595?origem=outra")
        self.assertEqual(primeiro, segundo)
        self.assertEqual(radar.id_documento(primeiro), "projeto_804595")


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

    @patch.object(radar, "analisar_com_ia", return_value="PROPOSTA: teste")
    def test_nao_duplica_e_atualiza_mudancas(self, ia):
        self.assertTrue(radar.salvar_oportunidade(self.db, dict(self.dados), self.fingerprint))
        self.assertFalse(radar.salvar_oportunidade(self.db, dict(self.dados), self.fingerprint))
        self.assertEqual(ia.call_count, 1)
        self.assertEqual(len(self.db.referencias), 1)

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


if __name__ == "__main__":
    unittest.main()
