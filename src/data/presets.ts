import { NegotiationMessage, ProjectTask, Proposal } from '../types';

export const PROPOSAL_PRESETS: Partial<Proposal>[] = [
  {
    category: 'Desenvolvimento Web',
    projectTitle: 'Desenvolvimento de Landing Page de Alta Conversão',
    description:
      'Criação de landing page moderna, responsiva e otimizada para captação de leads e conversão de vendas, com carregamento rápido e integração com CRM e WhatsApp.',
    deliverables: [
      'Design visual exclusivo e alinhado à identidade da marca',
      'Desenvolvimento em React/Tailwind com foco em performance (PageSpeed 90+)',
      'Formulário inteligente com integração via webhook (CRM/Planilha/WhatsApp)',
      'Otimização completa para mobile (smartphones e tablets)',
      'Configuração de tags de rastreamento (Google Analytics 4 e Meta Pixel)',
      'Treinamento de 30 minutos em vídeo para gestão dos leads',
    ],
    estimatedTimeline: '10 a 14 dias úteis',
    investment: 2800,
    paymentTerms: '50% de entrada no aceite e 50% na aprovação final',
    validityDays: 15,
    notes: 'Hospedagem e domínio contratados diretamente pelo cliente com suporte técnico na configuração.',
  },
  {
    category: 'Automação & IA',
    projectTitle: 'Atendimento Automatizado e Triagem de Leads',
    description:
      'Implementação de fluxo automatizado conectado ao WhatsApp e sistemas internos para qualificação de oportunidades, respostas 24/7 e encaminhamento organizado.',
    deliverables: [
      'Mapeamento detalhado dos fluxos de atendimento e perguntas frequentes',
      'Configuração da API oficial do WhatsApp / Meta Business Suite',
      'Integração com webhooks para registro automático no CRM',
      'Painel de visualização de conversas e transbordo para atendente humano',
      'Gatilhos de notificação imediata para leads qualificados',
      'Acompanhamento e ajustes finos durante 30 dias após publicação',
    ],
    estimatedTimeline: '15 a 20 dias úteis',
    investment: 4500,
    paymentTerms: '40% entrada, 30% na homologação e 30% na entrega final',
    validityDays: 10,
    notes: 'Custos de consumo de API de mensagens faturados diretamente na conta da empresa.',
  },
  {
    category: 'SaaS & Web App',
    projectTitle: 'Desenvolvimento de MVP de Aplicação Web',
    description:
      'Construção da primeira versão funcional de plataforma web com autenticação, banco de dados em nuvem, painel administrativo e cobrança recorrente.',
    deliverables: [
      'Arquitetura escalável em React, TypeScript e banco de dados gerenciado',
      'Sistema de autenticação segura (E-mail/Senha e OAuth)',
      'Painel do usuário com métricas e gestão dos registros principais',
      'Integração com gateway de pagamentos para assinaturas ou cobranças avulsas',
      'Publicação automatizada em ambiente de produção com HTTPS ativo',
      'Documentação técnica do código e entrega do repositório',
    ],
    estimatedTimeline: '4 a 6 semanas',
    investment: 8900,
    paymentTerms: '3x de R$ 2.966,66 (Entrada, entrega do módulo 1 e entrega final)',
    validityDays: 15,
    notes: 'Inclui 2 rodadas de revisões e homologação assistida.',
  },
  {
    category: 'Design & UI/UX',
    projectTitle: 'Design de Interface e Design System no Figma',
    description:
      'Projeto completo de experiência do usuário e interface visual no Figma, com protótipo navegável e biblioteca de componentes para o time de desenvolvimento.',
    deliverables: [
      'Mapeamento da jornada do usuário e wireframes de baixa fidelidade',
      'Design System com tipografia, paleta de cores e componentes modulares',
      'Design em alta fidelidade de até 15 telas principais',
      'Protótipo navegável interativo para validação com stakeholders',
      'Handoff organizado no Figma com especificações prontas para codificação',
    ],
    estimatedTimeline: '15 dias úteis',
    investment: 3400,
    paymentTerms: '50% entrada e 50% na entrega dos arquivos no Figma',
    validityDays: 12,
    notes: 'Arquivos 100% editáveis transferidos ao workspace do cliente após quitação.',
  },
];

export const NEGOTIATION_TEMPLATES: NegotiationMessage[] = [
  {
    id: 'price-discount',
    title: 'Cliente achou o valor alto / pediu desconto',
    category: 'price',
    context: 'Use quando o cliente gosta da proposta mas tenta reduzir o preço sem alterar o escopo.',
    tip: 'Nunca conceda desconto sem ajustar entregáveis ou prazos de pagamento, preservando o valor da sua hora técnica.',
    tones: {
      diplomatic:
        'Olá, {cliente}. Agradeço pelo retorno e fico feliz com o interesse no projeto. O investimento de {valor} reflete a dedicação técnica e a garantia de entrega sem retrabalho que a operação exige. Para viabilizarmos dentro do orçamento atual, podemos ajustar o escopo inicial: mantemos os itens essenciais para gerar resultado imediato e planejamos os recursos complementares para uma fase 2. O que acha dessa abordagem?',
      assertive:
        'Olá, {cliente}. Entendo a busca pelo melhor custo-benefício. O investimento proposto de {valor} é calculado com base nas horas necessárias para entregar o projeto com estabilidade e prazo garantido. Caso precise adequar ao orçamento disponível, podemos reduzir alguns entregáveis desta etapa. Qual item você prefere priorizar agora?',
      friendly:
        'Oi, {cliente}! Tudo bem? Compreendo totalmente o momento de orçamento. Quero muito tirar esse projeto do papel com vocês. Se {valor} estiver pesado à vista agora, podemos dividir o pagamento em mais marcos ou começar com uma versão mais enxuta para já rodar. Vamos alinhar os itens prioritários?',
      firm:
        'Olá, {cliente}. Nossos valores são calculados conforme a senioridade técnica e o compromisso com o cronograma acordado, não havendo margem para desconto sobre o mesmo escopo. Caso o orçamento atual seja um impeditivo no momento, fico à disposição quando houver disponibilidade para seguirmos com o projeto completo.',
    },
  },
  {
    id: 'overdue-invoice',
    title: 'Cobrança amigável de fatura em atraso',
    category: 'payment',
    context: 'Quando venceu a data combinada de uma parcela e o pagamento ainda não foi confirmado.',
    tip: 'Cobre com cordialidade logo após o vencimento. A maioria dos atrasos ocorre por esquecimento operacional.',
    tones: {
      diplomatic:
        'Olá, {cliente}, tudo bem? Passando apenas para lembrar da parcela do projeto {projeto}, com vencimento em {data_vencimento} no valor de {valor}. Para facilitar, segue novamente a chave PIX: {pix}. Caso já tenha realizado o pagamento, por favor me encaminhe o comprovante para darmos baixa por aqui. Obrigado!',
      assertive:
        'Olá, {cliente}. Consta em nosso controle financeiro que a fatura referente ao projeto {projeto} ({valor}), com vencimento em {data_vencimento}, ainda está em aberto. Por gentileza, nos confirme a previsão de pagamento ou envie o comprovante para mantermos o cronograma sem interrupções.',
      friendly:
        'Oi, {cliente}! Sei que a semana por aí deve estar corrida. Só passando para lembrar da fatura de {valor} do projeto {projeto}, que venceu em {data_vencimento}. Deixo a chave PIX ({pix}) aqui embaixo para facilitar. Qualquer dúvida estou à disposição!',
      firm:
        'Prezado(a) {cliente}. Identificamos uma pendência financeira referente ao projeto {projeto} no valor de {valor}, vencida em {data_vencimento}. Conforme previsto em nosso termo de prestação de serviços, as entregas e atualizações permanecem pausadas até a compensação do pagamento. Aguardamos o comprovante para retomarmos as atividades.',
    },
  },
  {
    id: 'scope-creep',
    title: 'Solicitação fora do escopo combinado',
    category: 'scope',
    context: 'Quando o cliente pede recursos extras que não estavam na proposta aprovada.',
    tip: 'Valide que a ideia é boa, mas vincule imediatamente a um orçamento e prazo adicionais.',
    tones: {
      diplomatic:
        'Olá, {cliente}! Essa funcionalidade ({ajuste}) realmente agrega bastante ao projeto. Como não estava prevista no escopo original aprovado, preparei uma estimativa de prazo e investimento adicional para incluí-la sem impactar a entrega do que já está em produção. Posso enviar o detalhamento do aditivo?',
      assertive:
        'Olá, {cliente}. A solicitação ({ajuste}) não faz parte do escopo acordado inicialmente para {projeto}. Posso executá-la como um aditivo de escopo no valor de R$ {valor_extra}, com acréscimo de {dias} dias úteis ao cronograma. Confirma a inclusão?',
      friendly:
        'Oi, {cliente}! Gostei muito da ideia de incluir {ajuste}. Para não atrasarmos a entrega principal que já está bem encaminhada, podemos finalizar o combinado primeiro e em seguida abrir um pacote extra para implementar essa melhoria. Faz sentido para você?',
      firm:
        'Olá, {cliente}. Para preservar o prazo e o padrão técnico contratados, executamos estritamente os itens descritos na proposta aprovada. Demandas adicionais como {ajuste} precisam de orçamento e prazo específicos antes de entrarem em produção. Aguardo sua confirmação para preparar o aditivo.',
    },
  },
  {
    id: 'delayed-feedback',
    title: 'Atraso de aprovação / projeto travado pelo cliente',
    category: 'feedback',
    context: 'Quando você enviou uma entrega para revisão e o cliente não retorna há vários dias.',
    tip: 'Mostre objetivamente como a espera pela validação afeta a data final de entrega.',
    tones: {
      diplomatic:
        'Olá, {cliente}, tudo bem? Passando para verificar se conseguiu revisar o material enviado {data_envio}. Para mantermos a previsão de entrega final dentro do cronograma, precisamos do seu retorno até {data_limite}. Se preferir, podemos fazer uma chamada rápida de 15 minutos para revisar juntos.',
      assertive:
        'Olá, {cliente}. O projeto {projeto} aguarda sua aprovação desde {data_envio}. Caso não recebamos os apontamentos até {data_limite}, precisaremos reajustar a data final de entrega conforme a disponibilidade da agenda das próximas semanas.',
      friendly:
        'Oi, {cliente}! Conseguiu dar uma olhada no material que enviei {data_envio}? Assim que aprovar por aí, já avançamos para a reta final do projeto {projeto}. Me avise se precisar de qualquer apoio na revisão!',
      firm:
        'Prezado(a) {cliente}. Conforme acordado em nosso termo de serviço, a validação das etapas deve ocorrer dentro do prazo combinado. A ausência de retorno desde {data_envio} inviabiliza a manutenção da data original de entrega e suspende a reserva de agenda até nova definição.',
    },
  },
  {
    id: 'unpaid-test',
    title: 'Recusa educada a teste prático gratuito',
    category: 'unpaid_test',
    context: 'Quando um potencial cliente solicita desenvolvimento ou design completo sem remuneração prévia.',
    tip: 'Direcione para casos reais do seu portfólio ou proponha um sprint piloto remunerado.',
    tones: {
      diplomatic:
        'Olá! Agradeço o contato e o interesse no meu trabalho. Por política profissional e dedicação integral aos clientes com contratos ativos, não realizo testes práticos não remunerados. Convido você a avaliar projetos semelhantes já em produção no meu portfólio e, se desejar validar a parceria na prática, podemos iniciar com um sprint piloto remunerado.',
      assertive:
        'Olá. Agradeço pelo convite, mas não executo testes práticos gratuitos. Todo o padrão de código, design e entrega pode ser verificado diretamente nos projetos do meu portfólio e referências de clientes. Caso queira avançar, podemos agendar uma conversa técnica ou contratar um módulo inicial.',
      friendly:
        'Oi! Muito obrigado pelo convite. Por aqui eu não faço testes sem remuneração para conseguir dar atenção total aos projetos contratados, mas tenho vários cases parecidos no portfólio para você avaliar! Se quiser testar a dinâmica de trabalho, podemos fechar um mini-projeto piloto bem direto.',
      firm:
        'Olá. Não realizo trabalhos especulativos ou testes técnicos não remunerados. Meu histórico profissional e portfólio comprovam a capacidade técnica para a demanda. Havendo interesse na contratação formal ou piloto remunerado, estou à disposição.',
    },
  },
];

export const INITIAL_PROJECTS: ProjectTask[] = [
  {
    id: 'p-1',
    title: 'Landing Page de Vendas Black Friday',
    client: 'Studio Fitness Alpha',
    value: 2800,
    status: 'in_progress',
    deadline: '2026-12-18',
    category: 'Desenvolvimento Web',
    notes: 'Aguardando envio das fotos em alta resolução da unidade principal.',
    createdAt: '2026-12-05',
  },
  {
    id: 'p-2',
    title: 'Automação WhatsApp para Agendamentos',
    client: 'Clínica Odonto Prime',
    value: 4200,
    status: 'review',
    deadline: '2026-12-15',
    category: 'Automação & IA',
    notes: 'Fluxo testado em homologação. Cliente validando mensagens de confirmação.',
    createdAt: '2026-11-28',
  },
  {
    id: 'p-3',
    title: 'Redesign do Aplicativo Mobile no Figma',
    client: 'LogiFast Entregas',
    value: 3600,
    status: 'completed',
    deadline: '2026-12-08',
    category: 'Design & UI/UX',
    notes: 'Entregáveis aprovados. Fatura final enviada para quitação.',
    createdAt: '2026-11-20',
  },
  {
    id: 'p-4',
    title: 'Consultoria de Arquitetura em Nuvem',
    client: 'FinTech MaisCapital',
    value: 5000,
    status: 'paid',
    deadline: '2026-12-01',
    category: 'Consultoria',
    notes: 'Pagamento compensado via PIX. Proposta mensal em avaliação.',
    createdAt: '2026-11-15',
  },
  {
    id: 'p-5',
    title: 'E-commerce Headless com Painel Admin',
    client: 'Moda Sustentável EcoVeste',
    value: 6500,
    status: 'briefing',
    deadline: '2027-01-10',
    category: 'Desenvolvimento Web',
    notes: 'Reunião de alinhamento marcada para quinta-feira às 14h.',
    createdAt: '2026-12-09',
  },
];
