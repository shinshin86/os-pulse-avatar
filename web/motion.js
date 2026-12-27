export function createMotion() {
  const pose = {
    busy: 0, traffic: 0, fatigue: 0, receiving: 0, writing: 0,
    rush: 0, relief: 0, phase: 0, t: 0, nod: 0.5,
  };

  function react(event) {
    if (!event) return;
    pose.rush = pose.relief = 0;
    if (event === "rush" || event === "launch" || event === "wake") pose.rush = 1;
    if (event === "relief" || event === "power") pose.relief = 1;
  }

  function advance(frame, dt, strength = 1) {
    for (const key of ["busy", "traffic", "fatigue", "writing", "receiving"]) {
      let target = frame?.[key] ?? 0;
      if (key === "fatigue" && (frame?.sleepy || frame?.lowBattery || frame?.hot))
        target = Math.max(target, 0.8);
      pose[key] += (target - pose[key]) * (1 - Math.exp(-8 * dt));
    }
    pose.rush *= Math.exp(-dt * 2.2);
    pose.relief *= Math.exp(-dt * 1.35);
    pose.phase += dt * (1.25 + 8 * pose.busy * strength);
    pose.t += dt;
    pose.nod = 0.5 + 0.45 * pose.busy * Math.sin(pose.phase * 2);
    pose.strength = strength;
  }
  return { pose, react, advance };
}

export const { pose, react, advance } = createMotion();
