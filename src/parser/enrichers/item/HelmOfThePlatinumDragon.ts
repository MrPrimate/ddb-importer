import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges } from "./_ItemActivities";

/**
 * Helm of the Platinum Dragon (The Griffon's Saddlebag: Book Two): +1 to AC and saving throws (DDB's
 * effect). Once per dawn your breath weapon can be a holy plume (DDB's utility, spending the use):
 * radiant damage, Disadvantage on the save for evil hostile creatures, and friendly creatures in the
 * area regain hit points equal to the breath weapon's damage dice instead of taking damage. DDB's
 * save bonus is on `system.rolls.ability.save.bonus`, which does nothing on an actor without stored
 * ability roll data, so it becomes one bonus per ability, plus death saves.
 */
export default class HelmOfThePlatinumDragon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Holy Plume",
      activationType: "special",
      activationCondition: "When you use your breath weapon: exhale a holy blue plume of healing energy instead. It deals radiant damage, evil hostile creatures in the area have Disadvantage on the saving throw, and friendly creatures in the area regain hit points equal to your breath weapon's damage dice instead",
      overrideActivation: true,
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        noCreate: true,
        changes: [
          ...DICTIONARY.actor.abilities.map((ability) =>
            DDBEnricherData.ChangeHelper.signedAddChange("1", 20, `system.abilities.${ability.value}.save.roll.bonus`),
          ),
          DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.death.roll.bonus"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.rolls.ability.save.bonus"]),
    };
  }

}
