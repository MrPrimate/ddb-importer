import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, setItemCastDetails } from "./_ItemActivities";
import JarlpactRing from "./_JarlpactRing";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Ring of the Glacial Jarl (Northlands Worldbook): your melee weapon attacks deal an extra 1d6 Cold
 * on a hit, a damage rule in place of the parse's charge-spending damage activity. Frozen Wrath is
 * DDB's Ice Storm cast (1 charge), which can't harm you and whose Difficult Terrain you ignore. War
 * Cry (1 charge), after you hit with a melee weapon attack: allies who can see or hear you have
 * Advantage on attacks against that creature until the start of your next turn (AC5e grants the
 * Advantage, as an opt-in, to attackers of the marked creature other than the wearer).
 */
export default class RingOfTheGlacialJarl extends JarlpactRing {

  static WAR_CRY = "War Cry";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(RingOfTheGlacialJarl.WAR_CRY, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        charges: "1",
        condition: "You hit a creature with a melee weapon attack: allies who can see or hear you have Advantage on attacks against it until the start of your next turn",
        range: { value: null, units: "spec", special: "The creature you hit" },
        data: { duration: activityDuration({ units: "round", value: "1" }) } as Partial<I5eActivity>,
      }),
    ];
  }

  override get ringEffects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ring of the Glacial Jarl",
        changes: [helper.ruleBonusChange("damage", "1d6[cold]", { conditions: helper.MELEE_WEAPON_ATTACK_FILTER })],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Your melee weapon attacks deal an extra 1d6 Cold damage on a hit." },
      },
      {
        name: "War Cry",
        activityMatch: RingOfTheGlacialJarl.WAR_CRY,
        // an opt-in for the attacker, as AC5e cannot tell an ally who can see or hear the wearer
        ac5eChanges: [helper.ac5eChange("optin; effectOriginTokenId !== tokenId; name=War Cry; description=You are an ally of the ring's wearer and can see or hear them", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Allies of the ring's wearer who can see or hear them have Advantage on attack rolls against this creature until the start of the wearer's next turn.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Ice Storm": {
        activation: { type: "action", value: 1, condition: "You are immune to the damage of this casting and ignore its Difficult Terrain" },
      },
    });
  }

}
