/** Strict detached numeric/boolean checkpoint trees. No arbitrary property hydration. */
export function checkpointTree<T>(input: unknown, template: T): T {
  const fail = (): never => { throw new Error('Invalid checkpoint shape or non-finite value'); };
  if (typeof template === 'number') return (typeof input === 'number' && Number.isFinite(input) ? input : fail()) as T;
  if (typeof template === 'boolean') return (typeof input === 'boolean' ? input : fail()) as T;
  if (typeof template === 'string') return (input === template ? input : fail()) as T;
  if (!template || typeof template !== 'object' || !input || typeof input !== 'object' || Array.isArray(input) !== Array.isArray(template)) return fail();
  const objectInput = input;
  // Only the numerical ATP fields may be absent in legacy energy checkpoints.
  const missingEnergyNumerics = ['atpRoundingUnits', 'atpConsumedRoundingUnits', 'atpRegeneratedRoundingUnits']
    .filter(key => Object.hasOwn(template, key) && !Object.hasOwn(objectInput, key));
  if (missingEnergyNumerics.length && ['atpUnits', 'atpCapacity', 'totalAtpConsumed', 'totalAtpRegenerated']
      .every(key => Object.hasOwn(template, key) && Object.hasOwn(objectInput, key))) {
    input = { ...objectInput, ...Object.fromEntries(missingEnergyNumerics.map(key => [key, 0])) };
  }
  const keys = Object.keys(template);
  if (Object.keys(input).length !== keys.length || keys.some(k => !Object.prototype.hasOwnProperty.call(input, k))) return fail();
  const result: any = Array.isArray(template) ? [] : {};
  for (const key of keys) result[key] = checkpointTree((input as any)[key], (template as any)[key]);
  return result;
}
export function compatibleConfig(input: unknown, expected: unknown): void {
  const normalized = checkpointTree(input, expected);
  if (JSON.stringify(normalized) !== JSON.stringify(expected)) throw new Error('Incompatible checkpoint configuration');
}
export function checkpointRange(values: number[], min = 0, max = Infinity): void {
  if (!values.every(x => Number.isFinite(x) && x >= min && x <= max)) throw new Error('Checkpoint value outside supported range');
}
/** Dynamic enums must be checked explicitly, not matched to a fresh owner's initial label. */
export function checkpointChoice<T extends string>(input:unknown,choices:readonly T[]):T {
  if(typeof input!=='string'||!choices.includes(input as T))throw new Error('Invalid checkpoint enum');
  return input as T;
}
