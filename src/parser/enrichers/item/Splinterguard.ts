import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";

/**
 * Splinterguard (The Griffon's Saddlebag: Book Two), splint armor for a druid or ranger whose first
 * benefits work unattuned, so attunement is optional: critical hits against you become normal hits
 * (midi-qol and AC5e; described without them). The first critical hit against you each day splinters
 * its panels (one use a day, back at dawn): other creatures within 10 feet make a DC 15 Dexterity save,
 * 3d8 piercing or half (Splinter), and until they regrow at dawn the armor gives 2 less AC (a disabled
 * enchantment on the armor to enable then); plant growth can regrow them once early (by hand).
 * Attuned, the shrapnel deals 5d8 and you choose who it hits (Splinter: Attuned, in place of DDB's
 * save rolling both), and you are proficient with it and it imposes no Stealth Disadvantage (a
 * disabled enchantment to enable then).
 */
export default class Splinterguard extends DDBEnricherData {

  static SPLINTER = "Splinter";

  static ATTUNED = "Splinter: Attuned";

  static CONDITION = "The first time each day a critical hit strikes you: the panels splinter into shrapnel";

  static area(choice = false): Partial<I5eActivity> {
    return {
      range: { value: null, units: "self", special: "", override: true },
      target: {
        override: true,
        affects: { type: "creature", count: "", choice, special: "Other creatures within 10 feet of you" },
        template: { count: "", contiguous: false, type: "radius", size: "10", width: "", height: "", units: "ft" },
        prompt: false,
      },
      duration: { value: "", units: "inst", special: "", override: true },
    } as Partial<I5eActivity>;
  }

  override get activity(): IDDBActivityData {
    return {
      name: Splinterguard.SPLINTER,
      activationType: "special",
      activationCondition: Splinterguard.CONDITION,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        ...Splinterguard.area(),
        save: { ability: ["dex"], dc: { calculation: "", formula: "15" } },
        damage: { onSave: "half", parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["piercing"] })] },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(Splinterguard.ATTUNED, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 5, denomination: 8, types: ["piercing"] })],
        onSave: "half",
        condition: `${Splinterguard.CONDITION}. You choose which creatures in the area it affects`,
        charges: "1",
        data: Splinterguard.area(true),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Splinterguard",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Any critical hit against you becomes a normal hit." },
        midiChanges: [helper.customChange("1", 20, "flags.midi-qol.grants.noCritical.all")],
        ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.noCritical")],
      },
      {
        type: "enchant",
        name: "Splinterguard: Cracked Panels",
        changes: [helper.addChange("-2", 20, "system.armor.value")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "The armor's panels are cracked: it gives 2 less AC and can't splinter again. Enable this when it splinters and disable it at the next dawn, when they regrow.",
        },
      },
      {
        type: "enchant",
        name: "Splinterguard: Attuned",
        changes: [
          helper.overrideChange("1", 20, "system.proficient"),
          helper.subtractChange("stealthDisadvantage", 20, "system.properties"),
        ],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While you're attuned to the armor you are proficient with it and it doesn't impose Disadvantage on Dexterity (Stealth) checks. Enable this effect while attuned.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    // the critical hit benefits and the unattuned shrapnel work without attunement
    if ("attunement" in this.data.system) foundry.utils.setProperty(this.data, "system.attunement", "optional");
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      foundry.utils.setProperty(activity, "visibility.requireMagic", false);
      foundry.utils.setProperty(activity, "visibility.requireAttunement", activity.name === Splinterguard.ATTUNED);
    }
  }

}
