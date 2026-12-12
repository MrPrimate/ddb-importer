import DDBEnricherData from "../data/DDBEnricherData";
import { activitySummon, activityTransform, summonMatch, summonProfile, transformProfile, transformSettings } from "../data/ActivityShapes";

export default class TruePolymorph extends DDBEnricherData {

  /**
   * Turning an object into a creature makes a new actor, which a transform activity cannot do.
   * The dnd5e SRD pack offers it on the 2014 spell as an open challenge-rating summon; the text
   * caps the creature at challenge rating 9, and it is friendly to the caster. The 2024 SRD spell
   * offers it as a challenge rating 9 transform profile instead, which this follows.
   */
  static OBJECT_INTO_CREATURE: IDDBAdditionalActivity = {
    init: {
      name: "Object into Creature",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
    },
    build: {
      generateSummon: true,
      noSpellslot: true,
      noConcentration: true,
    },
    overrides: {
      noTemplate: true,
      data: {
        summon: activitySummon({ mode: "cr" }),
        match: summonMatch({ disposition: true }),
        profiles: [
          summonProfile({ count: "1", cr: "9", name: "" }),
        ],
      },
    },
  };

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Transform",
          type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
        },
        // applied after the save fails, while the spell is already being concentrated on
        build: {
          noSpellslot: true,
          noConcentration: true,
        },
        overrides: {
          noConsumeTargets: true,
          removeSpellSlotConsume: true,
          name: "Transform",
          data: {
            transform: activityTransform({ customize: !this.is2014, preset: "polymorph" }),
            settings: transformSettings({
              effects: [
                "origin",
                "otherOrigin",
                "spell",
              ],
              keep: this.is2014 ? [] : ["hp"],
              merge: [],
              other: [],
              spellLists: [],
              tempFormula: "@source.attributes.hp.max",
              minimumAC: "",
              preset: "polymorph",
              transformTokens: true,
            }),
            // any kind of creature; 2024 folds the challenge rating 9 object form into the transform
            profiles: this.is2014
              ? [transformProfile({ types: [] })]
              : [
                transformProfile({ name: "Creature into Creature", types: [] }),
                transformProfile({ cr: "9", name: "Object into Creature", types: [] }),
              ],
          },
        },
      },
      ...(this.is2014 ? [TruePolymorph.OBJECT_INTO_CREATURE] : []),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          midiProperties: {
            autoFailFriendly: true,
          },
        },
      },
    };
  }
}
