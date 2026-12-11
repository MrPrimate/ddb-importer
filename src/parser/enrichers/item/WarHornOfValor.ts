import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { selfRange, specialDuration, targetPatch } from "../data/ActivityShapes";

/**
 * War Horn of Valor (Bigby Presents: Glory of the Giants): blow it as a bonus action to end the
 * Frightened condition on yourself (by hand) and gain Advantage on saves against being Frightened
 * until the start of your next turn (AC5e: automatic on a save whose rider statuses include
 * Frightened, an opt-in on a save to end the condition). Invoking the rune as you blow it, once per
 * dawn: you and creatures of your choice within 30 feet gain +1 AC until the start of your next turn.
 * The once-per-dawn invocation spends the item's use, kept spent across a re-import.
 */
export default class WarHornOfValor extends DDBEnricherData {

  static BLOW = "Blow the Horn";

  static INVOKE = "Invoke the Rune";

  override get activity(): IDDBActivityData {
    return {
      name: WarHornOfValor.BLOW,
      activationType: "bonus",
      activationCondition: "End the Frightened condition on yourself",
      noConsumeTargets: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: specialDuration("Until the start of your next turn"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const invoke = itemFeature(WarHornOfValor.INVOKE, {
      activationType: "special",
      condition: "When you blow the horn: you and creatures of your choice within 30 feet (target yourself too)",
      charges: "1",
      duration: { value: "", units: "spec", special: "Until the start of your next turn" },
      effects: true,
    });
    return [{
      ...invoke,
      overrides: { ...invoke.overrides, noTemplate: false },
      build: {
        ...invoke.build,
        targetOverride: targetPatch({
          type: "creature",
          count: "",
          choice: true,
          template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      },
    }];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "War Horn of Valor: Valor",
        activityMatch: WarHornOfValor.BLOW,
        ac5eChanges: [
          helper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
          helper.ac5eChange(
            "optin; name=War Horn of Valor; description=A saving throw to end the Frightened condition; rollingActor.statuses.frightened && !riderStatuses.frightened",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
        options: { transfer: false, expiry: "sourceStart", description: "Advantage on saving throws against being Frightened until the start of your next turn." },
      },
      {
        name: "War Horn of Valor: Protection",
        activityMatch: WarHornOfValor.INVOKE,
        changes: [helper.addChange("1", 20, "system.attributes.ac.bonus")],
        options: { transfer: false, expiry: "sourceStart", description: "+1 bonus to AC until the start of the horn blower's next turn." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
