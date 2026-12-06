import DDBEnricherData from "../data/DDBEnricherData";
import { DICTIONARY } from "../../../config/_module";
import {
  castFallbacks,
  dropCastFallbacks,
  itemCast,
  itemActivityId,
  itemCheck,
  itemProperty,
  setItemCastDetails,
  shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * Lamian Facestealer (The Griffon's Saddlebag: Book Two): a +1 dagger with 3 charges, 1d3 back at
 * dusk (DDB's). Hitting a humanoid can spend a charge to recreate disguise self, taking
 * on the target's appearance (a cast, special activation). Disguise self has no save: its DC is the
 * Investigation check to see through it, which the linked spell takes from the caster, so the dagger
 * carries its own DC 15 check. The creature whose appearance you take
 * makes a DC 15 Wisdom save: on a failure it has Disadvantage on Wisdom saves and every ability check
 * while it can see you sharing its appearance (Stolen Face, lasting as long as the disguise does).
 */
export default class LamianFacestealer extends DDBEnricherData {

  static SPELL = "Disguise Self";

  static STOLEN = "Stolen Face";

  static CAST_CONDITION = "When you hit a humanoid with the dagger: take on the target's appearance, seeming up to 3 feet shorter or taller; the target then makes the Stolen Face save. Seeing through the disguise is the dagger's DC 15 Investigation check, not the spell's";

  // DDB's save carries no trigger or effect
  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: LamianFacestealer.SPELL, charges: 1, activationType: "special", condition: LamianFacestealer.CAST_CONDITION }]),
      ...(shippedItemSpellNames(this).includes(LamianFacestealer.SPELL) ? [] : [itemCast(LamianFacestealer.SPELL, { charges: 1 })]),
      itemProperty(LamianFacestealer.STOLEN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "15" },
        condition: "When you take on a creature's appearance with the dagger: on a failed save it has Disadvantage on Wisdom saves and all ability checks while it can see you sharing its appearance",
        range: { value: null, units: "spec", special: "The creature whose appearance you take" },
        data: { duration: { value: "1", units: "hour", special: "While you share its appearance", override: true } },
      }),
      // the linked spell's own check takes the caster's spell DC: the item recreates it at DC 15
      itemCheck("See Through the Stolen Face", {
        ability: "int",
        skill: "inv",
        dc: "15",
        activationType: "special",
        condition: "A creature uses its action to inspect your stolen appearance: on a success it discerns the disguise",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Lamian Facestealer: Stolen Face",
        activityMatch: LamianFacestealer.STOLEN,
        // per-ability keys: the actor-level roll mode keys do nothing on actors without stored rolls
        changes: [
          ...DICTIONARY.actor.abilities.map((ability) => helper.abilityCheckRollModeChange(ability.value, helper.DISADVANTAGE)),
          helper.abilitySaveRollModeChange("wis", helper.DISADVANTAGE),
        ],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Disadvantage on Wisdom saving throws and all ability checks while you can see the creature that stole your appearance and it still shares it. Disable this effect while you can't see it, and remove it when the disguise ends.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [LamianFacestealer.SPELL]);
    const check = this.data.system?.activities?.[itemActivityId("See Through the Stolen Face")] as I5eActivity | undefined;
    // otherwise the check would take the thrown dagger's range
    if (check) foundry.utils.setProperty(check, "range", { value: null, units: "spec", special: "A creature inspecting you", override: true });
    setItemCastDetails(this.data, {
      [LamianFacestealer.SPELL]: { activation: { type: "special", value: null, condition: LamianFacestealer.CAST_CONDITION } },
    });
  }

}
