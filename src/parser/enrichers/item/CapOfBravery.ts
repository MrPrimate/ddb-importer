import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cap of Bravery (Grim Hollow Campaign Guide): the wearer and allies in a 30 foot emanation have
 * Advantage on saving throws to avoid or end effects that include the Frightened condition, as
 * Dauntless Standard builds it: "Place Aura" places the emanation, and with Aura Effects it is a
 * passive aura. AC5e gives Advantage on a save against an activity that applies Frightened, and
 * offers it as an opt-in on a save to end the condition. DDB's unconditional save Advantage is
 * dropped.
 */
export default class CapOfBravery extends DDBEnricherData {

  static AURA = "Cap of Bravery";

  static ac5eChanges(): IAC5eActiveEffectChangeData[] {
    return [
      DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
      DDBEnricherData.ChangeHelper.ac5eChange(
        `optin; name=${CapOfBravery.AURA}; description=A saving throw to end an effect that includes the Frightened condition; rollingActor.statuses.frightened && !riderStatuses.frightened`,
        20,
        "flags.automated-conditions-5e.save.advantage",
      ),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Aura",
      activationType: "special",
      activationCondition: "While you wear the cap",
      overrideActivation: true,
      targetType: "ally",
      data: {
        target: targetPatch({
          template: templatePatch({ contiguous: false, type: "radius", size: "30", units: "ft" }),
        }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.applyEffect({
            effects: CapOfBravery.AURA,
            auraeffectsNever: true,
          }),
        ],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: CapOfBravery.AURA,
        standalone: true,
        auraeffectsNever: true,
        ac5eChanges: CapOfBravery.ac5eChanges(),
        options: {
          description: "Advantage on saving throws to avoid or end effects that include the Frightened condition while within 30 feet of the cap's wearer.",
        },
      },
      {
        name: CapOfBravery.AURA,
        auraeffectsOnly: true,
        ac5eChanges: CapOfBravery.ac5eChanges(),
        options: {
          transfer: true,
          description: "You and allies within 30 feet have Advantage on saving throws to avoid or end effects that include the Frightened condition.",
        },
        daeStackable: "noneNameOnly",
        auraeffects: {
          applyToSelf: true,
          bestFormula: "",
          canStack: false,
          collisionTypes: ["move"],
          combatOnly: false,
          disableOnHidden: true,
          distanceFormula: "30",
          disposition: 1,
          evaluatePreApply: false,
          overrideName: "",
          script: "",
        },
      },
    ];
  }

}
