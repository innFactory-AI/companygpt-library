#!/usr/bin/env node
// Lists every chat model deployed in the companyGPT fleet (companyGPT + companyGPT-Sovereign, latest origin/main)
// and compares it with admin/model-labels/labels.yaml.
//
//   node .github/skills/update-model-labels/scripts/fleet-models.mjs [--fleet ../companyGPT,../companyGPT-Sovereign]
//        [--admin ../companyADMIN] [--ref origin/main] [--no-fetch] [--json]
//
// Reads the fleet repos with `git show <ref>:<path>`, so their working trees and branches stay untouched.
// Sources per repo: env/**/config.tfvars and cluster.tfvars (models_openai, google_models, anthropic_models,
// bedrock_aws_models, azure_models[].model_name, ai_gateway_*_models, model_id of vertex anthropic lists),
// env/**/librechat.yaml (every `models:` block: `default:` lists and deployment maps) and the defaults of the same
// variables in the root variables.tf. Non-chat models (images, speech, OCR, embeddings, routing) are filtered out.
//
// Also checks successors against companyADMIN (`--admin ../companyADMIN`, same ref): replaced models set to
// "available" in tenants without their successor (the label sync never shows an available model, and hides a
// featured one only where a successor is offered), and supersededBy vs the model upkeep chains
// (src/data/model-upkeep.json).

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

// Successor gaps: companyADMIN hides a `featured` model only where one of its successors is offered
// (label-planner `successorOffered`); `available` models are never in the menu. A replaced model set to `available`
// therefore drops out of the menu even in tenants that do not have the successor.
const byModel = new Map(labels.models.map((e) => [e.model, e]));
const tenantModels = new Map(); // "repo:tenant" -> Set of canonical ids
for (const [m, wheres] of found) {
	const c = lookup(m);
	if (!c) continue;
	for (const w of wheres) {
		if (w.endsWith('variables.tf default')) continue;
		if (!tenantModels.has(w)) tenantModels.set(w, new Set());
		tenantModels.get(w).add(c);
	}
}
const successorIn = (e, have, seen = new Set()) =>
	(e.supersededBy ?? []).some((s) => {
		if (seen.has(s)) return false;
		seen.add(s);
		return have.has(s) || (byModel.has(s) && successorIn(byModel.get(s), have, seen));
	});
const gaps = []; // { model, menu, tenants }
for (const e of labels.models) {
	if (!e.supersededBy?.length) continue;
	const tenants = [...tenantModels].filter(([, have]) => have.has(e.model) && !successorIn(e, have)).map(([t]) => t);
	if (tenants.length) gaps.push({ model: e.model, menu: e.menu ?? 'available', successors: e.supersededBy, tenants });
}

// Model upkeep (companyADMIN src/data/model-upkeep.json): chains oldest -> newest that move agents to a newer model.
// Compare with supersededBy: same family, same direction.
const adminRepo = resolve(opt('--admin', join(libRoot, '../companyADMIN')));
let upkeep = null;
try {
	if (!args.includes('--no-fetch')) git(adminRepo, 'fetch', '-q', 'origin');
	upkeep = {
		ref: `companyADMIN@${git(adminRepo, 'rev-parse', '--short', ref).trim()}`,
		table: JSON.parse(git(adminRepo, 'show', `${ref}:src/data/model-upkeep.json`)),
	};
} catch {
	console.error(`warn: no model upkeep table (${adminRepo} ${ref}:src/data/model-upkeep.json), comparison skipped`);
}
const reach = (e, out = new Set()) => {
	for (const x of e.supersededBy ?? [])
		if (!out.has(x)) {
			out.add(x);
			if (byModel.has(x)) reach(byModel.get(x), out);
		}
	return out;
};
const upkeepDiffs = [];
if (upkeep) {
	for (const chain of upkeep.table.chains) {
		const canon = chain.map((m) => lookup(m) ?? null);
		canon.forEach((c, i) => {
			if (!c) return;
			const later = [...new Set(canon.slice(i + 1).filter((x) => x && x !== c))];
			const e = byModel.get(c);
			const sup = e.supersededBy ?? [];
			if (!later.length) {
				if (sup.length) upkeepDiffs.push({ model: c, labels: sup, upkeep: [], note: 'newest of its upkeep chain' });
			} else if (![...reach(e)].some((s) => later.includes(s)))
				upkeepDiffs.push({ model: c, labels: sup, upkeep: later, note: `upkeep moves agents to ${chain.at(-1)}` });
		});
	}
	const inChains = new Set(upkeep.table.chains.flat().map((m) => lookup(m)).filter(Boolean));
	for (const e of labels.models)
		if (e.supersededBy?.length && !inChains.has(e.model))
			upkeepDiffs.push({ model: e.model, labels: e.supersededBy, upkeep: null, note: 'not in any upkeep chain' });
}

if (asJson) {
	const out = { repos, missing: {}, unusedLabels: unused, successorGaps: gaps, upkeep: upkeep?.ref ?? null, upkeepDiffs };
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

	const lost = gaps.filter((g) => g.menu !== 'featured');
	const shown = gaps.filter((g) => g.menu === 'featured');
	console.log(
		`\nReplaced models set to "available" in tenants that have none of their successors (${lost.length}): these ` +
			`tenants lose the model from the menu. Make it "featured" (companyADMIN hides it wherever a successor is ` +
			`offered) unless the tenant has another current model of that family:`,
	);
	for (const g of lost) console.log(`  ${g.model} -> ${g.successors.join(', ')}: ${g.tenants.join(', ')}`);
	if (shown.length)
		console.log(
			`  (ok: ${shown.length} featured replaced models stay in the menu of tenants without the successor: ` +
				`${shown.map((g) => `${g.model} ${g.tenants.length}`).join(', ')})`,
		);

	if (upkeep) {
		console.log(`\nsupersededBy vs companyADMIN model upkeep chains (${upkeep.ref}, ${upkeepDiffs.length} differences):`);
		for (const d of upkeepDiffs)
			console.log(
				`  ${d.model}: labels -> ${d.labels.join(', ') || '(none)'}; ` +
					`upkeep -> ${d.upkeep === null ? '(no chain)' : d.upkeep.join(', ') || '(newest)'} — ${d.note}`,
			);
	}
}
