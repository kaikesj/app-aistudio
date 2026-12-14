import { OportunidadeFreela } from '../types';
import { formatBRL } from './storage';

function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function buildEnrichedProposal(op: OportunidadeFreela): string {
  const rawProposal = (op.propostaGerada ?? op.propostaCliente ?? '').trim();
  const formattedValue = formatBRL(Number(op.valorSugerido) || 0);
  const prazoLabel = op.prazo?.trim() || 'A combinar';

  const prototypeParagraph =
    'Para que você possa avaliar minha capacidade técnica na prática antes da entrega final, posso enviar previamente um protótipo visual interativo em HTML montado a partir do roteiro do projeto — assim você visualiza os fluxos principais e pode sugerir melhorias ou ajustes visuais e funcionais logo no início.';

  const parts: string[] = [];

  if (rawProposal) {
    parts.push(rawProposal);
  } else {
    const titulo = op.titulo?.trim() || 'seu projeto';
    parts.push(
      `Olá! Analisei os detalhes de "${titulo}" e tenho disponibilidade para desenvolver a solução completa com foco em usabilidade, estabilidade e entrega organizada conforme o escopo combinado.`
    );
  }

  const normalizedRaw = normalizeText(rawProposal);
  const alreadyMentionsPrototype =
    normalizedRaw.includes('prototipo visual') ||
    normalizedRaw.includes('prototipo interativo') ||
    normalizedRaw.includes('prototipo em html');

  if (!alreadyMentionsPrototype) {
    parts.push(prototypeParagraph);
  }

  const hasValueMention = /r\$\s*\d/.test(normalizedRaw);
  const hasPrazoMention = /\b\d+\s*dias?\b|a combinar/.test(normalizedRaw);

  if (op.ajusteComplexidade?.aplicado || !hasValueMention || !hasPrazoMention) {
    const scopeNote = op.ajusteComplexidade?.aplicado
      ? ` (${op.ajusteComplexidade.motivo.toLowerCase()})`
      : '';
    parts.push(
      `Resumo de escopo e condições: entrega completa${scopeNote}, com investimento sugerido de ${formattedValue} e prazo estimado de ${prazoLabel}.`
    );
  }

  return parts.join('\n\n');
}

export function buildHtmlPrototypePrompt(op: OportunidadeFreela): string {
  const titulo = op.titulo?.trim() || 'Projeto Freelancer';
  const roteiro =
    op.promptAiStudio?.trim() ||
    'Descreva os fluxos principais, telas de operação, configurações e indicadores de acompanhamento compatíveis com o título da vaga.';

  return [
    `Crie um protótipo visual interativo completo em um único arquivo HTML (com CSS e JavaScript embutidos, sem dependências externas de build ou servidor) para apresentar previamente ao cliente o conceito do projeto "${titulo}".`,
    '',
    'Objetivo do protótipo:',
    '- Permitir que o cliente abra o arquivo diretamente no navegador, navegue pelos fluxos principais e sugira melhorias ou ajustes visuais/funcionais antes do desenvolvimento final.',
    '',
    'Requisitos técnicos e visuais:',
    '- Arquivo HTML único e autocontido (HTML5 + CSS3 + JS vanilla puro).',
    '- Visual moderno em dark mode no estilo painel/dashboard profissional, responsivo e com boa hierarquia visual.',
    '- Dados simulados realistas e interações funcionais no front-end (abas/telas navegáveis, filtros, formulários de configuração, botões de ação com feedback visual e estados simulados).',
    '- Representar visualmente todas as telas, fluxos operacionais, configurações e indicadores descritos no roteiro abaixo.',
    '',
    'Roteiro do Projeto (base para telas, fluxos e indicadores):',
    roteiro,
  ].join('\n');
}
