import path from 'path';
import { query } from '@anthropic-ai/claude-agent-sdk';
import { SYSTEM_PROMPT } from './system-prompt';
import {
  installerSkill,
  migratorSkill,
  apiCheckerSkill,
  dataServiceCheckerSkill,
  mobileCheckerSkill,
} from './skills';

const ROOT = path.resolve(__dirname, '..', '..');
const prompt = process.argv.slice(2).join(' ').trim()
  || 'Vérifie l\'état complet du projet : installation, migrations, API, data-service et mobile.';

async function main() {
  console.log(`\n🤖  PronoApp Agent`);
  console.log(`📁  ${ROOT}`);
  console.log(`💬  "${prompt}"\n`);
  console.log('─'.repeat(60));

  for await (const message of query({
    prompt,
    options: {
      cwd: ROOT,
      allowedTools: ['Bash', 'Read', 'Glob', 'Grep', 'Agent'],
      permissionMode: 'acceptEdits',
      systemPrompt: SYSTEM_PROMPT,
      maxTurns: 80,
      model: 'claude-opus-4-6',
      agents: {
        installer: installerSkill,
        migrator: migratorSkill,
        'api-checker': apiCheckerSkill,
        'data-service-checker': dataServiceCheckerSkill,
        'mobile-checker': mobileCheckerSkill,
      },
    },
  })) {
    if ('result' in message) {
      console.log('\n' + '─'.repeat(60));
      console.log('✅  Terminé\n');
      console.log(message.result);
    }
  }
}

main().catch((err) => {
  console.error('❌  Agent error:', err.message);
  process.exit(1);
});
