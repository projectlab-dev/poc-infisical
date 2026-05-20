import fs from "node:fs";
import process from "node:process";

import axios from "axios";
import { z } from "zod";

import { logger } from "../logger";

type AppNodeEnv = 'development' | 'production' | 'test' | 'staging';
type InfisicalEnv = 'dev' | 'staging' | 'prod';

const mapNodeEnvToInfisicalEnv = (env: AppNodeEnv): InfisicalEnv => {
  switch (env) {
    case 'development':
      return 'dev';
    case 'production':
      return 'prod';
    case 'staging':
      return 'staging';
    default:
      throw new Error(`Unknown environment: ${env}`);
  }
};

const readSecretFile = (path?: string): string | null => {
  if (!path) return null;
  try {
    // Usamos readFileSync com trim() para remover espaços ou \n acidentais
    return fs.readFileSync(path, 'utf-8').trim();
  } catch {
    // Se o arquivo não existir ou não puder ser lido, retornamos null
    return null;
  }
};

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test', 'staging']).default('development'),
    INFISICAL_API_URL: z.url(),
    INFISICAL_CLIENT_ID: z.string().optional(),
    INFISICAL_CLIENT_ID_FILE: z.string().optional(),
    INFISICAL_CLIENT_SECRET: z.string().optional(),
    INFISICAL_CLIENT_SECRET_FILE: z.string().optional(),
    INFISICAL_PROJECT_ID: z.string().optional(),
    INFISICAL_PROJECT_ID_FILE: z.string().optional(),
  }).transform((data) => ({
    ENVIRONMENT: data.NODE_ENV,
    INFISICAL_API_URL: data.INFISICAL_API_URL,
    CLIENT_ID: readSecretFile(data.INFISICAL_CLIENT_ID_FILE) ?? data.INFISICAL_CLIENT_ID,
    CLIENT_SECRET: readSecretFile(data.INFISICAL_CLIENT_SECRET_FILE) ?? data.INFISICAL_CLIENT_SECRET,
    PROJECT_ID: readSecretFile(data.INFISICAL_PROJECT_ID_FILE) ?? data.INFISICAL_PROJECT_ID,
  })).refine(data => data.CLIENT_ID && data.CLIENT_SECRET && data.PROJECT_ID, {
    message: "Credenciais do Infisical ausentes."
  });

// --- Schema 2: Configuração Final da Aplicação ---
// Este schema valida o que veio do Infisical + o que já tínhamos
export const appConfigSchema = z.object({
  ENVIRONMENT: z.enum(['development', 'production', 'test', 'staging']),
  POSTGRES_PASSWORD: z.string().min(1),
  // Adicione outras variáveis que você espera do Infisical aqui
});

export type AppConfiguration = z.infer<typeof appConfigSchema>;

export async function loadConfig(): Promise<AppConfiguration> {
  // 1. Valida as variáveis de BOOT
  const bootConfig = envSchema.parse(process.env);
  const environment = mapNodeEnvToInfisicalEnv(bootConfig.ENVIRONMENT || 'development');

  try {
    // 2. Auth no Infisical
    const { data: authData } = await axios.post(`${bootConfig.INFISICAL_API_URL}/v1/auth/universal-auth/login`, {
      clientId: bootConfig.CLIENT_ID,
      clientSecret: bootConfig.CLIENT_SECRET
    });

    // 3. Busca Segredos
    const { data: secretsData } = await axios.get(`${bootConfig.INFISICAL_API_URL}/v3/secrets/raw`, {
      params: {
        workspaceId: bootConfig.PROJECT_ID,
        environment: environment
      },
      headers: { Authorization: `Bearer ${authData.accessToken}` }
    });

    // 4. Converte array do Infisical para um objeto chave:valor
    const infisicalSecrets = secretsData.secrets.reduce((acc: any, s: any) => {
      acc[s.secretKey] = s.secretValue;
      return acc;
    }, {});

    // 5. Mescla a ENV de boot com os segredos recuperados
    const finalConfigMap = {
      ENVIRONMENT: bootConfig.ENVIRONMENT,
      ...infisicalSecrets
    };

    // 6. Validação Final
    const validatedConfig = appConfigSchema.parse(finalConfigMap);

    logger.info('Configuracoes e segredos validados.');
    return validatedConfig;

  } catch (error: any) {
    logger.error('❌ Falha crítica no carregamento das configurações:');
    logger.error(error.response?.data || error.message);

    throw new Error('Could not load application configuration.');
  }
}
