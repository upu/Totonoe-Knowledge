import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

interface ToolContribution {
  name: string;
  toolReferenceName?: string;
  canBeReferencedInPrompt?: boolean;
  inputSchema?: {
    required?: string[];
    properties?: Record<string, unknown>;
  };
}

test("contributes explicit save and search language model tools", async () => {
  const manifest = JSON.parse(await readFile("package.json", "utf8")) as {
    bin?: Record<string, string>;
    scripts?: Record<string, string>;
    capabilities?: { untrustedWorkspaces?: { supported?: boolean } };
    contributes?: {
      commands?: Array<{ command: string; title: string }>;
      menus?: { "editor/title"?: Array<{ command: string; when?: string }> };
      languageModelTools?: ToolContribution[];
      configuration?: { properties?: Record<string, { default?: unknown }> };
    };
  };
  const tools = manifest.contributes?.languageModelTools ?? [];
  const save = tools.find((tool) => tool.name === "totonoe-knowledge_saveKnowledge");
  const search = tools.find((tool) => tool.name === "totonoe-knowledge_searchKnowledge");

  assert.equal(save?.toolReferenceName, "totonoeKnowledgeSave");
  assert.equal(save?.canBeReferencedInPrompt, true);
  assert.ok(save?.inputSchema?.required?.includes("title"));
  assert.ok(save?.inputSchema?.properties?.appliesFrom);
  assert.ok(save?.inputSchema?.properties?.appliesTo);
  assert.equal(search?.toolReferenceName, "totonoeKnowledgeSearch");
  assert.equal(search?.canBeReferencedInPrompt, true);
  assert.ok(search?.inputSchema?.required?.includes("query"));
  assert.ok(search?.inputSchema?.properties?.version);
  assert.equal(manifest.capabilities?.untrustedWorkspaces?.supported, false);
  assert.equal(manifest.bin?.["totonoe-knowledge-mcp"], "./dist/mcp-server.js");
  assert.match(manifest.scripts?.package ?? "", /test:mcp/);
  const settings = manifest.contributes?.configuration?.properties ?? {};
  assert.equal(settings["totonoeKnowledge.languageModel"]?.default, "auto");
  assert.equal(settings["totonoeKnowledge.embedding.provider"]?.default, "disabled");
  assert.equal(settings["totonoeKnowledge.embedding.ollama.endpoint"]?.default, "http://127.0.0.1:11434");
  assert.equal(settings["totonoeKnowledge.embedding.ollama.model"]?.default, "embeddinggemma");
  assert.equal(settings["totonoeKnowledge.embedding.minimumSimilarity"]?.default, -1);

  const commands = new Set(manifest.contributes?.commands?.map((command) => command.command));
  for (const command of [
    "totonoeKnowledge.registerFromClipboardWithAi",
    "totonoeKnowledge.registerFromClipboardWithTemplate",
    "totonoeKnowledge.registerSelectionWithAi",
    "totonoeKnowledge.registerSelectionWithTemplate",
    "totonoeKnowledge.selectRepository",
    "totonoeKnowledge.showRepository",
    "totonoeKnowledge.useWorkspaceRepository",
    "totonoeKnowledge.searchForVersion",
    "totonoeKnowledge.saveDraft",
    "totonoeKnowledge.generateCurrentView",
    "totonoeKnowledge.showCurrentViewLinks",
    "totonoeKnowledge.markCurrentViewAffected",
  ]) {
    assert.ok(commands.has(command), `command should be contributed: ${command}`);
  }
  assert.ok(
    manifest.contributes?.menus?.["editor/title"]?.some((item) =>
      item.command === "totonoeKnowledge.saveDraft" && item.when?.includes("resourceScheme == untitled"),
    ),
    "the explicit registration action should remain available in the preview editor title",
  );
  for (const command of [
    "totonoeKnowledge.registerFromClipboardWithTemplate",
    "totonoeKnowledge.registerSelectionWithTemplate",
  ]) {
    assert.match(
      manifest.contributes?.commands?.find((candidate) => candidate.command === command)?.title ?? "",
      /AIを使わず/,
    );
  }
});
