import type {CellularSubstrate,IonName} from './CellularSubstrate';

/** Reduced electroneutral K-Cl transport. The rate is a model parameter. */
export function stepPotassiumChlorideTransport(
  substrate: CellularSubstrate, maxPairsPerMs: number, dtMs: number,
): number {
  return stepCotransport(substrate,maxPairsPerMs,dtMs,[['K',1],['Cl',1]]);
}

export function stepSodiumPotassiumChlorideTransport(substrate:CellularSubstrate,maxCyclesPerMs:number,dtMs:number):number{
  return stepCotransport(substrate,maxCyclesPerMs,dtMs,[['Na',1],['K',1],['Cl',2]]);
}

function stepCotransport(substrate:CellularSubstrate, maxPairsPerMs:number, dtMs:number,
  ions:ReadonlyArray<readonly [IonName,number]>):number{
  if (![maxPairsPerMs, dtMs].every(value => Number.isFinite(value) && value >= 0))
    throw new Error('Finite non-negative cotransport rate and time required');
  if (maxPairsPerMs === 0 || dtMs === 0) return 0;
  const {intracellular: inside, extracellular: outside} = substrate.getState();
  const {intracellularVolumeFemtoliters: vi, extracellularVolumeFemtoliters: vo} = substrate.getConfig();
  const ratio = vi / vo;
  const moleculesPerMm = vi * 6.02214076e5;
  // Positive shift exports a pair. Opposite charges cancel their voltage terms.
  const driveAt = (shift: number) => {
    const inner = ions.reduce((sum,[ion,n])=>sum+n*Math.log(Math.max(0,inside[ion]-n*shift)),0);
    const outer = ions.reduce((sum,[ion,n])=>sum+n*Math.log(Math.max(0,outside[ion]+n*shift*ratio)),0);
    return inner === outer ? 0 : Math.tanh((inner - outer) / 2);
  };
  const drive = driveAt(0);
  if (drive === 0) return 0;
  const direction = Math.sign(drive);
  const available = direction > 0 ? Math.min(...ions.map(([ion,n])=>inside[ion]/n)) : Math.min(...ions.map(([ion,n])=>outside[ion]/n))/ratio;
  let amount = Math.min(available, maxPairsPerMs * dtMs / moleculesPerMm * Math.abs(drive));
  if (direction * driveAt(direction * amount) < 0) {
    // A long timestep may reach equilibrium, but must not reverse the gradient.
    let lo = 0, hi = amount;
    for (let i = 0; i < 52; i++) {
      const mid = lo + (hi - lo) / 2;
      if (direction * driveAt(direction * mid) >= 0) lo = mid;
      else hi = mid;
    }
    amount = lo;
  }
  const shift = direction * amount;
  if (shift !== 0) substrate.transportIons(Object.fromEntries(ions.map(([ion,n])=>[ion,-n*shift])));
  return shift * moleculesPerMm;
}
