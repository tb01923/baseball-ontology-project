import { readFile } from 'node:fs/promises';
import { validateProjection } from './baseball_validator.mjs';

const args = process.argv.slice(2);
if (args.length !== 0 && args.length !== 2) {
  console.error('Usage: node model/validation/validate_baseball.mjs [model.json schema.json]');
  process.exitCode = 2;
} else {
  const [modelPath, schemaPath] = args.length ? args : [
    new URL('../generated/baseball-model.json', import.meta.url),
    new URL('../generated/baseball-schema.json', import.meta.url),
  ];
  let documents;
  try {
    documents = await Promise.all(
      [modelPath, schemaPath].map(async path => JSON.parse(await readFile(path, 'utf8'))),
    );
  } catch (error) {
    console.error(`Unable to load model or schema: ${error.message}`);
    process.exitCode = 1;
  }
  if (documents) {
    const result = validateProjection(...documents);
    if (result.valid) console.log('Explorer projection is valid.');
    else {
      console.error(result.errors.join('\n'));
      process.exitCode = 1;
    }
  }
}
