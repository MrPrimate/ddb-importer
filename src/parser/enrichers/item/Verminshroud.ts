import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, itemActivity, itemCast, itemProperty, optinSkillAdvantage, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Verminshroud, a Vestige of Divergence (Explorer's Guide to Wildemount; Dormant, Awakened, Exalted,
 * the unsuffixed record carrying the exalted text). Dormant: Advantage on Perception checks that rely
 * on smell, immunity to disease, darkvision 60 (or +60), and polymorph on yourself once per dawn (its
 * own use: a munch that ships the spells clears the item's uses) into a giant rat or rat, keeping your mental scores and the cloak's properties.
 * Awakened: poison resistance, insect plague (save DC 15, no material components) once per dawn, and
 * a giant wasp form. Exalted: a climbing speed, a bite (1d6 + Strength piercing, usable as a bonus
 * action) whose damage forces a DC 17 Constitution save against being poisoned for 1 minute, and a
 * giant scorpion form. DDB's effect gave the Perception checks unconditional Advantage, and its
 * exalted record parsed the bite's save as the item's main activity, so both are rebuilt.
 */
export default class Verminshroud extends DDBEnricherData {

  static POLYMORPH = "Polymorph";

  static PLAGUE = "Insect Plague";

  static BITE = "Bite";

  static VENOM = "Bite Venom";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  get forms(): string {
    return ["a giant rat or rat", "a giant rat, rat or giant wasp", "a giant rat, rat, giant wasp or giant scorpion"][this.stage];
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const helper = DDBEnricherData;
    return [
      ...(shipped.includes(Verminshroud.POLYMORPH) ? [] : [itemCast(Verminshroud.POLYMORPH, { perPeriod: "dawn" })]),
      ...(this.stage >= 1 && !shipped.includes(Verminshroud.PLAGUE) ? [itemCast(Verminshroud.PLAGUE, { dc: 15, perPeriod: "dawn" })] : []),
      ...(this.stage >= 2
        ? [
          itemActivity(Verminshroud.BITE, helper.ACTIVITY_TYPES.ATTACK, {
            data: {
              attack: { ability: "str", bonus: "", flat: false, type: { value: "melee", classification: "unarmed" } },
              damage: {
                includeBase: false,
                parts: [helper.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", type: "piercing" })],
              },
              duration: { value: "", units: "inst", special: "", override: true },
            },
          }, {
            activationOverride: { type: "bonus", value: 1, condition: "An unarmed strike with your razor-sharp teeth; you can also make it as part of the Attack action" },
            rangeOverride: { override: true, value: "5", units: "ft", special: "" },
            targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
          }),
          itemProperty(Verminshroud.VENOM, helper.ACTIVITY_TYPES.SAVE, {
            save: { ability: ["con"], formula: "17" },
            condition: "When you bite a creature and deal damage to it; it repeats the save at the end of each of its turns",
            data: { duration: { value: "1", units: "minute", special: "", override: true } },
          }),
        ]
        : []),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      [Verminshroud.POLYMORPH]: {
        activation: { type: "action", value: 1, condition: `On yourself only, transforming into ${this.forms} while retaining your Intelligence, Wisdom, and Charisma scores and the cloak's properties` },
        range: { value: "", units: "self" },
        target: {
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          affects: { count: "", type: "self", choice: false, special: "" },
          prompt: false,
        },
      },
      [Verminshroud.PLAGUE]: { dc: 15 },
    });
    setItemCastUses(data, { limited: [Verminshroud.POLYMORPH, Verminshroud.PLAGUE], period: "dawn" });
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      uses: { spent: 0, max: "", recovery: [] },
      // dnd5e reads an attack's proficiency from the item: a character's trinket has none and an
      // NPC's always has it, so the exalted bite (an unarmed strike) is marked proficient for both
      ...(this.stage >= 2 ? { data: { system: { proficient: 1 } } } : {}),
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Verminshroud",
        changes: [
          helper.conditionImmunityChange("diseased"),
          helper.addChange("60", 20, "system.attributes.senses.ranges.darkvision"),
          ...(this.stage >= 1 ? [helper.damageResistanceChange("poison")] : []),
          ...(this.stage >= 2 ? [helper.upgradeChange(`${DDBEnricherData.AutoEffects.effectModules().daeInstalled ? "##" : "@"}attributes.movement.speeds.walk`, 5, "system.attributes.movement.speeds.climb")] : []),
        ],
        options: {
          transfer: true,
          // passive: without these it takes Bite Venom's minute from the item text
          durationSeconds: null,
          expiry: null,
        },
      },
      ...optinSkillAdvantage(
        "Verminshroud: Keen Smell",
        "prc",
        "Perception check that relies on smell",
        "You have Advantage on Wisdom (Perception) checks that rely on smell.",
      ),
      ...(this.stage >= 2
        ? [{
          name: "Verminshroud: Poisoned",
          activityMatch: Verminshroud.VENOM,
          statuses: ["Poisoned"],
          options: {
            transfer: false,
            durationSeconds: 60,
            description: "Poisoned. Repeat the saving throw at the end of each of your turns, ending the effect on a success.",
          },
        } as IDDBEffectHint]
        : []),
    ];
  }

}
