import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

const RIDING_HORSE_2014 = "Riding Horse#16997";

const RIDING_HORSE_2024 = "Riding Horse#4775839";

/**
 * Ironshod Trotters (The Griffon's Saddlebag: Book One): the Dash action moves you an extra 10 feet
 * (text). Once per dawn clicking the boots together polymorphs you into a Riding Horse for 8 hours
 * (Become a Horse: a transform with the Riding Horse as its one form, keeping your Intelligence, Wisdom
 * and Charisma, skill and save proficiencies, creature type and Hit Points, as damage is taken in your
 * normal form and ends it), in place of DDB's polymorph cast.
 */
export default class IronshodTrotters extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Become a Horse", DDBEnricherData.ACTIVITY_TYPES.TRANSFORM, {
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
          duration: activityDuration({ units: "hour", value: "8" }),
          transform: { customize: true, mode: "", preset: "" },
          settings: {
            effects: ["origin", "otherOrigin", "spell"],
            keep: ["mental", "saves", "skills", "hp", "type", "bio"],
            transformTokens: true,
          },
          profiles: [{
            _id: foundry.utils.randomID(),
            name: this.is2014 ? RIDING_HORSE_2014 : RIDING_HORSE_2024,
            uuid: "",
            cr: "",
            level: { min: null, max: null },
            sizes: [],
            types: [],
            movement: [],
          }],
        } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "action",
          value: 1,
          condition: "Click the boots together: bags you carry drape over you as saddlebags, and other gear melds into the form. It lasts 8 hours and ends early if you take damage, which you take in your normal form: revert by hand at either point",
        },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    removeItemCasts(this.data as { system?: { activities?: Record<string, I5eActivity> } }, ["Polymorph"]);
    removeItemSpellListEntries(this, ["Polymorph"]);
  }

}
