import assert from "node:assert/strict";
import test from "node:test";
import {
  isRipSoundEnabled,
  setRipSoundEnabled,
  unlockRipAudio,
  playRipSound,
} from "../src/ripAudio";

test("rip audio stays off and safe without a browser", () => {
  assert.equal(isRipSoundEnabled(), false);
  setRipSoundEnabled(true);
  unlockRipAudio();
  for (const sound of ["tear", "slide", "hit", "bigHit"] as const)
    playRipSound(sound);
  assert.equal(isRipSoundEnabled(), false);
});
