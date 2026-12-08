import EffectGenerator from "../../../../src/parser/enrichers/effects/EffectGenerator";
import { installActivityConfigStubs } from "../../../_fixtures/ddb/stubs";

// A DDB "set" speed modifier with no value, or a speed bonus restricted to "equal to your speed", means
// "equal to your walking speed". DAE restores `##` to `@` only when it applies an effect, so the generator
// writes `@`, which a transfer effect resolves on its actor. A potion's effect is applied to the drinker;
// DAE's legacy application mode would fill `@` from the user, so the effect asks for DAE's "dnd5e" mode,
// which keeps `@` for the drinker as dnd5e does without DAE. DAE before 14.6 has no modes and always fills
// `@` from the user, so with it active the potion defers the walking speed with `##`.

const ddb: any = {
  character: {
    classes: [],
    modifiers: { class: [], race: [], background: [], feat: [], item: [], condition: [] },
    optionalClassFeatures: [],
    options: { class: [] },
    choices: { class: [] },
  },
};

const setSwim: any = {
  type: "set",
  subType: "innate-speed-swimming",
  restriction: "",
  bonusTypes: [],
  fixedValue: null,
  value: null,
  dice: null,
  duration: null,
  modifierTypeId: 9,
};

const bonusClimb: any = { ...setSwim, type: "bonus", subType: "speed-climbing", restriction: "equal to your walking speed" };

interface IOptions {
  potion: boolean;
  modifier?: any;
  // a potion DDB files as a wondrous item with a potion tag, which the item parser makes a potion
  taggedPotion?: boolean;
}

const generateEffects = ({ potion, modifier = setSwim, taggedPotion = false }: IOptions): any[] => {
  const document: any = {
    name: potion ? "Potion of Swimming" : "Ring of Swimming",
    type: potion ? "consumable" : "equipment",
    effects: [],
    flags: {},
    system: potion
      ? { source: { rules: "2024" }, type: { value: "potion" }, uses: { max: "1", spent: 0 } }
      : { source: { rules: "2024" }, type: { value: "ring" } },
  };
  const generator = new (EffectGenerator as any)({
    ddb,
    character: { flags: {}, system: {} },
    ddbItem: {
      definition: {
        name: document.name,
        grantedModifiers: [modifier],
        isConsumable: potion,
        canEquip: !potion,
        canAttune: false,
        filterType: potion ? (taggedPotion ? "Wondrous item" : "Potion") : "Ring",
      },
    },
    document,
    type: "item",
    isCompendiumItem: true,
  });
  generator.generate();
  return document.effects;
};

interface ISpeedChange {
  value: string;
  transfer: boolean;
  mode: string | undefined;
}

const speedChange = (options: IOptions, speed = "swim"): ISpeedChange | undefined => {
  for (const effect of generateEffects(options)) {
    const change = (effect.system?.changes ?? []).find((c: any) => c.key === `system.attributes.movement.speeds.${speed}`);
    if (change) return { value: change.value, transfer: effect.transfer, mode: effect.flags?.dae?.applicationMode };
  }
  return undefined;
};

const walk = "@attributes.movement.speeds.walk";

describe("EffectGenerator speed equal to walking speed", () => {
  const originalModules = (globalThis as any).game.modules;
  const utils = (globalThis as any).foundry.utils;
  const originalIsNewerVersion = utils.isNewerVersion;

  beforeAll(() => {
    installActivityConfigStubs();
    // the shared mock always answers false; the DAE version gate needs a real comparison
    utils.isNewerVersion = (version: string, target: string): boolean => {
      const a = String(version).split(".").map(Number);
      const b = String(target).split(".").map(Number);
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
      }
      return false;
    };
  });

  afterAll(() => {
    (globalThis as any).game.modules = originalModules;
    utils.isNewerVersion = originalIsNewerVersion;
  });

  describe.each([
    ["with DAE 14.6", () => new Map([["dae", { active: true, version: "14.6.11" }]]), walk],
    ["without DAE", () => new Map(), walk],
    ["with DAE before 14.6", () => new Map([["dae", { active: true, version: "14.0.15" }]]), "##attributes.movement.speeds.walk"],
  ])("%s", (_label, modules, potionWalk) => {
    beforeEach(() => {
      (globalThis as any).game.modules = modules();
    });

    it("uses @ on a transfer effect, which DAE never restores from ##", () => {
      expect(speedChange({ potion: false })).toEqual({ value: walk, transfer: true, mode: undefined });
    });

    it("reads the drinker's walking speed on a potion's applied effect", () => {
      expect(speedChange({ potion: true })).toEqual({ value: potionWalk, transfer: false, mode: "dnd5e" });
    });

    it("does the same for an \"equal to your speed\" bonus on a potion", () => {
      expect(speedChange({ potion: true, modifier: bonusClimb }, "climb")).toEqual({ value: potionWalk, transfer: false, mode: "dnd5e" });
    });

    it("treats a potion-tagged wondrous item parsed as a potion as a potion", () => {
      expect(speedChange({ potion: true, taggedPotion: true })).toEqual({ value: potionWalk, transfer: false, mode: "dnd5e" });
    });
  });
});
