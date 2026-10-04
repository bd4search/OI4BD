/** @license SPDX-License-Identifier: Apache-2.0
 * P0 — brainstem arousal, autonomic and neuromodulatory substrate.
 */
export interface BrainstemState {
  timeMs: number;
  locusCoeruleus: number;
  dorsalRaphe: number;
  pedunculopontine: number;
  parabrachial: number;
  nucleusTractusSolitarius: number;
  medullaryReticular: number;
  pontineReticular: number;
  superiorColliculus: number;
  inferiorColliculus: number;
  sympatheticOutput: number;
  parasympatheticOutput: number;
  respiratoryDrive: number;
  cardiovascularDrive: number;
  arousal: number;
  motorReadiness: number;
  ascendingArousalDrive: number;
}

export interface BrainstemInput {
  dtMs: number;
  hypothalamicDrive: number;
  interoceptiveDrive: number;
  threatDrive: number;
  sensoryDrive: number;
  motorDrive: number;
  sleepFraction: number;
  cardiovascularError: number;
  respiratoryError: number;
  painDrive: number;
}

const c = (x: number) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
const smooth = (x: number, t: number, dt: number, tau = 25) => x + (t - x) * (1 - Math.exp(-Math.max(0, dt) / tau));

export class Brainstem {
  private timeMs = 0;
  private state: BrainstemState = {
    timeMs: 0, locusCoeruleus: 0, dorsalRaphe: 0, pedunculopontine: 0,
    parabrachial: 0, nucleusTractusSolitarius: 0, medullaryReticular: 0,
    pontineReticular: 0, superiorColliculus: 0, inferiorColliculus: 0,
    sympatheticOutput: 0, parasympatheticOutput: 0, respiratoryDrive: 0,
    cardiovascularDrive: 0, arousal: 0, motorReadiness: 0, ascendingArousalDrive: 0,
  };

  public step(input: BrainstemInput): BrainstemState {
    if (!Number.isFinite(input.dtMs) || input.dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    this.timeMs += input.dtMs;
    const h = c(input.hypothalamicDrive), i = c(input.interoceptiveDrive), t = c(input.threatDrive);
    const s = c(input.sensoryDrive), m = c(input.motorDrive), sleep = c(input.sleepFraction);
    const cv = c(input.cardiovascularError), resp = c(input.respiratoryError), pain = c(input.painDrive);

    const nsts = c(0.34 * i + 0.22 * cv + 0.20 * resp + 0.16 * pain + 0.08 * s);
    const pbn = c(0.35 * nsts + 0.25 * t + 0.20 * pain + 0.20 * s);
    const lc = c(0.45 * t + 0.25 * s + 0.20 * i + 0.10 * (1 - sleep));
    const dr = c(0.40 * sleep + 0.25 * (1 - t) + 0.20 * i + 0.15 * h);
    const ppt = c(0.45 * (1 - sleep) + 0.25 * m + 0.20 * h + 0.10 * s);
    const medRet = c(0.38 * nsts + 0.24 * t + 0.20 * resp + 0.18 * h);
    const pontRet = c(0.40 * ppt + 0.25 * s + 0.20 * m + 0.15 * lc);
    const supCol = c(0.60 * s + 0.25 * t + 0.15 * m);
    const infCol = c(0.60 * s + 0.25 * pain + 0.15 * m);
    const sympathetic = c(0.48 * medRet + 0.25 * t + 0.17 * cv + 0.10 * lc);
    const parasympathetic = c(0.48 * nsts + 0.22 * dr + 0.18 * sleep + 0.12 * (1 - t));
    const respiratory = c(0.48 * resp + 0.24 * medRet + 0.16 * pbn + 0.12 * ppt);
    const cardiovascular = c(0.50 * cv + 0.25 * nsts + 0.15 * medRet + 0.10 * sympathetic);
    const arousalTarget = c(0.30 * lc + 0.22 * ppt + 0.20 * pontRet + 0.16 * medRet + 0.12 * (1 - sleep));
    const motorTarget = c(0.40 * ppt + 0.25 * pontRet + 0.20 * supCol + 0.15 * m);
    const ascending = c(0.45 * arousalTarget + 0.25 * lc + 0.20 * ppt + 0.10 * (1 - sleep));

    this.state = {
      timeMs: this.timeMs,
      locusCoeruleus: smooth(this.state.locusCoeruleus, lc, input.dtMs),
      dorsalRaphe: smooth(this.state.dorsalRaphe, dr, input.dtMs),
      pedunculopontine: smooth(this.state.pedunculopontine, ppt, input.dtMs),
      parabrachial: smooth(this.state.parabrachial, pbn, input.dtMs),
      nucleusTractusSolitarius: smooth(this.state.nucleusTractusSolitarius, nsts, input.dtMs),
      medullaryReticular: smooth(this.state.medullaryReticular, medRet, input.dtMs),
      pontineReticular: smooth(this.state.pontineReticular, pontRet, input.dtMs),
      superiorColliculus: smooth(this.state.superiorColliculus, supCol, input.dtMs),
      inferiorColliculus: smooth(this.state.inferiorColliculus, infCol, input.dtMs),
      sympatheticOutput: sympathetic,
      parasympatheticOutput: parasympathetic,
      respiratoryDrive: respiratory,
      cardiovascularDrive: cardiovascular,
      arousal: smooth(this.state.arousal, arousalTarget, input.dtMs),
      motorReadiness: smooth(this.state.motorReadiness, motorTarget, input.dtMs),
      ascendingArousalDrive: smooth(this.state.ascendingArousalDrive, ascending, input.dtMs),
    };
    return { ...this.state };
  }

  public getState(): BrainstemState { return { ...this.state }; }
  public reset(): void {
    this.timeMs = 0;
    this.state = {
      timeMs: 0, locusCoeruleus: 0, dorsalRaphe: 0, pedunculopontine: 0,
      parabrachial: 0, nucleusTractusSolitarius: 0, medullaryReticular: 0,
      pontineReticular: 0, superiorColliculus: 0, inferiorColliculus: 0,
      sympatheticOutput: 0, parasympatheticOutput: 0, respiratoryDrive: 0,
      cardiovascularDrive: 0, arousal: 0, motorReadiness: 0, ascendingArousalDrive: 0,
    };
  }
}
