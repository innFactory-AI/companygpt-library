#!/usr/bin/env node
// Lists every chat model deployed in the companyGPT fleet (companyGPT + companyGPT-Sovereign, latest origin/main)
// and compares it with admin/model-labels/labels.yaml.
//
//   node .github/skills/update-model-labels/scripts/fleet-models.mjs [--fleet ../companyGPT,../companyGPT-Sovereign]
//        [--ref origin/main] [--no-fetch] [--json]
//
// Reads the fleet repos with `git show <ref>:<path>`, so their working trees and branches stay untouched.
// Sources per repo: env/**/config.tfvars and cluster.tfvars (models_openai, google_models, anthropic_models,
// bedrock_aws_models, azure_models[].model_name, ai_gateway_*_models, model_id of vertex anthropic lists),
// env/**/librechat.yaml (every `models:` block: `default:` lists and deployment maps) and the defaults of the same
// variables in the root variables.tf. Non-chat models (images, speech, OCR, embeddings, routing) are filtered out.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const libRoot = resolve(here, '../../../..');
const args = process.argv.slice(2);
const opt = (name, dflt) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : dflt;
};
const fleet = opt('--fleet', [join(libRoot, '../companyGPT'), join(libRoot, '../companyGPT-Sovereign')].join(','))
	.split(',')
	.map((p) => resolve(p));
const ref = opt('--ref', 'origin/main');
const asJson = args.includes('--json');

// Not chat models: never in the model picker, never in labels.yaml (README "What is not in the list").
const NON_CHAT = [
	/image/i, /^dall-e/i, /whisper/i, /^tts/i, /transcribe/i, /realtime/i, /audio/i, /embedding/i, /^text-embedding/i,
	/e5-mistral/i, /document-ai/i, /ocr/i, /decision/i, /rerank/i, /^veo/i, /^imagen/i,
];
const isChat = (m) => !NON_CHAT.some((re) => re.test(m));

const LIST_VARS = /^(models_openai|google_models|anthropic_models|bedrock_aws_models)$/;
const GW_LIST_VARS = /^ai_gateway_\w*models$/;
const SKIP_GW = /^ai_gateway_services_models$/; // services key only (STT/TTS/images/OCR)

const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 64 << 20 });

/** model -> Set of "repo:tenant (source)" */
const found = new Map();
const add = (model, where) => {
	model = String(model).trim();
	if (!model || model.includes('${') || !isChat(model)) return;
	if (!found.has(model)) found.set(model, new Set());
	found.get(model).add(where);
};

/** Value text after `name =` up to the end of a balanced [ ] / { } or the end of the line. */
function valueAt(text, start) {
	let depth = 0;
	let inStr = false;
	for (let i = start; i < text.length; i++) {
		const c = text[i];
		if (inStr) {
			if (c === '\\') i++;
			else if (c === '"') inStr = false;
			continue;
		}
		if (c === '"') inStr = true;
		else if (c === '#' && depth === 0) return text.slice(start, i);
		else if (c === '[' || c === '{') depth++;
		else if (c === ']' || c === '}') depth--;
		else if (c === '\n' && depth <= 0) return text.slice(start, i);
	}
	return text.slice(start);
}
const stripComments = (s) => s.replace(/(^|\s)(#|\/\/).*$/gm, '$1');
const quoted = (s) => [...stripComments(s).matchAll(/"([^"]*)"/g)].map((m) => m[1]);

function scanHcl(text, where) {
	for (const m of text.matchAll(/^[ \t]*([a-z_]+)[ \t]*=[ \t]*/gm)) {
		const name = m[1];
		const val = valueAt(text, m.index + m[0].length);
		if (LIST_VARS.test(name)) quoted(val).flatMap((s) => s.split(',')).forEach((x) => add(x, where));
		else if (GW_LIST_VARS.test(name) && !SKIP_GW.test(name)) {
			// list(string) or list(object({ model_id, provider_model_id }))
			const ids = [...stripComments(val).matchAll(/(?<![a-z_])model_id\s*=\s*"([^"]+)"/g)].map((x) => x[1]);
			(ids.length ? ids : quoted(val)).forEach((x) => add(x, where));
		} else if (name === 'model_name') quoted(val).forEach((x) => add(x, where));
	}
}

function scanVariablesTf(text, where) {
	for (const m of text.matchAll(/variable\s+"([a-z_]+)"\s*\{/g)) {
		const name = m[1];
		if (!(LIST_VARS.test(name) || name === 'azure_models' || (GW_LIST_VARS.test(name) && !SKIP_GW.test(name))))
			continue;
		const body = valueAt(text, m.index + m[0].length - 1);
		const d = body.match(/\n\s*default\s*=\s*/);
		if (!d) continue;
		scanHcl(`${name} = ${valueAt(body, d.index + d[0].length)}\n`, where);
	}
}

function scanLibrechat(text, where) {
	let doc;
	try {
		doc = parse(text, { uniqueKeys: false });
	} catch (e) {
		console.error(`warn: ${where}: ${e.message.split('\n')[0]}`);
		return;
	}
	const walk = (node) => {
		if (Array.isArray(node)) return node.forEach(walk);
		if (!node || typeof node !== 'object') return;
		for (const [k, v] of Object.entries(node)) {
			if (k === 'models' && v && typeof v === 'object' && !Array.isArray(v)) {
				if (Array.isArray(v.default)) v.default.forEach((x) => add(x, where));
				else
					for (const [mk, mv] of Object.entries(v))
						if (!['fetch', 'default', 'userIdQuery'].includes(mk) && (mv === true || typeof mv === 'object'))
							add(mk, where);
			}
			walk(v);
		}
	};
	walk(doc?.endpoints);
}

const repos = [];
for (const repo of fleet) {
	const repoName = repo.split('/').pop();
	if (!args.includes('--no-fetch')) git(repo, 'fetch', '-q', 'origin');
	const sha = git(repo, 'rev-parse', '--short', ref).trim();
	repos.push(`${repoName}@${sha}`);
	const files = git(repo, 'ls-tree', '-r', '--name-only', ref).split('\n');
	for (const f of files) {
		const m = f.match(/^env\/(.+)\/(config\.tfvars|cluster\.tfvars|librechat\.yaml)$/);
		if (!m || /(^|\/)template/.test(m[1])) continue; // the template is not a tenant
		const text = git(repo, 'show', `${ref}:${f}`);
		const where = `${repoName}:${m[1]}`;
		if (m[2] === 'librechat.yaml') scanLibrechat(text, where);
		else scanHcl(text, where);
	}
	if (files.includes('variables.tf')) scanVariablesTf(git(repo, 'show', `${ref}:variables.tf`), `${repoName}:variables.tf default`);
}

const labels = parse(readFileSync(join(libRoot, 'admin/model-labels/labels.yaml'), 'utf8'));
const labelled = new Map(); // id or alias -> canonical id
for (const e of labels.models) {
	labelled.set(e.model, e.model);
	for (const a of e.aliases ?? []) labelled.set(a, e.model);
}
// Bedrock deploys `eu.anthropic.<id>` / `anthropic.<id>`; labels match the id or an alias.
const lookup = (m) => labelled.get(m) ?? labelled.get(m.replace(/^(eu|us|apac|global)\./, ''));

const missing = [...found.keys()].filter((m) => !lookup(m)).sort();
const fleetCanon = new Set([...found.keys()].map(lookup).filter(Boolean));
const unused = labels.models.map((e) => e.model).filter((m) => !fleetCanon.has(m));
const onlyDefaults = (m) => [...found.get(m)].every((w) => w.endsWith('variables.tf default'));

if (asJson) {
	const out = { repos, missing: {}, unusedLabels: unused };
	for (const m of missing) out.missing[m] = [...found.get(m)].sort();
	console.log(JSON.stringify(out, null, 2));
} else {
	console.log(`Fleet: ${repos.join(', ')} — ${found.size} chat model ids, ${labels.models.length} label entries\n`);
	const tenantMissing = missing.filter((m) => !onlyDefaults(m));
	const defaultMissing = missing.filter(onlyDefaults);
	console.log(`Missing in labels.yaml, deployed in a tenant (${tenantMissing.length}):`);
	for (const m of tenantMissing) {
		const w = [...found.get(m)].sort();
		console.log(`  ${m}`);
		console.log(`      ${w.slice(0, 6).join(', ')}${w.length > 6 ? `, … (+${w.length - 6})` : ''}`);
	}
	if (defaultMissing.length)
		console.log(
			`\nOnly in a root variables.tf default, no tenant sets them (usually legacy defaults every tenant overrides; ` +
				`label only if a tenant really serves them):\n  ${defaultMissing.join(', ')}`,
		);
	console.log(`\nLabelled but not deployed anywhere (${unused.length}; may stay until retired everywhere):`);
	if (unused.length) console.log(`  ${unused.join(', ')}`);
}
