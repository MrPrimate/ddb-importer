// DDB's trigger rules as the dice library applies them to Dice So Nice results, and its trigger sounds.
import { triggersFor, removalTriggersFor, ddbValue, expandAnimations, playSound } from "../../vendor/dice-ddb-nice/effects.mjs";
import { dieClipNames } from "../../vendor/dice-ddb-nice/die-clips.mjs";

describe("roll triggers", () => {
  it("fire maxRoll on the top face and minRoll on a 1", () => {
    expect(triggersFor("d20", 20)).toEqual(["rollComplete", "maxRoll"]);
    expect(triggersFor("d20", 1)).toEqual(["rollComplete", "minRoll"]);
    expect(triggersFor("d6", 4)).toEqual(["rollComplete"]);
  });

  it("treat the d100's tens die as a d10 with no minRoll", () => {
    expect(triggersFor("d100", 10)).toEqual(["rollComplete", "maxRoll"]);
    expect(triggersFor("d100", 1)).toEqual(["rollComplete"]);
  });

  it("add the crit, fail or other variant on removal", () => {
    expect(removalTriggersFor("d20", 20)).toEqual(["dieRemoved", "critDieRemoved"]);
    expect(removalTriggersFor("d20", 1)).toEqual(["dieRemoved", "failDieRemoved"]);
    expect(removalTriggersFor("d20", 7)).toEqual(["dieRemoved", "nonCritNonFailDieRemoved"]);
    expect(removalTriggersFor("d100", 1)).toEqual(["dieRemoved", "nonCritNonFailDieRemoved"]);
  });

  it("count d100 values as DDB does (00 to 90)", () => {
    expect(ddbValue("d100", 10)).toBe(0);
    expect(ddbValue("d100", 3)).toBe(30);
    expect(ddbValue("d10", 10)).toBe(10);
  });

  it("pick one of each set of alternative animations", () => {
    const a = { name: "a" }, b = { name: "b" }, c = { name: "c" };
    const out = expandAnimations([a, { choices: [[b], [c]] }]);
    expect(out).toHaveLength(2);
    expect(out[0]).toBe(a);
    expect([b, c]).toContain(out[1]);
  });
});

describe("die model clips", () => {
  const clips = [{ name: "idle" }, { name: "crit" }, { name: "value3" }];

  it("are the manifest animations named after a clip of the model", () => {
    const info = {
      animations: [
        { name: "idle", trigger: "rollBegin", loop: true },
        { name: "crit", trigger: "maxRoll" },
        { name: "fade", trigger: "dieRemoved", url: "animations/fade.json" },
        { choices: [[{ name: "crit", trigger: "maxRoll" }]] },
      ],
    };
    expect([...dieClipNames(info, clips)].sort()).toEqual(["crit", "idle"]);
  });

  it("leave out per-value result poses (baked, not played)", () => {
    const info = { animations: [{ name: "value3", trigger: "rollComplete", value: 3 }] };
    expect(dieClipNames(info, clips).size).toBe(0);
  });
});

describe("trigger sounds", () => {
  afterEach(() => vi.unstubAllGlobals());

  // A Sound that records what was played.
  function stubAudio(locked: boolean) {
    const played: string[] = [];
    class Sound {
      constructor(public src: string) {}
      load() {
        return Promise.resolve(this);
      }
      play() {
        played.push(this.src);
      }
    }
    vi.stubGlobal("game", { audio: { locked, interface: {} } });
    vi.stubGlobal("foundry", { audio: { Sound } });
    return played;
  }

  it("plays a sound once the page may play audio", async () => {
    const played = stubAudio(false);
    playSound("roar.mp3");
    await Promise.resolve();
    expect(played).toEqual(["roar.mp3"]);
  });

  it("drops a sound while the browser still blocks audio, rather than playing it on the next click", async () => {
    const played = stubAudio(true);
    playSound("roar.mp3");
    await Promise.resolve();
    expect(played).toEqual([]);
  });
});
