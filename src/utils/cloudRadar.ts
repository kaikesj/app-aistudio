export const GITHUB_PAT_STORAGE_KEY = 'github_pat_radar';
export const GITHUB_WORKFLOW_DISPATCH_URL =
  'https://api.github.com/repos/kaikesj/app-aistudio/actions/workflows/radar-99freelas.yml/dispatches';

export interface CloudDispatchResult {
  ok: boolean;
  status?: number;
  missingToken?: boolean;
  message: string;
}

export function getStoredGithubToken(): string {
  try {
    return (localStorage.getItem(GITHUB_PAT_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveStoredGithubToken(token: string): void {
  try {
    const trimmed = token.trim();
    if (trimmed) {
      localStorage.setItem(GITHUB_PAT_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(GITHUB_PAT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export async function dispararRadarNuvem(githubToken?: string): Promise<CloudDispatchResult> {
  const token = (githubToken || getStoredGithubToken()).trim();
  if (!token) {
    return {
      ok: false,
      missingToken: true,
      message:
        'Token do GitHub não encontrado. Cole seu GitHub Personal Access Token na aba "Configurações" para iniciar a busca na nuvem.',
    };
  }

  try {
    const response = await fetch(GITHUB_WORKFLOW_DISPATCH_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: 'main' }),
    });

    if (response.status === 204) {
      return {
        ok: true,
        status: 204,
        message:
          'Busca iniciada na nuvem! Aguarde cerca de 25 a 35 segundos para as novas vagas aparecerem automaticamente.',
      };
    }

    let detail = '';
    try {
      const errorJson = (await response.json()) as { message?: string };
      if (errorJson?.message) {
        detail = ` (${errorJson.message})`;
      }
    } catch {
      // Ignore JSON parse failure on empty error body
    }

    if (response.status === 401) {
      return {
        ok: false,
        status: 401,
        message: `Erro 401: Token do GitHub inválido ou expirado. Verifique o token na aba Configurações.${detail}`,
      };
    }

    if (response.status === 403) {
      return {
        ok: false,
        status: 403,
        message: `Erro 403: Permissão negada. O token precisa da permissão "Actions: Read and write" (ou escopo "workflow").${detail}`,
      };
    }

    if (response.status === 404) {
      return {
        ok: false,
        status: 404,
        message: `Erro 404: Workflow "radar-99freelas.yml" não encontrado no repositório kaikesj/app-aistudio (branch main) ou token sem acesso ao repositório.${detail}`,
      };
    }

    if (response.status === 422) {
      return {
        ok: false,
        status: 422,
        message: `Erro 422: O workflow ainda não possui gatilho workflow_dispatch habilitado na branch main.${detail}`,
      };
    }

    return {
      ok: false,
      status: response.status,
      message: `Erro HTTP ${response.status}: Não foi possível iniciar a busca na nuvem.${detail}`,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Falha de conexão com a API do GitHub';
    return {
      ok: false,
      message: `Falha de rede ao conectar ao GitHub: ${errMsg}`,
    };
  }
}
