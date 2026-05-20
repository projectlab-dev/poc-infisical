import { AppConfiguration, loadConfig } from "./infraestruture/config";
import { logger } from "./infraestruture/logger";

function writeEnvironmentBanner(name:string, value: string): string {
  return `  |   ${name}: ${value.padEnd(46 - name.length)}|`;
}

function buildBanner(config: AppConfiguration): string {
  return [
    '',
    '  +---------------------------------------------------+',
    '  |                                                   |',
    '  |   Application started successfully                |',
    '  |                                                   |',
    writeEnvironmentBanner('Environment', config.ENVIRONMENT),
    writeEnvironmentBanner('Postgres Password', config.POSTGRES_PASSWORD),
    '  |                                                   |',
    '  +---------------------------------------------------+',
    '',
  ].join('\n');
}

async function main() {
  const config = await loadConfig();
  const banner = buildBanner(config);

  logger.info(banner);
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error });
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { reason });
  process.exit(1);
});

main().catch((error) => {
  logger.error('Failed to start server', { error });
  process.exit(1);
});
