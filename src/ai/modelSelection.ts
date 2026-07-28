export interface IdentifiedModel {
  id: string;
  vendor?: string;
}

export type ModelPreferenceResolution<T extends IdentifiedModel> =
  | { status: "selected"; model: T }
  | { status: "prompt"; configuredModelUnavailable: boolean }
  | { status: "unavailable" };

export function orderModelsByPreviousSelection<T extends IdentifiedModel>(
  models: readonly T[],
  previousModelId: string | undefined,
): T[] {
  if (!previousModelId) return [...models];
  return [...models].sort((left, right) => {
    const leftWasPrevious = left.id === previousModelId;
    const rightWasPrevious = right.id === previousModelId;
    if (leftWasPrevious === rightWasPrevious) return 0;
    return leftWasPrevious ? -1 : 1;
  });
}

export function resolveModelPreference<T extends IdentifiedModel>(
  models: readonly T[],
  preference: string,
): ModelPreferenceResolution<T> {
  if (!models.length) return { status: "unavailable" };
  const normalizedPreference = preference.trim() || "auto";
  if (normalizedPreference === "ask") {
    return { status: "prompt", configuredModelUnavailable: false };
  }
  if (normalizedPreference === "auto") {
    const copilotAuto = models.find((model) =>
      model.id === "auto" && model.vendor === "copilot"
    );
    return copilotAuto
      ? { status: "selected", model: copilotAuto }
      : { status: "prompt", configuredModelUnavailable: true };
  }
  const configured = models.find((model) => model.id === normalizedPreference);
  if (configured) return { status: "selected", model: configured };
  return { status: "prompt", configuredModelUnavailable: true };
}

export async function reuseOrSelectModel<T>(
  generationModel: T | undefined,
  selectModel: () => Promise<T | null | undefined>,
): Promise<T | null | undefined> {
  return generationModel ?? selectModel();
}
