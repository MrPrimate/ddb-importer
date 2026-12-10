import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastResource } from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Lightseer's Gaze: its spells cost the wearer's ki, 3 points for Spirit Guardians and 2 for Calm
 * Emotions. The 2014 Ki feature and the 2024 Monk's Focus share the `monks-focus` identifier (the
 * importer's 2014 rename, and dnd5e's own monk features). The parser's save is the free Calming
 * Words alternative: a minute spent speaking to a hostile creature, DC 20 Charisma or it becomes
 * indifferent as if calmed. It had taken the curse's 5d10 psychic damage, which is dropped.
 */
export default class LightseersGaze extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Calming Words",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Speak to a hostile creature for 1 minute: on a failure it becomes indifferent about creatures of your choice it is hostile toward, as if affected by calm emotions (no concentration); on a success it is immune to this property for 24 hours",
      noConsumeTargets: true,
      removeDamageParts: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: specialRange("A creature that can hear you speak"),
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastResource(this, {
      "Spirit Guardians": { resource: "feat:monks-focus", value: 3 },
      "Calm Emotions": { resource: "feat:monks-focus", value: 2 },
    });
    setItemCastDetails(this.data, { "Spirit Guardians": { dc: 16 }, "Calm Emotions": { dc: 16 } });
  }

}
