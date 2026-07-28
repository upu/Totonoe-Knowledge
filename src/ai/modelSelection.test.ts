import assert from "node:assert/strict";
import test from "node:test";
import {
  orderModelsByPreviousSelection,
  resolveModelPreference,
  reuseOrSelectModel,
} from "./modelSelection";

const models = [
  { id: "model-a", name: "A", vendor: "copilot" },
  { id: "model-b", name: "B", vendor: "copilot" },
  { id: "model-c", name: "C", vendor: "copilot" },
];
const modelsWithAuto = [
  ...models,
  { id: "auto", name: "Other Auto", vendor: "other" },
  { id: "auto", name: "Copilot Auto", vendor: "copilot" },
];

test("moves the previously selected model to the front", () => {
  assert.deepEqual(
    orderModelsByPreviousSelection(models, "model-c").map((model) => model.id),
    ["model-c", "model-a", "model-b"],
  );
});

test("preserves provider order without a matching previous model", () => {
  assert.deepEqual(
    orderModelsByPreviousSelection(models, "missing").map((model) => model.id),
    ["model-a", "model-b", "model-c"],
  );
  assert.deepEqual(
    orderModelsByPreviousSelection(models, undefined).map((model) => model.id),
    ["model-a", "model-b", "model-c"],
  );
});

test("does not mutate the provider model list", () => {
  orderModelsByPreviousSelection(models, "model-c");
  assert.deepEqual(models.map((model) => model.id), ["model-a", "model-b", "model-c"]);
});

test("auto selects the GitHub Copilot Auto model without prompting", () => {
  assert.deepEqual(
    resolveModelPreference(modelsWithAuto, "auto"),
    { status: "selected", model: modelsWithAuto[4] },
  );
  assert.deepEqual(
    resolveModelPreference(modelsWithAuto.slice(0, 4), "auto"),
    { status: "prompt", configuredModelUnavailable: true },
  );
});

test("a configured model ID selects the matching model without prompting", () => {
  assert.deepEqual(
    resolveModelPreference(models, "model-b"),
    { status: "selected", model: models[1] },
  );
  assert.deepEqual(
    resolveModelPreference(models, "missing"),
    { status: "prompt", configuredModelUnavailable: true },
  );
});

test("ask preserves explicit selection and an empty provider is unavailable", () => {
  assert.deepEqual(
    resolveModelPreference(models, "ask"),
    { status: "prompt", configuredModelUnavailable: false },
  );
  assert.deepEqual(
    resolveModelPreference([], "auto"),
    { status: "unavailable" },
  );
});

test("reuses the generation model for relation classification", async () => {
  let selections = 0;
  const generatedWith = models[1];
  const selected = await reuseOrSelectModel(generatedWith, async () => {
    selections += 1;
    return models[0];
  });

  assert.equal(selected, generatedWith);
  assert.equal(selections, 0);
});

test("selects a relation model only when generation did not use one", async () => {
  let selections = 0;
  const selected = await reuseOrSelectModel(undefined, async () => {
    selections += 1;
    return models[0];
  });

  assert.equal(selected, models[0]);
  assert.equal(selections, 1);
});
