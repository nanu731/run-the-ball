// Both inputs are fractions. Extra pass turnovers replace incompletions.
export function sequences(clock = 0, risk = 0) {
  const runTD = 122 / 210;
  const stopped = 86 / 210;
  const passTD = 61 / 106;
  const incomplete = 41 / 106 - risk;
  const short = 4 / 106;

  // Only two consecutive live-clock failures put the last snap in doubt.
  const twoRuns = runTD + stopped * runTD;
  const passThenRun = passTD + incomplete * twoRuns + short * (runTD + stopped * clock * runTD);
  const runThenPass = runTD + stopped * (passTD + (incomplete + short * clock) * runTD);
  const threeRuns = twoRuns + stopped * stopped * clock * runTD;
  return [passThenRun, runThenPass, threeRuns];
}
