import DDBEnricherData from "../data/DDBEnricherData";
import _UsesOptin from "./_UsesOptin";
import { chosenAbility } from "./_ChosenAbility";
import { durationPatch, rangePatch } from "../data/ActivityShapes";

const ABILITIES = [
  { key: "con", label: /constitution/i, name: "Constitution" },
  { key: "cha", label: /charisma/i, name: "Charisma" },
];

/**
 * D&D Beyond Drops Infernal Dragoon. Devilish Aura: a Magic action, creatures of your choice in a
 * 30-foot Emanation make a Charisma save (DC from the ability the feat increased) or are Frightened
 * until the end of their next turn; no uses (a success makes a creature immune for 24 hours,
 * description only). Without a recorded pick there is one save per ability. Devil's Favor (DDB's
 * action, the feat's Long Rest use) adds +2 to a D20 Test; with AC5e it is an opt-in on attack
 * rolls, ability checks and saving throws spending that use. Diabolic Empowerment's Magic Weapon
 * is DDB's spell grant; its 8 hour free casting is description only.
 */
export default class InfernalDragoon extends _UsesOptin {

  get #chosen(): typeof ABILITIES[number] | null {
    return chosenAbility(this, ABILITIES);
  }

  get optinName(): string {
    return "Devil's Favor";
  }

  get optinDescription(): string {
    return "Add +2 to a D20 Test";
  }

  get optinFlags(): { flag: string; keywords: string }[] {
    return ["attack", "check", "save"].map((roll) => ({ flag: `${roll}.bonus`, keywords: "bonus=2" }));
  }

  #save(ability: typeof ABILITIES[number]): IDDBActivityData["data"] {
    return { save: { ability: ["cha"], dc: { calculation: ability.key, formula: "" } } };
  }

  // the feat's text names the Frightened its own effect carries
  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    const ability = this.#chosen ?? ABILITIES[0];
    return {
      name: this.#chosen ? "Devilish Aura" : `Devilish Aura (${ability.name})`,
      activationType: "action",
      // the feat's use is Devil's Favor's
      noConsumeTargets: true,
      data: {
        ...this.#save(ability),
        range: rangePatch({ units: "self", value: null, override: true }),
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: true, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
        },
        duration: durationPatch({ units: "inst", value: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.#chosen) return [];
    return ABILITIES.slice(1).map((ability) => ({
      duplicate: true,
      overrides: {
        name: `Devilish Aura (${ability.name})`,
        data: this.#save(ability),
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      {
        name: "Devilish Aura: Frightened",
        activityTypesMatch: ["save"],
        statuses: ["Frightened"],
        options: {
          expiry: "targetEnd",
          description: "Frightened until the end of its next turn.",
        },
      },
    ];
  }

}
