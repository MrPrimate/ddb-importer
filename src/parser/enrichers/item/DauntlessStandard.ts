import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The Warlord Class (KibblesTasty). Held by an attuned Warlord who is not Frightened or
 * Incapacitated, the holder and allies within 30 feet have Advantage on saving throws against the
 * Frightened condition. "Place Aura" places the 30 foot emanation applying it; with Aura Effects it is
 * a passive aura that switches off while the holder is Frightened or Incapacitated (the placed region
 * does not track that, so it is removed by hand). AC5e gives Advantage on a save against an activity
 * that applies Frightened automatically, and offers it as an opt-in on a save to end the condition,
 * which names nothing AC5e can read.
 */
export default class DauntlessStandard extends DDBEnricherData {

  static AURA = "Dauntless Standard";

  static ac5eChanges(): IAC5eActiveEffectChangeData[] {
    return [
      DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
      DDBEnricherData.ChangeHelper.ac5eChange(
        `optin; name=${DauntlessStandard.AURA}; description=A saving throw to end the Frightened condition; rollingActor.statuses.frightened && !riderStatuses.frightened`,
        20,
        "flags.automated-conditions-5e.save.advantage",
      ),
    ];
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Aura",
      activationType: "special",
      activationCondition: "While you hold the banner and are not Frightened or Incapacitated",
      targetType: "ally",
      data: {
        target: targetPatch({
          template: templatePatch({ contiguous: false, type: "radius", size: "30", units: "ft" }),
        }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.applyEffect({
            effects: DauntlessStandard.AURA,
            auraeffectsNever: true,
          }),
        ],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: DauntlessStandard.AURA,
        standalone: true,
        auraeffectsNever: true,
        ac5eChanges: DauntlessStandard.ac5eChanges(),
        options: {
          description: "Advantage on saving throws against the Frightened condition while within 30 feet of the banner's holder.",
        },
      },
      {
        name: DauntlessStandard.AURA,
        auraeffectsOnly: true,
        ac5eChanges: DauntlessStandard.ac5eChanges(),
        options: {
          transfer: true,
          description: "You and allies within 30 feet have Advantage on saving throws against the Frightened condition while you hold the banner and are not Frightened or Incapacitated.",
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
          evaluatePreApply: true,
          overrideName: "",
          // only while the holder is not Frightened or Incapacitated
          script: `!sourceToken.actor.statuses.has("frightened") && !sourceToken.actor.statuses.has("incapacitated")`,
        },
      },
    ];
  }

}
